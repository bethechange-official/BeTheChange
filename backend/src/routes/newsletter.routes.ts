import { Router } from "express";
import { z } from "zod";
import { adminListSubscribers, subscribe, unsubscribe } from "../controllers/newsletter.controller";
import { adminOnlyMiddleware, authMiddleware } from "../middleware/auth.middleware";
import { validate } from "../middleware/validation.middleware";

const subscribeSchema = z.object({ body: z.object({ email: z.string().trim().email().max(320), source: z.enum(["footer", "checkout", "popup"]).optional() }) });
const unsubscribeSchema = z.object({ body: z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }) });

/** Public: /api/newsletter */
export const newsletterRoutes = Router();
newsletterRoutes.post("/subscribe", validate(subscribeSchema), subscribe);
newsletterRoutes.post("/unsubscribe", validate(unsubscribeSchema), unsubscribe);

/** Admin: /api/admin/subscribers */
export const adminSubscriberRoutes = Router();
adminSubscriberRoutes.get("/", authMiddleware, adminOnlyMiddleware, adminListSubscribers);
