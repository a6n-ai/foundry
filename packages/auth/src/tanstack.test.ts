import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { workerAuthOptions, type WorkerAuthInput } from "./tanstack";

const STATUS: Record<string, string> = { ok: "active", removed: "removed", "gone@x.test": "removed" };

function input(over: Partial<WorkerAuthInput> = {}): WorkerAuthInput {
  return {
    appName: "app",
    secret: "test-secret-".padEnd(40, "x"),
    baseURL: "https://app.test",
    database: memoryAdapter({}),
    store: {
      statusByEmail: vi.fn(async (email: string) => STATUS[email] ?? null),
      statusById: vi.fn(async (id: string) => STATUS[id] ?? null),
      newestOrganizationId: vi.fn(async () => "org_1"),
      markPasswordSet: vi.fn(async () => {}),
      touchSignIn: vi.fn(async () => {}),
    },
    generateId: (model) => `${model}_1`,
    ipAddressHeaders: ["x-ip"],
    waitUntil: vi.fn(),
    sendCode: vi.fn(async () => {}),
    organization: { allowUserToCreateOrganization: true },
    ...over,
  };
}

describe("workerAuthOptions", () => {
  it("locks down sign-up, routes, rate limits and the cookie cache", () => {
    const o = workerAuthOptions(input());
    expect(o.emailAndPassword).toMatchObject({ enabled: true, disableSignUp: true, minPasswordLength: 12, revokeSessionsOnPasswordReset: true });
    expect(o.plugins!.map((p) => p.id)).not.toContain("tanstack-start-cookies");
    expect(o.disabledPaths).toEqual(expect.arrayContaining(["/organization/list-members", "/organization/invite-member", "/organization/create"]));
    expect(o.disabledPaths).not.toContain("/organization/set-active");
    expect(o.rateLimit).toMatchObject({ enabled: true, storage: "database" });
    expect(o.session!.cookieCache).toEqual({ enabled: false });
  });

  it("stores sign-in codes hashed", () => {
    const otp = workerAuthOptions(input()).plugins!.find((p) => p.id === "email-otp") as { options?: unknown };
    expect(otp.options).toMatchObject({ storeOTP: "hashed" });
  });

  it("refuses to build without a secret or base URL", () => {
    expect(() => workerAuthOptions(input({ secret: undefined }))).toThrow("BETTER_AUTH_SECRET is missing");
    expect(() => workerAuthOptions(input({ baseURL: undefined }))).toThrow("BETTER_AUTH_URL is missing");
  });

  it("puts app plugins last and forbids user-created organisations", () => {
    const o = workerAuthOptions(input({ plugins: [{ id: "extra" }] }));
    expect(o.plugins!.map((p) => p.id)).toEqual(["organization", "email-otp", "extra"]);
    expect((o.plugins![0] as { options?: unknown }).options).toMatchObject({ allowUserToCreateOrganization: false });
  });

  it("admits only active users to a session, in their newest organisation", async () => {
    const i = input();
    const { create } = workerAuthOptions(i).databaseHooks!.session!;
    await expect(create!.before!({ userId: "removed" } as never)).rejects.toMatchObject({ status: "FORBIDDEN" });
    await expect(create!.before!({ userId: "unknown" } as never)).rejects.toMatchObject({ status: "FORBIDDEN" });
    expect(await create!.before!({ userId: "ok" } as never)).toMatchObject({ data: { activeOrganizationId: "org_1" } });
    await create!.after!({ userId: "ok" } as never);
    expect(i.store.touchSignIn).toHaveBeenCalledWith("ok");
  });

  // Type-only: fails typecheck if the return annotation hides the plugin and additionalFields types.
  it("keeps the inferred api and user fields", () => {
    const auth = betterAuth(workerAuthOptions(input()));
    expectTypeOf(auth.api.setActiveOrganization).toBeFunction();
    expectTypeOf<(typeof auth.$Infer.Session)["user"]>().toHaveProperty("status").toEqualTypeOf<string>();
    expectTypeOf<(typeof auth.$Infer.Session)["user"]>().toHaveProperty("passwordSet").toEqualTypeOf<boolean>();
  });

  it("marks the password set on reset", async () => {
    const i = input();
    await workerAuthOptions(i).emailAndPassword!.onPasswordReset!({ user: { id: "ok" } } as never);
    expect(i.store.markPasswordSet).toHaveBeenCalledWith("ok");
  });

  it("swaps a removed user's email on credential routes only", async () => {
    const before = workerAuthOptions(input()).hooks!.before!;
    const run = (path: string, email: string) => before({ path, body: { email, password: "p" } } as never);
    expect(await run("/sign-in/email", "Gone@x.test")).toMatchObject({
      context: { body: { email: expect.stringContaining("@removed.invalid"), password: "p" } },
    });
    expect(await run("/sign-in/email", "nobody@x.test")).toBeUndefined();
    expect(await run("/organization/set-active", "gone@x.test")).toBeUndefined();
  });

  // Through a real request, so the before hook and the OTP sender run as Better Auth calls them.
  it("sends no code to a removed user and answers like an unknown email", async () => {
    const user = (email: string) => ({ id: email, email, name: email, emailVerified: true, createdAt: new Date(), updatedAt: new Date() });
    const database = memoryAdapter({ user: [user("gone@x.test"), user("ok@x.test")], verification: [], rateLimit: [] });
    const sent: Promise<unknown>[] = [];
    const i = input({ database, waitUntil: (p) => void sent.push(p) });
    const auth = betterAuth(workerAuthOptions(i));
    const send = (email: string) =>
      auth.handler(
        new Request("https://app.test/api/auth/email-otp/send-verification-otp", {
          method: "POST",
          headers: { "content-type": "application/json", "x-ip": "10.0.0.1" },
          body: JSON.stringify({ email, type: "sign-in" }),
        }),
      );
    const removed = await send("Gone@x.test");
    const unknown = await send("nobody@x.test");
    expect([removed.status, await removed.json()]).toEqual([unknown.status, await unknown.json()]);
    await send("ok@x.test");
    await Promise.all(sent);
    expect(i.store.statusByEmail).toHaveBeenCalledWith("gone@x.test");
    expect(vi.mocked(i.sendCode).mock.calls).toEqual([["ok@x.test", expect.any(String), "sign-in"]]);
  });
});
