import crypto from "crypto";
import { Prisma, PaymentMethod } from "@prisma/client";
import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { errorResponse, successResponse } from "../utils/apiResponse";
import { assertCouponApplicable, calculateCartSubtotal, calculateCouponDiscount, getExistingCart } from "../utils/storefront";
import { notifyAdminOfOrder } from "../utils/orderEmail";
import { sendOrderConfirmation } from "../utils/customerEmails";
import { getShippingRules, shippingFor } from "../utils/storeSettings";

const formatOrder = (order: any) => ({
  ...order,
  subtotal: Number(order.subtotal),
  discountAmount: Number(order.discountAmount),
  shippingFee: Number(order.shippingFee),
  totalAmount: Number(order.totalAmount),
  items: order.items?.map((item: any) => ({ ...item, price: Number(item.price) })),
});

const orderNumber = () => `BTC-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

export const createStorefrontOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const existingCart = await getExistingCart(req);
    if (!existingCart?.items.length) throw new AppError("Your cart is empty", 400);

    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { id: existingCart.id },
        include: {
          items: {
            include: {
              product: { include: { images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, select: { id: true } } } },
              variant: true,
            },
          },
        },
      });
      if (!cart?.items.length) throw new AppError("Your cart is empty", 400);
      // Lines for switched-off products or variants are hidden in the bag, so they are dropped here too.
      const items = cart.items.filter((item) => item.product.isActive && (!item.variantId || item.variant?.isActive));
      if (!items.length) throw new AppError("The items in your cart are no longer available", 409);
      const needsOption = items.find((item) => !item.variantId && item.product.variants.length);
      if (needsOption) throw new AppError(`Please remove ${needsOption.product.name} from your bag and add it again with an option selected`, 409);

      let savedAddress = null;
      if (req.user && req.body.addressId) {
        savedAddress = await tx.address.findFirst({ where: { id: req.body.addressId, userId: req.user.id } });
        if (!savedAddress) throw new AppError("Address not found", 404);
      }

      const customerName = String(req.body.name || savedAddress?.name || req.user?.name || "").trim();
      const customerEmail = String(req.body.email || req.user?.email || "").trim().toLowerCase();
      const customerPhone = String(req.body.phone || savedAddress?.phone || "").trim();
      const addressLine1 = String(req.body.addressLine1 || savedAddress?.addressLine1 || "").trim();
      const addressLine2 = String(req.body.addressLine2 || savedAddress?.addressLine2 || "").trim() || null;
      const city = String(req.body.city || savedAddress?.city || "").trim();
      const state = String(req.body.state || savedAddress?.state || "").trim();
      const pincode = String(req.body.pincode || savedAddress?.pincode || "").trim();
      if (!customerName || !customerEmail || !customerPhone || !addressLine1 || !city || !state || !/^\d{6}$/.test(pincode)) {
        throw new AppError("Complete customer and delivery address details are required", 400);
      }

      // Only a signed-in customer's orders are linked to an account. A guest order is never attached to an
      // account by email (anyone could type someone else's email) and never creates one (that would lock the
      // email's owner out of registering). Guests can still look their order up with its number and email.
      const userId = req.user?.id ?? null;

      // Prices, subtotal and discount are always recomputed here from the database; client-sent amounts are never trusted.
      const subtotal = calculateCartSubtotal(items);
      let coupon = null;
      let discountAmount = 0;
      const couponCode = req.body.couponCode ? String(req.body.couponCode).trim().toUpperCase() : undefined;
      if (couponCode) {
        try {
          coupon = assertCouponApplicable(await tx.coupon.findUnique({ where: { code: couponCode } }), subtotal);
        } catch (error) {
          if (error instanceof AppError) throw new AppError(`Coupon ${couponCode} can no longer be applied: ${error.message}`, 409);
          throw error;
        }
        discountAmount = calculateCouponDiscount(coupon, subtotal);
        if (coupon.perCustomerLimit) {
          const usedByCustomer = await tx.order.count({
            where: {
              couponId: coupon.id,
              orderStatus: { notIn: ["CANCELLED", "REFUNDED"] },
              OR: [{ customerEmail }, ...(userId ? [{ userId }] : [])],
            },
          });
          if (usedByCustomer >= coupon.perCustomerLimit) {
            throw new AppError(`Coupon ${couponCode} can only be used ${coupon.perCustomerLimit === 1 ? "once" : `${coupon.perCustomerLimit} times`} per customer`, 409);
          }
        }
      }

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const shippingFee = shippingFor(discountedSubtotal, await getShippingRules(tx));

      for (const item of items) {
        const label = item.variant ? `${item.product.name} (${item.variant.name})` : item.product.name;
        if (item.variantId) {
          // Variant stock is what limits the sale; the product's total stock follows it.
          const variantUpdate = await tx.productVariant.updateMany({
            where: { id: item.variantId, isActive: true, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (variantUpdate.count !== 1) throw new AppError(`${label} does not have enough stock`, 409);
          await tx.product.update({ where: { id: item.productId }, data: { stock: { decrement: item.quantity } } });
          continue;
        }
        const stockUpdate = await tx.product.updateMany({
          where: { id: item.productId, isActive: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (stockUpdate.count !== 1) throw new AppError(`${label} does not have enough stock`, 409);
      }

      if (coupon) {
        const couponUpdate = await tx.coupon.updateMany({
          where: { id: coupon.id, usedCount: { lt: coupon.usageLimit } },
          data: { usedCount: { increment: 1 } },
        });
        if (couponUpdate.count !== 1) throw new AppError("Coupon usage limit has been reached", 409);
      }

      if (req.user && req.body.saveAddress && !savedAddress) {
        await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
        await tx.address.create({
          data: { userId: req.user.id, name: customerName, phone: customerPhone, addressLine1, addressLine2, city, state, pincode, isDefault: true },
        });
      }

      const created = await tx.order.create({
        data: {
          orderNumber: orderNumber(),
          userId,
          customerName,
          customerEmail,
          customerPhone,
          addressName: customerName,
          addressPhone: customerPhone,
          addressLine1,
          addressLine2,
          city,
          state,
          pincode,
          subtotal,
          discountAmount,
          shippingFee,
          totalAmount: Math.round((discountedSubtotal + shippingFee) * 100) / 100,
          couponId: coupon?.id,
          couponCode: coupon?.code,
          paymentMethod: "COD" as PaymentMethod,
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              variantId: item.variantId,
              variantName: item.variant?.name ?? null,
              price: (item.variant ?? item.product).price,
              quantity: item.quantity,
              image: item.product.images[0]?.url || null,
            })),
          },
        },
        include: { items: true },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    successResponse(res, "Order placed successfully", { order: formatOrder(order) }, 201);
    // Email the admin after the order is committed and the customer has their response;
    // the outcome is stored on the order (and never affects it).
    void notifyAdminOfOrder(order.id);
    void sendOrderConfirmation(order.id);
  } catch (error) {
    if (error instanceof AppError) return void errorResponse(res, error.message, error.statusCode);
    throw error;
  }
};

export const getMyOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
  successResponse(res, "Orders retrieved", { orders: orders.map(formatOrder) });
};

export const getMyOrderByNumber = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const order = await prisma.order.findFirst({
      where: { orderNumber: String(req.params.orderNumber), userId: req.user!.id },
      include: { items: true },
    });
    if (!order) throw new AppError("Order not found", 404);
    successResponse(res, "Order retrieved", { order: formatOrder(order) });
  } catch (error) {
    if (error instanceof AppError) return void errorResponse(res, error.message, error.statusCode);
    throw error;
  }
};

/**
 * Order lookup for anyone (guests included) who knows both the order number and the email it was placed with.
 * Returns only what the customer saw at checkout plus status and shipment details.
 */
export const trackOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const orderNumber = String(req.body.orderNumber).trim().toUpperCase();
  const email = String(req.body.email).trim().toLowerCase();
  const order = await prisma.order.findFirst({
    where: { orderNumber, customerEmail: { equals: email, mode: "insensitive" } },
    include: { items: true },
  });
  if (!order) return void errorResponse(res, "We couldn't find an order with that number and email. Check both and try again.", 404);
  const o = formatOrder(order);
  successResponse(res, "Order found", {
    order: {
      orderNumber: o.orderNumber,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      orderStatus: o.orderStatus,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      customerName: o.customerName,
      city: o.city,
      state: o.state,
      pincode: o.pincode,
      subtotal: o.subtotal,
      discountAmount: o.discountAmount,
      shippingFee: o.shippingFee,
      totalAmount: o.totalAmount,
      couponCode: o.couponCode,
      courierName: o.courierName,
      trackingNumber: o.trackingNumber,
      trackingUrl: o.trackingUrl,
      items: o.items.map((i: any) => ({ productName: i.productName, variantName: i.variantName, quantity: i.quantity, price: i.price, image: i.image, productId: i.productId })),
    },
  });
};
