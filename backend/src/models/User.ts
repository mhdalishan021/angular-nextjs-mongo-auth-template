import { Schema, model, models, type InferSchemaType } from "mongoose";

/**
 * CUSTOMIZE PER APP: add app-specific fields here (avatarUrl, phone, ...).
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isEmailVerified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: unknown };
export const User = models.User ?? model("User", userSchema);

/** Shape sent to the frontend — never include passwordHash. */
export function publicUser(user: {
  _id: unknown; name: string; email: string; role: string; isEmailVerified: boolean;
  createdAt?: Date; updatedAt?: Date;
}) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
