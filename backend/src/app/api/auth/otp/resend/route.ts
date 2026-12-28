export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, readJson, withApi } from "@/lib/cors";
import { otpResendSchema } from "@/lib/validation";
import { resendOtp } from "@/lib/auth-service";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => {
    const { email, purpose } = otpResendSchema.parse(await readJson(req));
    return json(req, await resendOtp(email, purpose));
  });
}
