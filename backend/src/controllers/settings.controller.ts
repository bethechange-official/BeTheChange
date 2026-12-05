import { Response } from "express";
import { prisma, invalidateSettingsCache } from "../config/db";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { successResponse, errorResponse } from "../utils/apiResponse";
import { announcementFor, buildSettings, whatsappDigits } from "../utils/storeSettings";

export const getSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const settings = await prisma.setting.findMany();
    successResponse(res, "Settings retrieved", buildSettings(settings));
  } catch (error) {
    console.error("Get settings error:", error);
    errorResponse(res, "Failed to get settings", 500);
  }
};

export const getPublicSettings = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=60");
  const settings = await prisma.setting.findMany({
    where: { key: { in: ["shippingFee", "freeShippingThreshold", "currency", "announcementText", "instagramUrl", "facebookUrl", "pinterestUrl", "storeName", "storeEmail", "storePhone", "storeAddress", "whatsappNumber"] } },
  });
  const values = buildSettings(settings);
  successResponse(res, "Store settings retrieved", {
    shippingFee: values.shippingFee,
    freeShippingThreshold: values.freeShippingThreshold,
    currency: values.currency,
    announcementText: announcementFor(values.announcementText, values.freeShippingThreshold),
    // Business contact details, shown on the contact and policy pages.
    store: { name: values.storeName, email: values.storeEmail, phone: values.storePhone, address: values.storeAddress },
    // Orders are completed on WhatsApp: the storefront sends the customer here with the order details typed out.
    whatsapp: whatsappDigits(values.whatsappNumber) || whatsappDigits(values.storePhone) || null,
    social: {
      instagram: values.instagramUrl || null,
      facebook: values.facebookUrl || null,
      pinterest: values.pinterestUrl || null,
    },
  });
};

export const updateSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const updates = Object.entries(req.body as Record<string, unknown>).filter(([, value]) => value !== undefined);

    // null / empty clears a setting so its default applies again (never store the text "null").
    await prisma.$transaction(
      updates.map(([key, value]) =>
        value === null || value === ""
          ? prisma.setting.deleteMany({ where: { key } })
          : prisma.setting.upsert({
              where: { key },
              update: { value: String(value) },
              create: { key, value: String(value) },
            })
      )
    );

    const settings = await prisma.setting.findMany();
    invalidateSettingsCache();
    successResponse(res, "Settings updated successfully", buildSettings(settings));
  } catch (error) {
    console.error("Update settings error:", error);
    errorResponse(res, "Failed to update settings", 500);
  }
};
