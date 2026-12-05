import { Router } from "express";
import { z } from "zod";
import { addToWishlist, getWishlist, mergeWishlist, removeFromWishlist } from "../controllers/wishlist.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { validate } from "../middleware/validation.middleware";

const productParam = z.object({ params: z.object({ productId: z.string().uuid() }) });
const mergeSchema = z.object({ body: z.object({ productIds: z.array(z.string().uuid()).max(200) }) });

const router = Router();
router.use(authMiddleware);
router.get("/", getWishlist);
router.post("/merge", validate(mergeSchema), mergeWishlist);
router.put("/:productId", validate(productParam), addToWishlist);
router.delete("/:productId", validate(productParam), removeFromWishlist);
export default router;
