import { Prisma } from "@prisma/client";
import { prisma } from "../config/db";

/**
 * Store settings defaults. Used whenever a setting has no row in the database, so the storefront,
 * the admin panel and order placement always agree (e.g. the shipping fee shown is the fee charged).
 */
export const defaultSettings = {
  storeName: "Be The Change (BTC)",
  storeEmail: "contact@bethechange.com",
  storePhone: "+91 63008 36017",
  // Where customers send their orders on WhatsApp. Empty = use storePhone.
  whatsappNumber: "",
  storeAddress: "12 Botanical Avenue, Jubilee Hills, Hyderabad, Telangana 500033",
  shippingFee: 50,
  freeShippingThreshold: 999,
  lowStockAlertThreshold: 5,
  currency: "INR",
  announcementText: "Free shipping on orders above ₹999",
  instagramUrl: "",
  facebookUrl: "",
  pinterestUrl: "",
};

const numberOr = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(n) ? n : fallback;
};

export const buildSettings = (rows: Array<{ key: string; value: string }>) => {
  const map = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return {
    ...defaultSettings,
    ...map,
    shippingFee: Math.max(0, numberOr(map.shippingFee, defaultSettings.shippingFee)),
    freeShippingThreshold: Math.max(0, numberOr(map.freeShippingThreshold, defaultSettings.freeShippingThreshold)),
    lowStockAlertThreshold: Math.max(1, Math.round(numberOr(map.lowStockAlertThreshold, defaultSettings.lowStockAlertThreshold))),
  };
};

/** Digits only, with country code, as wa.me expects. A bare 10-digit number is treated as Indian (+91). */
export const whatsappDigits = (value: string | undefined | null) => {
  const digits = String(value || "").replace(/\D/g, "").replace(/^0+/, "");
  return digits.length === 10 ? `91${digits}` : digits.length >= 11 && digits.length <= 15 ? digits : "";
};

type Db = Prisma.TransactionClient | typeof prisma;

export const getShippingRules = async (db: Db = prisma) => {
  const rows = await db.setting.findMany({ where: { key: { in: ["shippingFee", "freeShippingThreshold"] } } });
  const { shippingFee, freeShippingThreshold } = buildSettings(rows);
  return { shippingFee, freeShippingThreshold };
};

/** Shipping charged for a subtotal after discounts. */
export const shippingFor = (discountedSubtotal: number, rules: { shippingFee: number; freeShippingThreshold: number }) =>
  rules.freeShippingThreshold > 0 && discountedSubtotal >= rules.freeShippingThreshold ? 0 : rules.shippingFee;

export const lowStockThreshold = async (db: Db = prisma) => {
  const rows = await db.setting.findMany({ where: { key: "lowStockAlertThreshold" } });
  return buildSettings(rows).lowStockAlertThreshold;
};
