import type { ApiErrorBody } from "./auth.models";
/** Extract a readable message from the backend { message, errors? } shape. */
export function apiErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const body = (err as { error?: ApiErrorBody })?.error;
  if (body?.errors) {
    const first = Object.values(body.errors).flat()[0];
    if (first) return first;
  }
  return body?.message ?? fallback;
}
export function apiErrorCode(err: unknown): string | undefined {
  return (err as { error?: ApiErrorBody })?.error?.code;
}
