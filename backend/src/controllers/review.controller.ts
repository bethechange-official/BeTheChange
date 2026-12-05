import { Prisma } from "@prisma/client";
import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { errorResponse, successResponse } from "../utils/apiResponse";
import { getQueryInt, getQueryString } from "../utils/query";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const findProduct = (identifier: string) =>
  prisma.product.findFirst({
    where: { OR: [...(UUID.test(identifier) ? [{ id: identifier }] : []), { slug: identifier }], isActive: true },
    select: { id: true, ratingAverage: true, ratingCount: true },
  });

/** Recomputes a product's average and count from its published reviews. */
export const refreshProductRating = async (productId: string, db: Prisma.TransactionClient | typeof prisma = prisma) => {
  const agg = await db.review.aggregate({ where: { productId, isPublished: true }, _avg: { rating: true }, _count: true });
  await db.product.update({
    where: { id: productId },
    data: { ratingAverage: Math.round((agg._avg.rating ?? 0) * 100) / 100, ratingCount: agg._count },
  });
};

const publicReview = (r: { id: string; authorName: string; rating: number; title: string | null; body: string; isVerifiedPurchase: boolean; createdAt: Date }) => ({
  id: r.id,
  // First name and initial only, for the customer's privacy.
  authorName: r.authorName.trim().split(/\s+/).map((part, i) => (i === 0 ? part : `${part[0]}.`)).slice(0, 2).join(" "),
  rating: r.rating,
  title: r.title,
  body: r.body,
  isVerifiedPurchase: r.isVerifiedPurchase,
  createdAt: r.createdAt,
});

export const listProductReviews = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const product = await findProduct(String(req.params.slug));
  if (!product) return void errorResponse(res, "Product not found", 404);
  const page = Math.max(1, getQueryInt(req.query.page, 1));
  const limit = Math.min(20, Math.max(1, getQueryInt(req.query.limit, 6)));
  const where = { productId: product.id, isPublished: true };
  const [reviews, total, distribution, mine] = await Promise.all([
    prisma.review.findMany({ where, orderBy: [{ isVerifiedPurchase: "desc" }, { createdAt: "desc" }], skip: (page - 1) * limit, take: limit }),
    prisma.review.count({ where }),
    prisma.review.groupBy({ by: ["rating"], where, _count: true }),
    req.user ? prisma.review.findUnique({ where: { productId_userId: { productId: product.id, userId: req.user.id } } }) : null,
  ]);
  successResponse(res, "Reviews retrieved", {
    summary: {
      average: Number(product.ratingAverage),
      count: product.ratingCount,
      distribution: Object.fromEntries([5, 4, 3, 2, 1].map((stars) => [stars, distribution.find((d) => d.rating === stars)?._count ?? 0])),
    },
    reviews: reviews.map(publicReview),
    myReview: mine ? { rating: mine.rating, title: mine.title, body: mine.body, isPublished: mine.isPublished } : null,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
};

/** Creates or updates the signed-in customer's review of a product. */
export const upsertProductReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const product = await findProduct(String(req.params.slug));
  if (!product) return void errorResponse(res, "Product not found", 404);
  const userId = req.user!.id;
  const { rating, title, body } = req.body as { rating: number; title: string | null; body: string };

  const delivered = await prisma.orderItem.findFirst({
    where: { productId: product.id, order: { userId, orderStatus: "DELIVERED" } },
    select: { id: true },
  });

  const review = await prisma.$transaction(async (tx) => {
    const existing = await tx.review.findUnique({ where: { productId_userId: { productId: product.id, userId } } });
    const saved = existing
      // Editing keeps a hidden review hidden: only an admin can publish it again.
      ? await tx.review.update({ where: { id: existing.id }, data: { rating, title, body, isVerifiedPurchase: Boolean(delivered) } })
      : await tx.review.create({ data: { productId: product.id, userId, authorName: req.user!.name, rating, title, body, isVerifiedPurchase: Boolean(delivered) } });
    await refreshProductRating(product.id, tx);
    return saved;
  });
  successResponse(res, "Thank you for your review", { review: publicReview(review), isPublished: review.isPublished }, 201);
};

// ---- Admin ----

export const adminListReviews = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const page = Math.max(1, getQueryInt(req.query.page, 1));
  const limit = Math.min(100, Math.max(1, getQueryInt(req.query.limit, 20)));
  const search = getQueryString(req.query.search)?.trim();
  const status = getQueryString(req.query.status);
  const where: Prisma.ReviewWhereInput = {
    ...(status === "Published" ? { isPublished: true } : status === "Hidden" ? { isPublished: false } : {}),
    ...(search ? { OR: [
      { body: { contains: search, mode: "insensitive" } },
      { title: { contains: search, mode: "insensitive" } },
      { authorName: { contains: search, mode: "insensitive" } },
      { product: { name: { contains: search, mode: "insensitive" } } },
    ] } : {}),
  };
  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { product: { select: { name: true, slug: true } }, user: { select: { email: true } } },
    }),
    prisma.review.count({ where }),
  ]);
  successResponse(res, "Reviews retrieved", reviews, 200, { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
};

export const adminSetReviewPublished = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const id = String(req.params.id);
  const review = await prisma.$transaction(async (tx) => {
    const updated = await tx.review.update({ where: { id }, data: { isPublished: Boolean(req.body.isPublished) } });
    await refreshProductRating(updated.productId, tx);
    return updated;
  });
  successResponse(res, review.isPublished ? "Review published" : "Review hidden", review);
};

export const adminDeleteReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const id = String(req.params.id);
  await prisma.$transaction(async (tx) => {
    const deleted = await tx.review.delete({ where: { id } });
    await refreshProductRating(deleted.productId, tx);
  });
  successResponse(res, "Review deleted");
};
