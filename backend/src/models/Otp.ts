import { Schema, model, models } from "mongoose";

export type OtpPurpose = "verify-email" | "password-reset";

const otpSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: ["verify-email", "password-reset"], required: true },
    codeHash: { type: String, required: true }, // hashed at rest, never store the plain code
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    consumedAt: { type: Date, default: null },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true },
);
otpSchema.index({ email: 1, purpose: 1, createdAt: -1 });
// Let MongoDB clean up expired OTPs automatically.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Otp = models.Otp ?? model("Otp", otpSchema);
