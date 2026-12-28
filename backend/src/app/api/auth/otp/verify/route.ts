export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, readJson, withApi } from "@/lib/cors";
import { otpVerifySchema } from "@/lib/validation";
import { publicUser, verifyEmailOtp, verifyPasswordResetOtp } from "@/lib/auth-service";
import { issueSession, setResetCookie } from "@/lib/tokens";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => {
    const { email, code, purpose } = otpVerifySchema.parse(await readJson(req));
    if (purpose === "verify-email") {
      const user = await verifyEmailOtp(email, code);
      const res = json(req, { message: "Email verified", user: publicUser(user) });
      await issueSession(res, String(user._id), user.role); // log in straight away
      return res;
    }
    const user = await verifyPasswordResetOtp(email, code);
    const res = json(req, { message: "Code verified. Set a new password.", purpose });
    setResetCookie(res, String(user._id)); // 10-min httpOnly proof for /reset-password
    return res;
  });
}
