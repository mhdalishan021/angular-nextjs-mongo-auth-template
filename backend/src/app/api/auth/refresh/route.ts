export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, withApi } from "@/lib/cors";
import { connectDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { REFRESH_COOKIE, clearAuthCookies, findRefreshToken, getCookie, issueSession } from "@/lib/tokens";
import { User, publicUser } from "@/models/User";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => {
    await connectDb();
    const stored = await findRefreshToken(getCookie(req, REFRESH_COOKIE));
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      const res = json(req, { message: "Session expired. Please log in again.", code: "SESSION_EXPIRED" }, 401);
      clearAuthCookies(res);
      return res;
    }
    const user = await User.findById(stored.userId);
    if (!user) throw new ApiError(401, "Session expired. Please log in again.", "SESSION_EXPIRED");
    // Rotation: revoke the used refresh token, issue a fresh pair.
    stored.revokedAt = new Date();
    await stored.save();
    const res = json(req, { message: "Session refreshed", user: publicUser(user) });
    await issueSession(res, String(user._id), user.role);
    return res;
  });
}
