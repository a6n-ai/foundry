import { createErrorText } from "@foundry/ui/admin/error-text";

const { errorText: fallbackText } = createErrorText({}, "Couldn't save. Try again.");

// A validation error is written for the user (commons ValidationError, or a 400/409/422 an app's wrapper kept
// from its action result). Anything else may be raw, so it gets the fallback.
export function errorText(err: unknown): string {
  if (err instanceof Error) {
    const { status } = err as { status?: unknown };
    if (err.name === "ValidationError" || status === 400 || status === 409 || status === 422) return err.message;
  }
  return fallbackText(err);
}
