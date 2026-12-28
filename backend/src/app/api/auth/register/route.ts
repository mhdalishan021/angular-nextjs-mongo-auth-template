export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, readJson, withApi } from "@/lib/cors";
import { registerSchema } from "@/lib/validation";
import { registerUser } from "@/lib/auth-service";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => json(req, await registerUser(registerSchema.parse(await readJson(req))), 201));
}
