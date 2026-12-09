import { randomBytes } from "node:crypto";

const COOKIE = "clover_oauth_state";
const MAX_AGE_SEC = 60 * 10;

/** Structural subset of Next's `cookies()` result; any framework's cookie store with these methods fits. */
export interface CookieJar {
  get(name: string): { value: string } | undefined;
  set(
    name: string,
    value: string,
    options: { httpOnly: boolean; sameSite: "lax"; secure: boolean; path: string; maxAge: number },
  ): void;
  delete(name: string): void;
}

export async function createCloverOAuthState(jar: CookieJar): Promise<string> {
  const state = randomBytes(24).toString("base64url");
  jar.set(COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SEC,
  });
  return state;
}

export async function consumeCloverOAuthState(
  jar: CookieJar,
  expected: string | null | undefined,
): Promise<boolean> {
  const stored = jar.get(COOKIE)?.value;
  jar.delete(COOKIE);
  if (!expected || !stored) return false;
  return stored === expected;
}
