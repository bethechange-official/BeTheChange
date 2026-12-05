import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { errorResponse, successResponse } from "../utils/apiResponse";
import { cartInclude, formatCart, getExistingCart, getOrCreateCart } from "../utils/storefront";

export const getCart = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const cart = await getOrCreateCart(req, res);
  successResponse(res, "Cart retrieved", { cart: formatCart(cart) });
};

/**
 * Adds a product to the bag. A product with variants needs variantId (each variant is its own line);
 * a product without variants must not send one.
 */
export const addCartItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const productId = String(req.body.productId);
    const variantId: string | null = req.body.variantId ? String(req.body.variantId) : null;
    const quantity = Number(req.body.quantity);
    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true },
      include: { variants: { where: { isActive: true }, select: { id: true, name: true, price: true, stock: true } } },
    });
    if (!product) throw new AppError("Product not found", 404);

    let price = product.price;
    let stock = product.stock;
    if (product.variants.length) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (!variantId) throw new AppError(`Please choose a ${product.optionName?.toLowerCase() || "option"}`, 400);
      if (!variant) throw new AppError("This option is no longer available", 404);
      price = variant.price;
      stock = variant.stock;
    } else if (variantId) {
      throw new AppError("This option is no longer available", 404);
    }
    if (stock < 1) throw new AppError("This item is out of stock", 409);

    const cart = await getOrCreateCart(req, res);
    const existing = await prisma.cartItem.findFirst({ where: { cartId: cart.id, productId, variantId } });
    const nextQuantity = Math.min(99, (existing?.quantity || 0) + quantity);
    if (nextQuantity > stock) throw new AppError(`Only ${stock} item(s) are available`, 409);
    if (existing) {
      await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQuantity, price } });
    } else {
      await prisma.cartItem.create({ data: { cartId: cart.id, productId, variantId, quantity, price } });
    }
    const updated = await prisma.cart.findUniqueOrThrow({ where: { id: cart.id }, include: cartInclude });
    successResponse(res, "Product added to cart", { cart: formatCart(updated) }, 201);
  } catch (error) {
    if (error instanceof AppError) return void errorResponse(res, error.message, error.statusCode);
    throw error;
  }
};

export const updateCartItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const itemId = String(req.params.itemId);
    const quantity = Number(req.body.quantity);
    const cart = await getExistingCart(req);
    if (!cart) throw new AppError("Cart not found", 404);
    const item = await prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id }, include: { product: true, variant: true } });
    if (!item) throw new AppError("Cart item not found", 404);
    if (quantity === 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const source = item.variant ?? item.product;
      if (!item.product.isActive || (item.variant && !item.variant.isActive)) throw new AppError("This item is no longer available", 409);
      if (quantity > source.stock) throw new AppError(`Only ${source.stock} item(s) are available`, 409);
      await prisma.cartItem.update({ where: { id: item.id }, data: { quantity, price: source.price } });
    }
    const updated = await prisma.cart.findUniqueOrThrow({ where: { id: cart.id }, include: cartInclude });
    successResponse(res, "Cart updated", { cart: formatCart(updated) });
  } catch (error) {
    if (error instanceof AppError) return void errorResponse(res, error.message, error.statusCode);
    throw error;
  }
};

export const removeCartItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const cart = await getExistingCart(req);
  if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id, id: String(req.params.itemId) } });
  successResponse(res, "Product removed from cart");
};

export const clearCart = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const cart = await getExistingCart(req);
  if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  successResponse(res, "Cart cleared");
};
