/**
 * Central place for environment variables.
 * CUSTOMIZE PER APP: set these in backend/.env (never commit .env).
 * Secrets are read lazily so `next build` works without real secrets.
 */
export const env = {
  appName: process.env.APP_NAME ?? "My App",
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:4200",
  isProduction: process.env.NODE_ENV === "production",
  accessTokenTtlSeconds: Number(process.env.ACCESS_TOKEN_TTL_SECONDS ?? 15 * 60),
  refreshTokenTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30),
  cookieSameSite: (process.env.COOKIE_SAME_SITE ?? "lax") as "lax" | "strict" | "none",
  cookieSecure:
    process.env.COOKIE_SECURE != null
      ? process.env.COOKIE_SECURE === "true"
      : process.env.NODE_ENV === "production",
};

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}. See backend/.env.example`);
  return value;
}
