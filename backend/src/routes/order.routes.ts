import { Router } from "express";
import { validate } from "../middleware/validation.middleware";
import { orderFilterSchema, orderShipmentSchema, orderStatusUpdateSchema } from "../validators/admin.validators";
import { getOrders, getOrderById, updateOrderStatus, updateOrderShipment, resendOrderEmail } from "../controllers/order.controller";
import { authMiddleware, adminOnlyMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.get("/", authMiddleware, adminOnlyMiddleware, validate(orderFilterSchema), getOrders);
router.get("/:id", authMiddleware, adminOnlyMiddleware, getOrderById);
router.post("/:id/email", authMiddleware, adminOnlyMiddleware, resendOrderEmail);
router.patch("/:id/status", authMiddleware, adminOnlyMiddleware, validate(orderStatusUpdateSchema), updateOrderStatus);
router.patch("/:id/shipment", authMiddleware, adminOnlyMiddleware, validate(orderShipmentSchema), updateOrderShipment);

export default router;