import crypto from "crypto";
import jwt from "jsonwebtoken";
import type { NextResponse } from "next/server";
import { env, requireEnv } from "./env";
import { RefreshToken } from "@/models/RefreshToken";

export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";
export const RESET_COOKIE = "password_reset_token";

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: env.cookieSameSite,
    // SameSite=None requires Secure in browsers.
    secure: env.cookieSameSite === "none" ? true : env.cookieSecure,
    path: "/",
    maxAge: maxAgeSeconds,
  } as const;
}

export function signAccessToken(userId: string, role: string): string {
  return jwt.sign({ sub: userId, role, type: "access" }, requireEnv("JWT_ACCESS_SECRET"), {
    expiresIn: env.accessTokenTtlSeconds,
  });
}

export function verifyAccessToken(token: string): { sub: string; role: string } | null {
  try {
    const payload = jwt.verify(token, requireEnv("JWT_ACCESS_SECRET")) as jwt.JwtPayload;
    if (payload.type !== "access" || !payload.sub) return null;
    return { sub: payload.sub, role: String(payload.role ?? "user") };
  } catch {
    return null;
  }
}

/** Short-lived token proving the password-reset OTP was verified. */
export function signResetToken(userId: string): string {
  return jwt.sign({ sub: userId, type: "password-reset" }, process.env.JWT_RESET_SECRET ?? requireEnv("JWT_ACCESS_SECRET"), {
    expiresIn: 10 * 60,
  });
}
export function verifyResetToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, process.env.JWT_RESET_SECRET ?? requireEnv("JWT_ACCESS_SECRET"), {
      }) as jwt.JwtPayload;
    return payload.type === "password-reset" && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/** Issue a fresh access + rotating refresh token pair and set httpOnly cookies. */
export async function issueSession(res: NextResponse, userId: string, role: string): Promise<void> {
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  await RefreshToken.create({
    userId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000),
  });
  res.cookies.set(ACCESS_COOKIE, signAccessToken(userId, role), cookieOptions(env.accessTokenTtlSeconds));
  res.cookies.set(REFRESH_COOKIE, refreshToken, cookieOptions(env.refreshTokenTtlDays * 24 * 60 * 60));
}

export function setResetCookie(res: NextResponse, userId: string): void {
  res.cookies.set(RESET_COOKIE, signResetToken(userId), cookieOptions(10 * 60));
}

export function clearAuthCookies(res: NextResponse): void {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, RESET_COOKIE]) {
    res.cookies.set(name, "", cookieOptions(0));
  }
}

export function getCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/** Authenticated user id from the access cookie (or Authorization: Bearer for non-browser clients). */
export function getAuthUserId(req: Request): string | null {
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const token = getCookie(req, ACCESS_COOKIE) ?? bearer;
  return token ? verifyAccessToken(token)?.sub ?? null : null;
}

export async function findRefreshToken(raw: string | null) {
  if (!raw) return null;
  return RefreshToken.findOne({ tokenHash: hashToken(raw) });
}
export async function revokeRefreshToken(raw: string | null): Promise<void> {
  if (!raw) return;
  await RefreshToken.updateOne({ tokenHash: hashToken(raw), revokedAt: null }, { revokedAt: new Date() });
}
export async function revokeAllRefreshTokens(userId: string): Promise<void> {
  await RefreshToken.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
}
