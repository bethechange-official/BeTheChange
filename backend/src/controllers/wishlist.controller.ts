import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { errorResponse, successResponse } from "../utils/apiResponse";
import { formatProduct, productInclude } from "../utils/storefront";

const MAX_ITEMS = 200;

const listFor = async (userId: string) => {
  const items = await prisma.wishlistItem.findMany({
    where: { userId, product: { isActive: true } },
    orderBy: { createdAt: "desc" },
    include: { product: { include: productInclude } },
  });
  return items.map((item) => formatProduct(item.product));
};

export const getWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const products = await listFor(req.user!.id);
  successResponse(res, "Wishlist retrieved", { products, productIds: products.map((p) => p.id) });
};

export const addToWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const productId = String(req.params.productId);
  const product = await prisma.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true } });
  if (!product) return void errorResponse(res, "Product not found", 404);
  const count = await prisma.wishlistItem.count({ where: { userId: req.user!.id } });
  if (count >= MAX_ITEMS) return void errorResponse(res, `Your wishlist can hold up to ${MAX_ITEMS} products`, 400);
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId: req.user!.id, productId } },
    update: {},
    create: { userId: req.user!.id, productId },
  });
  successResponse(res, "Saved to wishlist", { productId }, 201);
};

export const removeFromWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  await prisma.wishlistItem.deleteMany({ where: { userId: req.user!.id, productId: String(req.params.productId) } });
  successResponse(res, "Removed from wishlist", { productId: String(req.params.productId) });
};

/** Adds products saved while signed out (kept in the browser) to the account after sign-in. */
export const mergeWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const ids = [...new Set(req.body.productIds as string[])];
  const existing = await prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, select: { id: true } });
  await prisma.wishlistItem.createMany({
    data: existing.map((p) => ({ userId: req.user!.id, productId: p.id })),
    skipDuplicates: true,
  });
  const products = await listFor(req.user!.id);
  successResponse(res, "Wishlist merged", { products, productIds: products.map((p) => p.id) });
};

/** Public: products for a guest's browser-stored wishlist. Only active products are returned. */
export const getProductsByIds = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const ids = [...new Set(req.body.productIds as string[])];
  const products = await prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, include: productInclude });
  const order = new Map(ids.map((id, i) => [id, i]));
  products.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  successResponse(res, "Products retrieved", { products: products.map(formatProduct) });
};
