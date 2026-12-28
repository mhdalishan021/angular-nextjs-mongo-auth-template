export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, readJson, withApi } from "@/lib/cors";
import { resetPasswordSchema } from "@/lib/validation";
import { resetPassword } from "@/lib/auth-service";
import { ApiError } from "@/lib/errors";
import { RESET_COOKIE, clearAuthCookies, getCookie, revokeAllRefreshTokens, verifyResetToken } from "@/lib/tokens";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => {
    const { password } = resetPasswordSchema.parse(await readJson(req));
    const userId = verifyResetToken(getCookie(req, RESET_COOKIE) ?? "");
    if (!userId) throw new ApiError(401, "Reset session expired. Request a new code.", "RESET_EXPIRED");
    await resetPassword(userId, password);
    await revokeAllRefreshTokens(userId); // log out everywhere after a reset
    const res = json(req, { message: "Password updated. Please log in." });
    clearAuthCookies(res);
    return res;
  });
}
