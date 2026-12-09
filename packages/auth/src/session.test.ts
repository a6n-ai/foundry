import { describe, expect, it, vi } from "vitest";
import { createGetSession } from "./session";

const headers = async () => new Headers();
const make = (getSession: () => Promise<unknown>, extra: Partial<Parameters<typeof createGetSession>[0]> = {}) =>
  createGetSession({ auth: { api: { getSession } }, headers, rethrow: () => {}, ...extra });

describe("createGetSession", () => {
  it("exposes publicId as the id, defaults the role, and carries the active org", async () => {
    const getSession = make(async () => ({
      user: { id: "1", publicId: "usr_a", email: "a@x.test" },
      session: { activeOrganizationId: "org_1" },
    }));
    expect(await getSession()).toEqual({
      user: { id: "usr_a", role: "user", email: "a@x.test", platformRole: null },
      session: { activeOrganizationId: "org_1" },
    });
  });

  it("fails closed when publicId is missing, and on no user", async () => {
    expect(await make(async () => ({ user: { id: "1" } }))()).toBeNull();
    expect(await make(async () => null)()).toBeNull();
  });

  it("treats a throw as unauthenticated when rethrow lets it pass", async () => {
    expect(await make(async () => { throw new Error("no request"); })()).toBeNull();
  });

  it("calls rethrow with the error and lets its throw propagate", async () => {
    const control = new Error("control flow");
    const rethrow = vi.fn((e: unknown) => { throw e; });
    await expect(make(async () => { throw control; }, { rethrow })()).rejects.toBe(control);
    expect(rethrow).toHaveBeenCalledWith(control);
  });

  it("treats a rejecting headers() as unauthenticated", async () => {
    const getSession = vi.fn(async () => ({ user: { id: "1", publicId: "usr_a" } }));
    const s = make(getSession, { headers: async () => { throw new Error("no request"); } });
    expect(await s()).toBeNull();
    expect(getSession).not.toHaveBeenCalled();
  });
});
