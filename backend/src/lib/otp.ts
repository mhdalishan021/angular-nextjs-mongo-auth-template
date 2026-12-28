import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Otp, type OtpPurpose } from "@/models/Otp";
import { ApiError } from "./errors";
import { sendOtpEmail } from "./mailer";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

/**
 * Create + send a 6-digit OTP. Purpose-scoped, hashed at rest, single use.
 * Throws 429 during the resend cooldown unless `ignoreCooldown` (first send).
 */
export async function createAndSendOtp(
  user: { _id: unknown; email: string },
  purpose: OtpPurpose,
  opts: { ignoreCooldown?: boolean } = {},
): Promise<void> {
  const latest = await Otp.findOne({ email: user.email, purpose, consumedAt: null }).sort({ createdAt: -1 });
  if (!opts.ignoreCooldown && latest && Date.now() - latest.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
    const retryAfter = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - latest.lastSentAt.getTime())) / 1000);
    throw new ApiError(429, `Please wait ${retryAfter}s before requesting another code`, "OTP_COOLDOWN");
  }
  // Invalidate any previous unconsumed codes for this purpose.
  await Otp.updateMany({ email: user.email, purpose, consumedAt: null }, { consumedAt: new Date() });

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await Otp.create({
    userId: user._id,
    email: user.email,
    purpose,
    codeHash: await bcrypt.hash(code, 10),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    lastSentAt: new Date(),
  });
  await sendOtpEmail(user.email, code, purpose);
}

/** Verify a code. Counts attempts, enforces expiry, consumes on success. */
export async function verifyOtp(email: string, code: string, purpose: OtpPurpose) {
  const otp = await Otp.findOne({ email, purpose, consumedAt: null }).sort({ createdAt: -1 });
  if (!otp || otp.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, "Code expired or not found. Request a new code.", "OTP_EXPIRED");
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    throw new ApiError(429, "Too many incorrect attempts. Request a new code.", "OTP_TOO_MANY_ATTEMPTS");
  }
  const ok = await bcrypt.compare(code, otp.codeHash);
  if (!ok) {
    otp.attempts += 1;
    if (otp.attempts >= OTP_MAX_ATTEMPTS) otp.consumedAt = new Date();
    await otp.save();
    throw new ApiError(400, "Incorrect code", "OTP_INVALID");
  }
  otp.consumedAt = new Date();
  await otp.save();
  return otp;
}
