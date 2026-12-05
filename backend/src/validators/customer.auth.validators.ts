import { z } from "zod";

export const customerRegisterSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters long").max(120, "Name is too long"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10, "Phone number must be at least 10 digits").optional().nullable(),
    password: z.string().min(8, "Password must be at least 8 characters long").max(128),
  }),
});

export const customerLoginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({ email: z.string().trim().email("Invalid email address").max(320) }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().regex(/^[a-f0-9]{64}$/, "This reset link is invalid"),
    password: z.string().min(8, "Password must be at least 8 characters long").max(128),
  }),
});

export const customerUpdateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters long").max(120, "Name is too long").optional(),
    phone: z.string().trim().max(30).refine((v) => v === "" || v.replace(/\D/g, "").length >= 10, "Phone number must be at least 10 digits").optional().nullable(),
  }),
});
