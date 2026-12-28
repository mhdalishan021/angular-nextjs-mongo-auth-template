export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, readJson, withApi } from "@/lib/cors";
import { loginSchema } from "@/lib/validation";
import { loginUser, publicUser } from "@/lib/auth-service";
import { issueSession } from "@/lib/tokens";
export const OPTIONS = handleOptions;
export async function POST(req: Request) {
  return withApi(req, async () => {
    const user = await loginUser(loginSchema.parse(await readJson(req)));
    const res = json(req, { message: "Logged in", user: publicUser(user) });
    await issueSession(res, String(user._id), user.role);
    return res;
  });
}
