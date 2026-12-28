import bcrypt from "bcryptjs";
import { connectDb } from "./db";
import { ApiError } from "./errors";
import { createAndSendOtp, verifyOtp } from "./otp";
import { User, publicUser } from "@/models/User";
import type { OtpPurpose } from "@/models/Otp";

/**
 * All auth business logic lives here (not in route handlers / pages),
 * so route handlers stay thin and the logic is easy to reuse/test.
 */
export async function registerUser(input: { name: string; email: string; password: string }) {
  await connectDb();
  const existing = await User.findOne({ email: input.email });
  if (existing?.isEmailVerified) {
    throw new ApiError(409, "An account with this email already exists. Please log in.", "EMAIL_EXISTS");
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  // Re-registering an unverified email updates it and sends a fresh code.
  const user = existing
    ? await User.findByIdAndUpdate(existing._id, { name: input.name, passwordHash }, { new: true })
    : await User.create({ name: input.name, email: input.email, passwordHash });
  await createAndSendOtp(user, "verify-email", { ignoreCooldown: !existing });
  return { message: "Account created. Enter the 6-digit code sent to your email.", email: user.email, purpose: "verify-email" as const };
}

export async function loginUser(input: { email: string; password: string }) {
  await connectDb();
  const user = await User.findOne({ email: input.email });
  // Generic error: do not reveal whether the email exists.
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new ApiError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }
  if (!user.isEmailVerified) {
    throw new ApiError(403, "Please verify your email first", "EMAIL_NOT_VERIFIED");
  }
  return user;
}

export async function verifyEmailOtp(email: string, code: string) {
  await connectDb();
  await verifyOtp(email, code, "verify-email");
  const user = await User.findOneAndUpdate({ email }, { isEmailVerified: true }, { new: true });
  if (!user) throw new ApiError(404, "User not found");
  return user;
}

export async function verifyPasswordResetOtp(email: string, code: string) {
  await connectDb();
  await verifyOtp(email, code, "password-reset");
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, "User not found");
  return user;
}

export async function resendOtp(email: string, purpose: OtpPurpose) {
  await connectDb();
  const user = await User.findOne({ email });
  // Only send when it makes sense; response stays generic either way.
  if (user && (purpose === "password-reset" || !user.isEmailVerified)) {
    await createAndSendOtp(user, purpose); // may throw 429 cooldown
  }
  return { message: "If an account exists for this email, a code has been sent." };
}

/** Enumeration-safe: always the same generic response. */
export async function forgotPassword(email: string) {
  await connectDb();
  const user = await User.findOne({ email });
  if (user) {
    try {
      await createAndSendOtp(user, "password-reset");
    } catch {
      // Cooldown etc. must not leak account existence — swallow here.
    }
  }
  return { message: "If an account exists for this email, a password reset code has been sent." };
}

export async function resetPassword(userId: string, password: string) {
  await connectDb();
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.findByIdAndUpdate(userId, { passwordHash, isEmailVerified: true }, { new: true });
  if (!user) throw new ApiError(404, "User not found");
  return user;
}

export { publicUser };
