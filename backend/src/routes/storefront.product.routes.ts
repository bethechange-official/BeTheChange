import { Router } from "express";
import { z } from "zod";
import { getStorefrontProduct, listFeaturedProducts, listStorefrontProducts } from "../controllers/storefront.product.controller";
import { getProductsByIds } from "../controllers/wishlist.controller";
import { validate } from "../middleware/validation.middleware";

const byIdsSchema = z.object({ body: z.object({ productIds: z.array(z.string().uuid()).max(200) }) });

const router = Router();
router.get("/", listStorefrontProducts);
router.get("/featured", listFeaturedProducts);
router.post("/by-ids", validate(byIdsSchema), getProductsByIds);
router.get("/:slug", getStorefrontProduct);
export default router;
