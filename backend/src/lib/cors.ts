import { NextResponse } from "next/server";
import { env } from "./env";
import { toErrorBody } from "./errors";

/**
 * Exact-origin CORS with credentials. Never use "*" with credentialed cookies.
 * FRONTEND_URL must be the exact Angular origin, e.g. http://localhost:4200
 */
export function corsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
  if (origin && origin === env.frontendUrl) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

export function handleOptions(req: Request): NextResponse {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}

export function json(req: Request, body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: corsHeaders(req) });
}

/** Wrap a route handler: uniform JSON errors + CORS on every response. */
export async function withApi(req: Request, fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return json(req, body, status);
  }
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
