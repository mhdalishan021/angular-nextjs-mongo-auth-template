export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, readJson, withApi } from "@/lib/cors";
import { forgotPasswordSchema } from "@/lib/validation";
import { forgotPassword } from "@/lib/auth-service";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => {
    const { email } = forgotPasswordSchema.parse(await readJson(req));
    return json(req, await forgotPassword(email)); // always generic (enumeration-safe)
  });
}
