import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email({ error: "Enter a valid email address" })).pipe(z.string().max(254));

const password = z
  .string()
  .min(8, { error: "Password must be at least 8 characters" })
  .max(72, { error: "Password must be at most 72 characters" })
  .regex(/[A-Za-z]/, { error: "Password must contain a letter" })
  .regex(/[0-9]/, { error: "Password must contain a number" });

const fullName = z
  .string()
  .trim()
  .min(2, { error: "Enter your full name" })
  .max(100, { error: "Name is too long" });

/** Indian mobile or international format; stored as digits with optional leading +. */
export const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+?[0-9]{10,15}$/, { error: "Enter a valid phone number" }));

const optionalPhone = z.union([z.literal("").transform(() => null), phone]);

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password" }).max(72),
});

export const signUpSchema = z
  .object({
    fullName,
    email,
    phone: optionalPhone,
    password,
    confirmPassword: z.string(),
    terms: z.literal("on", { error: "You must accept the terms to continue" }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match",
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match",
  });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Must be at most ${max} characters` })
    .transform((v) => (v === "" ? null : v));

export const profileSchema = z.object({
  fullName,
  phone: optionalPhone,
  city: optionalText(60),
  state: optionalText(60),
});

export type FieldErrors = Partial<Record<string, string[]>>;

export interface FormState {
  ok?: boolean;
  message?: string;
  fieldErrors?: FieldErrors;
  values?: Record<string, string>;
}
