import crypto from "crypto";
import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { errorResponse, successResponse } from "../utils/apiResponse";
import { getQueryInt, getQueryString } from "../utils/query";
import { siteUrl } from "../utils/mailer";

export const subscribe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const email = String(req.body.email).trim().toLowerCase();
  await prisma.newsletterSubscriber.upsert({
    where: { email },
    // Signing up again re-subscribes an address that had unsubscribed.
    update: { isSubscribed: true, unsubscribedAt: null },
    create: { email, unsubscribeToken: crypto.randomBytes(32).toString("hex"), source: req.body.source || "footer" },
  });
  successResponse(res, "Thanks for subscribing!");
};

export const unsubscribe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const result = await prisma.newsletterSubscriber.updateMany({
    where: { unsubscribeToken: String(req.body.token) },
    data: { isSubscribed: false, unsubscribedAt: new Date() },
  });
  if (!result.count) return void errorResponse(res, "This unsubscribe link is invalid", 404);
  successResponse(res, "You have been unsubscribed");
};

const csvCell = (value: unknown) => {
  const text = String(value ?? "");
  // Quote, and neutralise values a spreadsheet would treat as a formula.
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export const adminListSubscribers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const search = getQueryString(req.query.search)?.trim();
  const status = getQueryString(req.query.status);
  const where = {
    ...(status === "Subscribed" ? { isSubscribed: true } : status === "Unsubscribed" ? { isSubscribed: false } : {}),
    ...(search ? { email: { contains: search, mode: "insensitive" as const } } : {}),
  };

  if (getQueryString(req.query.format) === "csv") {
    const rows = await prisma.newsletterSubscriber.findMany({ where, orderBy: { createdAt: "desc" } });
    // unsubscribe_url lets an email tool (Mailchimp, Brevo…) add a working unsubscribe link for each subscriber.
    const csv = ["email,status,subscribed_at,source,unsubscribe_url", ...rows.map((r) =>
      [r.email, r.isSubscribed ? "subscribed" : "unsubscribed", r.createdAt.toISOString(), r.source, siteUrl(`/unsubscribe?token=${r.unsubscribeToken}`)].map(csvCell).join(","))].join("\n");
    res.set("Content-Type", "text/csv; charset=utf-8");
    res.set("Content-Disposition", `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`);
    return void res.send(csv);
  }

  const page = Math.max(1, getQueryInt(req.query.page, 1));
  const limit = Math.min(100, Math.max(1, getQueryInt(req.query.limit, 20)));
  const [rows, total, subscribed] = await Promise.all([
    prisma.newsletterSubscriber.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit,
      select: { id: true, email: true, isSubscribed: true, source: true, createdAt: true, unsubscribedAt: true },
    }),
    prisma.newsletterSubscriber.count({ where }),
    prisma.newsletterSubscriber.count({ where: { isSubscribed: true } }),
  ]);
  successResponse(res, "Subscribers retrieved", { subscribers: rows, subscribedCount: subscribed }, 200, { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
};
