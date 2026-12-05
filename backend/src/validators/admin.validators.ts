import { z } from "zod";

const imageUrlSchema = z.string().url().or(z.string().regex(/^\/uploads\/products\/[a-f0-9-]+\.(jpg|png|webp|gif)$/i));

export const adminLoginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
  }),
});

export const adminCreateSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    role: z.enum(["ADMIN", "SUPER_ADMIN"]).default("ADMIN"),
  }),
});

const variantSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Each option needs a name").max(80),
  sku: z.string().trim().max(60).optional().nullable(),
  price: z.number().positive("Option price must be positive"),
  originalPrice: z.number().positive().optional().nullable(),
  stock: z.number().int().min(0, "Stock cannot be negative"),
  isActive: z.boolean().default(true),
});

// Up to 50 options with distinct names (case-insensitive). An empty list removes all variants.
const variantsSchema = z.array(variantSchema).max(50).optional().refine(
  (list) => !list || new Set(list.map((v) => v.name.trim().toLowerCase())).size === list.length,
  "Option names must be different from each other",
);

export const productCreateSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    slug: z.string().min(2, "Slug is required"),
    category: z.string().min(1, "Category is required"),
    collection: z.string().trim().optional().nullable(),
    skinConcern: z.string().optional().nullable(),
    price: z.number().positive("Price must be positive"),
    originalPrice: z.number().positive().optional().nullable(),
    stock: z.number().int().min(0, "Stock cannot be negative"),
    size: z.string().optional().nullable(),
    shortDescription: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    ingredients: z.string().optional().nullable(),
    benefits: z.string().optional().nullable(),
    usageInstructions: z.string().optional().nullable(),
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
    images: z.array(imageUrlSchema).max(8).optional(),
    optionName: z.string().trim().max(40).optional().nullable(),
    variants: variantsSchema,
  }),
});

export const productUpdateSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    slug: z.string().min(2).optional(),
    category: z.string().min(1).optional(),
    collection: z.string().trim().optional().nullable(),
    skinConcern: z.string().optional().nullable(),
    price: z.number().positive().optional(),
    originalPrice: z.number().positive().optional().nullable(),
    stock: z.number().int().min(0).optional(),
    size: z.string().optional().nullable(),
    shortDescription: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    ingredients: z.string().optional().nullable(),
    benefits: z.string().optional().nullable(),
    usageInstructions: z.string().optional().nullable(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
    images: z.array(imageUrlSchema).max(8).optional(),
    optionName: z.string().trim().max(40).optional().nullable(),
    variants: variantsSchema,
  }),
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
  }),
});

export const categoryCreateSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    slug: z.string().min(2, "Slug is required"),
    description: z.string().optional().nullable(),
    imageUrl: imageUrlSchema.optional().nullable(),
    isActive: z.boolean().default(true),
  }),
});

export const categoryUpdateSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    slug: z.string().min(2).optional(),
    description: z.string().optional().nullable(),
    imageUrl: imageUrlSchema.optional().nullable(),
    isActive: z.boolean().optional(),
  }),
  params: z.object({
    id: z.string().uuid("Invalid category ID"),
  }),
});

export const collectionCreateSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    slug: z.string().min(2, "Slug is required"),
    description: z.string().optional().nullable(),
    imageUrl: imageUrlSchema.optional().nullable(),
    isActive: z.boolean().default(true),
  }),
});

export const categoryProductsSchema = z.object({
  body: z.object({
    // The complete membership: listed products end up in the category; others leave it (to "Uncategorized").
    productIds: z.array(z.string().uuid("Invalid product ID")).max(1000),
  }),
  params: z.object({
    id: z.string().uuid("Invalid category ID"),
  }),
});

export const collectionProductsSchema = z.object({
  body: z.object({
    // The complete membership: listed products end up in the collection, all others are removed from it.
    productIds: z.array(z.string().uuid("Invalid product ID")).max(1000),
  }),
  params: z.object({
    id: z.string().uuid("Invalid collection ID"),
  }),
});

export const collectionUpdateSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    slug: z.string().min(2).optional(),
    description: z.string().optional().nullable(),
    imageUrl: imageUrlSchema.optional().nullable(),
    isActive: z.boolean().optional(),
  }),
  params: z.object({
    id: z.string().uuid("Invalid collection ID"),
  }),
});

export const couponCreateSchema = z.object({
  body: z.object({
    code: z.string().min(2, "Code must be at least 2 characters").toUpperCase(),
    description: z.string().optional().nullable(),
    discountType: z.enum(["PERCENTAGE", "FLAT"]),
    discountValue: z.number().positive("Discount value must be positive"),
    minimumOrderAmount: z.number().min(0).default(0),
    maximumDiscountAmount: z.number().positive().optional().nullable(),
    startDate: z.string().datetime("Invalid start date"),
    expiryDate: z.string().datetime("Invalid expiry date"),
    usageLimit: z.number().int().positive("Usage limit must be positive"),
    perCustomerLimit: z.number().int().positive().optional().nullable(),
    isActive: z.boolean().default(true),
  }),
}).refine((data) => new Date(data.body.expiryDate) > new Date(data.body.startDate), {
  message: "Expiry date must be after start date",
  path: ["body", "expiryDate"],
}).refine((data) => {
  if (data.body.discountType === "PERCENTAGE") {
    return data.body.discountValue <= 100;
  }
  return true;
}, {
  message: "Percentage discount cannot exceed 100%",
  path: ["body", "discountValue"],
});

export const couponUpdateSchema = z.object({
  body: z.object({
    code: z.string().min(2).toUpperCase().optional(),
    description: z.string().optional().nullable(),
    discountType: z.enum(["PERCENTAGE", "FLAT"]).optional(),
    discountValue: z.number().positive().optional(),
    minimumOrderAmount: z.number().min(0).optional(),
    maximumDiscountAmount: z.number().positive().optional().nullable(),
    startDate: z.string().datetime().optional(),
    expiryDate: z.string().datetime().optional(),
    usageLimit: z.number().int().positive().optional(),
    perCustomerLimit: z.number().int().positive().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
  params: z.object({
    id: z.string().uuid("Invalid coupon ID"),
  }),
}).refine((data) => {
  if (data.body.discountType === "PERCENTAGE" && data.body.discountValue !== undefined) {
    return data.body.discountValue <= 100;
  }
  return true;
}, {
  message: "Percentage discount cannot exceed 100%",
  path: ["body", "discountValue"],
});

export const orderStatusUpdateSchema = z.object({
  body: z.object({
    orderStatus: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
    paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
  }).refine((body) => body.orderStatus || body.paymentStatus, "At least one status is required"),
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
});

const shipmentText = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => v || null);
export const orderShipmentSchema = z.object({
  body: z.object({
    courierName: shipmentText(80),
    trackingNumber: shipmentText(80),
    trackingUrl: z.union([z.string().trim().max(500).regex(/^https?:\/\//i, "Tracking link must start with http(s)://"), z.literal("")]).optional().nullable().transform((v) => v || null),
  }),
  params: z.object({ id: z.string().uuid("Invalid order ID") }),
});

export const couponFilterSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    search: z.string().optional(),
    status: z.enum(["Active", "Inactive"]).optional(),
    sort: z.string().optional(),
    order: z.enum(["asc", "desc"]).default("desc"),
  }),
});

export const paginationSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    search: z.string().optional(),
    sort: z.string().optional(),
    order: z.enum(["asc", "desc"]).default("desc"),
  }),
});

export const productFilterSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    search: z.string().optional(),
    category: z.string().optional(),
    collection: z.string().optional(),
    isActive: z.enum(["true", "false"]).optional(),
    stockStatus: z.enum(["IN", "LOW", "OUT"]).optional(),
    sort: z.string().optional(),
    order: z.enum(["asc", "desc"]).default("desc"),
  }),
});

export const orderFilterSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    search: z.string().optional(),
    orderStatus: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
    paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
    sort: z.string().optional(),
    order: z.enum(["asc", "desc"]).default("desc"),
  }),
});

export const customerFilterSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    search: z.string().optional(),
    status: z.enum(["Active", "Inactive"]).optional(),
    sort: z.string().optional(),
    order: z.enum(["asc", "desc"]).default("desc"),
  }),
});

const socialUrl = z.union([z.string().trim().url().regex(/^https:\/\//, "Use an https:// link"), z.literal("")]).optional().nullable();
const stripBidi = (v: string) => v.replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "").trim();

export const settingsUpdateSchema = z.object({
  body: z.object({
    storeName: z.string().optional().nullable(),
    storeEmail: z.string().email().optional().nullable(),
    storePhone: z.string().optional().nullable(),
    whatsappNumber: z.union([
      z.string()
        .transform(stripBidi)
        .refine(
          (v) => v === "" || (/^\+?[\d\s()-]+$/.test(v) && [10, 11, 12, 13, 14, 15].includes(v.replace(/\D/g, "").replace(/^0+/, "").length)),
          "Enter a WhatsApp number with country code, e.g. +91 98765 43210",
        ),
      z.literal(""),
    ]).optional().nullable(),
    storeAddress: z.string().optional().nullable(),
    shippingFee: z.number().min(0).optional().nullable(),
    freeShippingThreshold: z.number().min(0).optional().nullable(),
    lowStockAlertThreshold: z.number().int().positive().optional().nullable(),
    currency: z.string().optional().nullable(),
    announcementText: z.string().trim().max(200).optional().nullable(),
    instagramUrl: socialUrl,
    facebookUrl: socialUrl,
    pinterestUrl: socialUrl,
  }),
});

// Internal storefront path ("/shop", "/product/x") or an absolute http(s) URL.
const bannerLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^\/(?!\/)/.test(v) || /^https?:\/\//i.test(v), "Link must start with / or http(s)://");

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));
const optionalDate = z.union([z.string().datetime({ offset: true }), z.literal(""), z.null()]).optional()
  .transform((v) => (v ? new Date(v) : v === undefined ? undefined : null));

const bannerFields = {
  title: optionalText(120),
  subtitle: optionalText(250),
  imageUrl: imageUrlSchema,
  linkUrl: bannerLinkSchema.optional().nullable().transform((v) => (v ? v : null)),
  ctaLabel: optionalText(40),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
  startsAt: optionalDate,
  endsAt: optionalDate,
};

const endsAfterStart = (b: { startsAt?: Date | null; endsAt?: Date | null }) => !b.startsAt || !b.endsAt || b.endsAt > b.startsAt;

export const bannerCreateSchema = z.object({
  body: z.object(bannerFields).refine(endsAfterStart, { message: "End date must be after start date", path: ["endsAt"] }),
});

export const bannerUpdateSchema = z.object({
  body: z.object(bannerFields).partial().refine(endsAfterStart, { message: "End date must be after start date", path: ["endsAt"] }),
  params: z.object({ id: z.string().uuid("Invalid banner ID") }),
});

export const bannerReorderSchema = z.object({
  body: z.object({ ids: z.array(z.string().uuid("Invalid banner ID")).min(1).max(100) }),
});
