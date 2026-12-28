export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { handleOptions, json, withApi } from "@/lib/cors";
import { connectDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { getAuthUserId } from "@/lib/tokens";
import { User, publicUser } from "@/models/User";
export const OPTIONS = handleOptions;
export async function GET(req: Request) {
  return withApi(req, async () => {
    const userId = getAuthUserId(req);
    if (!userId) throw new ApiError(401, "Not authenticated", "UNAUTHENTICATED");
    await connectDb();
    const user = await User.findById(userId);
    if (!user) throw new ApiError(401, "Not authenticated", "UNAUTHENTICATED");
    return json(req, { user: publicUser(user) });
  });
}
