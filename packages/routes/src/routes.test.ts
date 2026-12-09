import { AuthError } from "@foundry/commons";
import { describe, expect, it, vi } from "vitest";
import {
  createCollectionRoute,
  createQueryRoute,
  createResourceRoute,
  createValidatedIdRoute,
  handler,
  type Validator,
} from "./routes";

const nameSchema: Validator<{ name: string }> = {
  safeParse: (input) =>
    input && typeof input === "object" && typeof (input as { name?: unknown }).name === "string"
      ? { success: true, data: input as { name: string } }
      : { success: false, error: { issues: [{ message: "name is required" }] } },
};

describe("handler", () => {
  it("passes a returned Response through untouched", async () => {
    const GET = handler(async () => new Response("ok", { status: 200 }));
    expect((await GET()).status).toBe(200);
  });

  it("maps a thrown AppError to problem+json", async () => {
    const GET = handler(async () => {
      throw new AuthError();
    });
    const res = await GET();
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect((await res.json()).detail).toBe("Unauthorized");
  });
});

const ctx = { params: Promise.resolve({ id: "lst_1" }) };
const req = (body: unknown) => new Request("http://x", { method: "POST", body: JSON.stringify(body) });

describe("createValidatedIdRoute", () => {
  it("rejects an invalid body before calling fn", async () => {
    const fn = vi.fn();
    const POST = createValidatedIdRoute(nameSchema, fn);
    const res = await POST(req({}), ctx);
    expect(res.status).toBe(400);
    expect(fn).not.toHaveBeenCalled();
  });

  it("maps a returned {error,status} to problem+json", async () => {
    const POST = createValidatedIdRoute(nameSchema, async () => ({ error: "not found", status: 404 }));
    const res = await POST(req({ name: "a" }), ctx);
    expect(res.status).toBe(404);
    expect((await res.json()).detail).toBe("not found");
  });

  it("passes the resolved id and parsed body to fn, returns its result as json", async () => {
    const fn = vi.fn(async (id: string, body: { name: string }) => ({ id, echoed: body.name }));
    const POST = createValidatedIdRoute(nameSchema, fn);
    const res = await POST(req({ name: "Ada" }), ctx);
    expect(fn).toHaveBeenCalledWith("lst_1", { name: "Ada" });
    expect(await res.json()).toEqual({ id: "lst_1", echoed: "Ada" });
  });
});

describe("factory routes", () => {
  const raw = (body: string) => new Request("http://x", { method: "POST", body });
  const service = { list: vi.fn(async () => []), create: vi.fn(), update: vi.fn() } as never;

  it.each([
    ["collection POST", () => createCollectionRoute(service).POST(raw("{"))],
    ["query POST", () => createQueryRoute(service).POST(raw("{"))],
    ["query POST with a null body", () => createQueryRoute(service).POST(raw("null"))],
    ["query POST with an array body", () => createQueryRoute(service).POST(raw("[]"))],
    ["resource PUT", () => createResourceRoute(service).PUT(raw("{"), ctx)],
    ["resource PATCH", () => createResourceRoute(service).PATCH(raw("{"), ctx)],
  ])("%s answers 400 to a body that is not a JSON object", async (_name, send) => {
    expect((await send()).status).toBe(400);
  });

  it("bounds page and size from a query body", async () => {
    const list = vi.fn(async () => []);
    await createQueryRoute({ list } as never).POST(req({ page: -3, size: 1e9 }));
    expect(list).toHaveBeenCalledWith(undefined, { page: 0, size: 1000, sort: undefined });
  });
});
