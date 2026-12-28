import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

/** Convert any thrown error into the standard { message, code?, errors? } shape. */
export function toErrorBody(err: unknown): { status: number; body: Record<string, unknown> } {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      body: { message: err.message, ...(err.code ? { code: err.code } : {}), ...(err.errors ? { errors: err.errors } : {}) },
    };
  }
  if (err instanceof ZodError) {
    const errors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_";
      (errors[key] ??= []).push(issue.message);
    }
    return { status: 400, body: { message: "Validation failed", errors } };
  }
  console.error(err);
  return { status: 500, body: { message: "Internal server error" } };
}
