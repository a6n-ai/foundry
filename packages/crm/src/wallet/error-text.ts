import { createErrorText } from "@foundry/ui/admin/error-text";

const { errorText: fallbackText } = createErrorText({}, "Couldn't save. Try again.");

// A validation error is written for the user (commons ValidationError, or a 400/401/403/409/422 an app's wrapper
// kept from its action result). Anything else may be raw, so it gets the fallback.
const USER_FACING = new Set<unknown>([400, 401, 403, 409, 422]);

export function errorText(err: unknown): string {
  if (err instanceof Error) {
    const { status } = err as { status?: unknown };
    if (err.name === "ValidationError" || USER_FACING.has(status)) return err.message || fallbackText(err);
  }
  return fallbackText(err);
}
