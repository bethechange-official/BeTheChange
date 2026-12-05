import { Router } from "express";
import {
  getCustomerProfile,
  loginCustomer,
  logoutCustomer,
  refreshCustomerToken,
  registerCustomer,
  requestPasswordReset,
  resetPassword,
  updateCustomerProfile,
} from "../controllers/customer.auth.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { validate } from "../middleware/validation.middleware";
import { customerLoginSchema, customerRegisterSchema, customerUpdateProfileSchema, forgotPasswordSchema, resetPasswordSchema } from "../validators/customer.auth.validators";

const router = Router();

router.post("/register", validate(customerRegisterSchema), registerCustomer);
router.post("/login", validate(customerLoginSchema), loginCustomer);
router.post("/refresh", refreshCustomerToken);
router.post("/forgot-password", validate(forgotPasswordSchema), requestPasswordReset);
router.post("/reset-password", validate(resetPasswordSchema), resetPassword);
router.post("/logout", logoutCustomer);
router.get("/me", authMiddleware, getCustomerProfile);
router.put("/profile", authMiddleware, validate(customerUpdateProfileSchema), updateCustomerProfile);

export default router;
