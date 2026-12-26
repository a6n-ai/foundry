const DEFAULT_FALLBACK = "Something went wrong. Try again."

// The server's fixed copy maps to plain words; anything unknown (a network failure, a 500) gets the fallback, never the raw text.
export function createErrorText(copy: Record<string, string>, fallback = DEFAULT_FALLBACK) {
  const map = new Map(Object.entries(copy))
  return {
    errorText: (err: unknown): string => map.get(err instanceof Error ? err.message : "") ?? fallback,
    reasonText: (code: string | null): string | null => (code ? (map.get(code) ?? fallback) : null),
  }
}

// A validation error is written for the user (commons ValidationError, or a 400/401/403/409/422 an app's wrapper
// kept from its action result). Anything else may be raw, so it gets the fallback.
const USER_FACING = new Set<unknown>([400, 401, 403, 409, 422])

export function userErrorText(err: unknown, fallback = DEFAULT_FALLBACK): string {
  if (!(err instanceof Error)) return fallback
  const { status } = err as { status?: unknown }
  return ((err.name === "ValidationError" || USER_FACING.has(status)) && err.message) || fallback
}
