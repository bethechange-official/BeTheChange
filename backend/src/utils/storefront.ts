import crypto from "crypto";
import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { guestCartCookieOptions } from "./cookies";
import { activeVariantsInclude, formatVariant, unitPrice } from "./variants";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const productInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
  categoryRel: { select: { slug: true } },
  ...activeVariantsInclude,
};

export const formatProduct = <T extends { price: Prisma.Decimal; originalPrice: Prisma.Decimal | null; images: Array<{ url: string }> }>(product: T) => {
  const { categoryRel, ...rest } = product as T & { categoryRel?: { slug: string } | null };
  return {
    ...rest,
    ...(categoryRel ? { categorySlug: categoryRel.slug } : {}),
    price: Number(product.price),
    originalPrice: product.originalPrice === null ? null : Number(product.originalPrice),
    images: product.images.map((image) => image.url),
    ...("ratingAverage" in product ? { ratingAverage: Number((product as { ratingAverage: Prisma.Decimal }).ratingAverage) } : {}),
    ...("variants" in product ? { variants: (product as unknown as { variants: Parameters<typeof formatVariant>[0][] }).variants.map(formatVariant) } : {}),
  };
};

export const cartInclude = {
  items: {
    orderBy: { createdAt: "asc" as const },
    include: { product: { include: productInclude }, variant: true },
  },
};

export const formatCart = (cart: any) => ({
  id: cart.id,
  items: cart.items
    // A line whose product or variant was switched off is hidden (and refused at checkout).
    .filter((item: any) => item.product?.isActive && (!item.variantId || item.variant?.isActive))
    .map((item: any) => ({
      id: item.id,
      quantity: item.quantity,
      // Always the current price, so the bag matches what checkout charges.
      price: unitPrice(item),
      variant: item.variant ? { id: item.variant.id, name: item.variant.name, stock: item.variant.stock } : null,
      product: formatProduct(item.product),
    })),
});

const readGuestSessionId = (req: Request): string | undefined => {
  const value = req.cookies?.guestCartId;
  return typeof value === "string" && UUID_PATTERN.test(value) ? value : undefined;
};

export const getOrCreateCart = async (req: AuthenticatedRequest, res: Response) => {
  if (req.user) {
    return prisma.cart.upsert({
      where: { userId: req.user.id },
      update: {},
      create: { userId: req.user.id },
      include: cartInclude,
    });
  }

  const sessionId = readGuestSessionId(req) || crypto.randomUUID();
  res.cookie("guestCartId", sessionId, guestCartCookieOptions);
  return prisma.cart.upsert({
    where: { sessionId },
    update: {},
    create: { sessionId },
    include: cartInclude,
  });
};

export const getExistingCart = async (req: AuthenticatedRequest) => {
  if (req.user) return prisma.cart.findUnique({ where: { userId: req.user.id }, include: cartInclude });
  const sessionId = readGuestSessionId(req);
  return sessionId ? prisma.cart.findUnique({ where: { sessionId }, include: cartInclude }) : null;
};

export const mergeGuestCart = async (req: Request, res: Response, userId: string): Promise<void> => {
  const sessionId = readGuestSessionId(req);
  if (!sessionId) return;

  await prisma.$transaction(async (tx) => {
    const guestCart = await tx.cart.findUnique({ where: { sessionId }, include: { items: true } });
    if (!guestCart) return;
    const userCart = await tx.cart.upsert({ where: { userId }, update: {}, create: { userId } });
    for (const item of guestCart.items) {
      const existing = await tx.cartItem.findFirst({
        where: { cartId: userCart.id, productId: item.productId, variantId: item.variantId },
      });
      if (existing) {
        await tx.cartItem.update({ where: { id: existing.id }, data: { quantity: Math.min(99, existing.quantity + item.quantity), price: item.price } });
      } else {
        await tx.cartItem.create({ data: { cartId: userCart.id, productId: item.productId, variantId: item.variantId, quantity: item.quantity, price: item.price } });
      }
    }
    await tx.cart.delete({ where: { id: guestCart.id } });
  });
  res.clearCookie("guestCartId", guestCartCookieOptions);
};

type CouponRules = {
  isActive: boolean;
  startDate: Date;
  expiryDate: Date;
  usageLimit: number;
  usedCount: number;
  minimumOrderAmount: Prisma.Decimal;
};

// Single source of truth for whether a coupon applies to a subtotal; throws a specific reason when it doesn't.
export const assertCouponApplicable = <T extends CouponRules>(coupon: T | null, subtotal: number, now = new Date()): T => {
  if (!coupon) throw new AppError("Invalid coupon code", 400);
  if (!coupon.isActive) throw new AppError("This coupon is not active", 400);
  if (coupon.startDate > now) throw new AppError("This coupon is not valid yet", 400);
  if (coupon.expiryDate < now) throw new AppError("This coupon has expired", 400);
  if (coupon.usedCount >= coupon.usageLimit) throw new AppError("This coupon has reached its usage limit", 400);
  const minimum = Number(coupon.minimumOrderAmount);
  if (subtotal < minimum) {
    throw new AppError(`Add ₹${Math.ceil((minimum - subtotal) * 100) / 100} more to use this coupon (minimum order ₹${minimum})`, 400);
  }
  return coupon;
};

export const calculateCartSubtotal = (items: Array<{ quantity: number; product: { price: Prisma.Decimal | number }; variant?: { price: Prisma.Decimal | number } | null }>): number =>
  Math.round(items.reduce((sum, item) => sum + unitPrice(item) * item.quantity, 0) * 100) / 100;

export const calculateCouponDiscount = (coupon: {
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: Prisma.Decimal;
  maximumDiscountAmount: Prisma.Decimal | null;
}, subtotal: number): number => {
  const raw = coupon.discountType === "PERCENTAGE"
    ? subtotal * Number(coupon.discountValue) / 100
    : Number(coupon.discountValue);
  const capped = coupon.maximumDiscountAmount === null ? raw : Math.min(raw, Number(coupon.maximumDiscountAmount));
  return Math.max(0, Math.min(subtotal, Math.round(capped * 100) / 100));
};
