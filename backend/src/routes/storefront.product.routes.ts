import { Router } from "express";
import { z } from "zod";
import { getStorefrontProduct, listFeaturedProducts, listStorefrontConcerns, listStorefrontProducts } from "../controllers/storefront.product.controller";
import { getProductsByIds } from "../controllers/wishlist.controller";
import { listProductReviews, upsertProductReview } from "../controllers/review.controller";
import { authMiddleware, optionalAuthMiddleware } from "../middleware/auth.middleware";
import { validate } from "../middleware/validation.middleware";

const reviewSchema = z.object({
  body: z.object({
    rating: z.number().int().min(1, "Choose a rating").max(5),
    title: z.string().trim().max(120).optional().nullable().transform((v) => v || null),
    body: z.string().trim().min(10, "Please write at least 10 characters").max(2000),
  }),
});
const byIdsSchema = z.object({ body: z.object({ productIds: z.array(z.string().uuid()).max(200) }) });

const router = Router();
router.get("/", listStorefrontProducts);
router.get("/featured", listFeaturedProducts);
router.get("/concerns", listStorefrontConcerns);
router.post("/by-ids", validate(byIdsSchema), getProductsByIds);
router.get("/:slug", getStorefrontProduct);
router.get("/:slug/reviews", optionalAuthMiddleware, listProductReviews);
router.post("/:slug/reviews", authMiddleware, validate(reviewSchema), upsertProductReview);
export default router;
