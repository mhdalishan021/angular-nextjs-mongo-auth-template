import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");
// CUSTOMIZE PER APP: password policy lives here, in one place.
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(128);
export const otpPurposeSchema = z.enum(["verify-email", "password-reset"]);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: emailSchema,
  password: passwordSchema,
});
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Password is required") });
export const otpVerifySchema = z.object({
  email: emailSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  purpose: otpPurposeSchema,
});
export const otpResendSchema = z.object({ email: emailSchema, purpose: otpPurposeSchema });
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ password: passwordSchema });
