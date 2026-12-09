import { describe, expect, it } from "vitest";
import { consumeCloverOAuthState, createCloverOAuthState, type CookieJar } from "./oauth-state";

type Opts = Parameters<CookieJar["set"]>[2];

function mapJar() {
  const store = new Map<string, string>();
  const options = new Map<string, Opts>();
  const jar: CookieJar = {
    get: (name) => (store.has(name) ? { value: store.get(name)! } : undefined),
    set: (name, value, opts) => {
      store.set(name, value);
      options.set(name, opts);
    },
    delete: (name) => void store.delete(name),
  };
  return { jar, store, options };
}

describe("clover oauth state", () => {
  it("create sets an httpOnly cookie with maxAge 600 and returns the same state", async () => {
    const { jar, store, options } = mapJar();
    const state = await createCloverOAuthState(jar);
    expect([...store.values()]).toEqual([state]);
    const opts = options.get("clover_oauth_state")!;
    expect(opts.httpOnly).toBe(true);
    expect(opts.maxAge).toBe(600);
    expect(opts.sameSite).toBe("lax");
    expect(opts.path).toBe("/");
  });

  it("consume with the matching state is true and deletes the cookie; a second consume is false", async () => {
    const { jar, store } = mapJar();
    const state = await createCloverOAuthState(jar);
    expect(await consumeCloverOAuthState(jar, state)).toBe(true);
    expect(store.size).toBe(0);
    expect(await consumeCloverOAuthState(jar, state)).toBe(false);
  });

  it("consume with a missing or wrong state is false", async () => {
    const { jar } = mapJar();
    await createCloverOAuthState(jar);
    expect(await consumeCloverOAuthState(jar, "wrong")).toBe(false);
    const fresh = mapJar();
    const state = await createCloverOAuthState(fresh.jar);
    expect(await consumeCloverOAuthState(fresh.jar, null)).toBe(false);
    expect(await consumeCloverOAuthState(mapJar().jar, state)).toBe(false);
  });
});
