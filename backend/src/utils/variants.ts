import { Prisma } from "@prisma/client";

/**
 * Product variants (e.g. Size: 50 ml / 100 ml). A product with active variants is bought by variant: each variant
 * has its own price and stock. The product's own price and stock then mirror its variants (lowest price, total
 * stock), so listings, filters, sorting, low-stock alerts and structured data keep working unchanged.
 */

export const activeVariantsInclude = {
  variants: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }] },
};

type Priced = { price: Prisma.Decimal | number };

/** What one unit of a cart line costs: the variant's price if it has one, else the product's. */
export const unitPrice = (item: { product: Priced; variant?: Priced | null }) => Number((item.variant ?? item.product).price);

export const formatVariant = (v: { id: string; name: string; sku: string | null; price: Prisma.Decimal; originalPrice: Prisma.Decimal | null; stock: number; isActive: boolean; sortOrder: number }) => ({
  id: v.id,
  name: v.name,
  sku: v.sku,
  price: Number(v.price),
  originalPrice: v.originalPrice === null ? null : Number(v.originalPrice),
  stock: v.stock,
  isActive: v.isActive,
  sortOrder: v.sortOrder,
});

/** Re-derives a product's price, compare-at price and stock from its active variants (no-op without variants). */
export const syncProductFromVariants = async (tx: Prisma.TransactionClient, productId: string) => {
  const variants = await tx.productVariant.findMany({ where: { productId, isActive: true } });
  if (!variants.length) return;
  const cheapest = variants.reduce((min, v) => (Number(v.price) < Number(min.price) ? v : min));
  await tx.product.update({
    where: { id: productId },
    data: {
      price: cheapest.price,
      originalPrice: cheapest.originalPrice,
      stock: variants.reduce((sum, v) => sum + v.stock, 0),
    },
  });
};

export type VariantInput = { id?: string; name: string; sku?: string | null; price: number; originalPrice?: number | null; stock: number; isActive?: boolean };

/**
 * Replaces a product's variants with the given list: rows with a known id are updated, new rows created, and
 * missing rows deleted (past orders keep their variant name; carts holding a deleted variant lose that line).
 */
export const saveVariants = async (tx: Prisma.TransactionClient, productId: string, input: VariantInput[]) => {
  const existing = await tx.productVariant.findMany({ where: { productId }, select: { id: true } });
  const existingIds = new Set(existing.map((v) => v.id));
  const keepIds = input.map((v) => v.id).filter((id): id is string => Boolean(id && existingIds.has(id)));
  await tx.productVariant.deleteMany({ where: { productId, id: { notIn: keepIds } } });

  // Rename in two passes so swapping two names doesn't trip the (productId, name) unique index.
  for (const id of keepIds) {
    await tx.productVariant.update({ where: { id }, data: { name: `__renaming_${id}` } });
  }
  for (const [index, v] of input.entries()) {
    const data = {
      name: v.name.trim(),
      sku: v.sku?.trim() || null,
      price: v.price,
      originalPrice: v.originalPrice ?? null,
      stock: v.stock,
      isActive: v.isActive ?? true,
      sortOrder: index,
    };
    if (v.id && existingIds.has(v.id)) await tx.productVariant.update({ where: { id: v.id }, data });
    else await tx.productVariant.create({ data: { ...data, productId } });
  }
  await syncProductFromVariants(tx, productId);
};
