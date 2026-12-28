export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, withApi } from "@/lib/cors";
import { connectDb } from "@/lib/db";
import { REFRESH_COOKIE, clearAuthCookies, getCookie, revokeRefreshToken } from "@/lib/tokens";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => {
    try { await connectDb(); await revokeRefreshToken(getCookie(req, REFRESH_COOKIE)); } catch { /* still clear cookies */ }
    const res = json(req, { message: "Logged out" });
    clearAuthCookies(res);
    return res;
  });
}
