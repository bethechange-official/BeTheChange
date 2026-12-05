import { Router } from "express";
import { z } from "zod";
import { adminDeleteReview, adminListReviews, adminSetReviewPublished } from "../controllers/review.controller";
import { adminOnlyMiddleware, authMiddleware } from "../middleware/auth.middleware";
import { validate } from "../middleware/validation.middleware";

const idParam = z.object({ params: z.object({ id: z.string().uuid() }) });
const publishSchema = idParam.extend({ body: z.object({ isPublished: z.boolean() }) });

/** Admin review moderation: /api/admin/reviews */
const router = Router();
router.use(authMiddleware, adminOnlyMiddleware);
router.get("/", adminListReviews);
router.patch("/:id", validate(publishSchema), adminSetReviewPublished);
router.delete("/:id", validate(idParam), adminDeleteReview);
export default router;
