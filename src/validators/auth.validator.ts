// src/validators/auth.validator.ts
import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(2).max(100).trim(),
  email: z.string().email().optional(),
  phone: z.string()
    .regex(/^\+?[1-9]\d{9,14}$/, "Invalid phone number")
    .optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must contain uppercase letter")
    .regex(/[a-z]/, "Must contain lowercase letter")
    .regex(/[0-9]/, "Must contain a number")
    .regex(/[@$!%*?&#]/, "Must contain a special character"),
}).refine((data) => data.email || data.phone, {
  message: "Either email or phone is required",
});

export const loginSchema = z.object({
  identifier: z.string().min(1, "Identifier is required").trim(),
  password: z.string().min(1, "Password is required"),
});