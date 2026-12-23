import { beforeEach, describe, expect, it } from "vitest";
import type { CaravanBinding } from "@caravan/sdk";
import { generateKeyB64 } from "@foundry/commons/secret-box";
import { createCaravanConnection } from "./connection";
import { caravanPlugin } from "./plugin.server";

let cfg: Record<string, unknown>;
let master: string | null;
let answer: () => unknown;
let seenKeys: string[];

const store = { get: async () => cfg, set: async (next: Record<string, unknown>) => void (cfg = next) };
const binding = {
  getSchema: async (apiKey: string) => {
    seenKeys.push(apiKey);
    return answer();
  },
} as unknown as CaravanBinding;
const connection = () => createCaravanConnection({ store, masterKey: () => master, transport: () => ({ binding }) });
const plugin = () => caravanPlugin({ store, masterKey: () => master });

const accepted = () => ({ ok: true, data: { version: 1, schema: {} } });
const refused = (status: number, error: string) => () => ({ ok: false, status, error });

beforeEach(() => {
  cfg = {};
  master = generateKeyB64();
  answer = accepted;
  seenKeys = [];
});

async function connected() {
  await plugin().install();
  await connection().connect("cvn_good");
}

describe("caravan connection", () => {
  it("trims, verifies with getSchema and stores only a sealed envelope", async () => {
    await plugin().install();
    await connection().connect("  cvn_secret\n");
    expect(seenKeys).toEqual(["cvn_secret"]);
    expect(JSON.stringify(cfg)).not.toContain("cvn_secret");
    expect(await connection().status()).toEqual({ installed: true, hasKey: true, keyReadable: true, hasEncryptionKey: true, connected: true });
    expect(await plugin().status()).toEqual({ installed: true, statusLabel: "Connected" });
  });

  it.each([
    ["rejected key", refused(401, "A valid API key is required"), "Caravan did not accept this API key"],
    ["rate limit", refused(429, "Too many requests"), "Too many requests"],
    ["server error", refused(500, "internal error"), "internal error"],
    ["unreachable", () => { throw new Error("boom"); }, "Could not reach Caravan. Try again."],
  ])("keeps the working key on a %s", async (_name, next, message) => {
    await connected();
    const before = JSON.stringify(cfg);
    answer = next;
    await expect(connection().connect("cvn_other")).rejects.toThrow(message);
    expect(JSON.stringify(cfg)).toBe(before);
  });

  it("refuses an empty key without calling Caravan", async () => {
    await expect(connection().connect("   ")).rejects.toThrow("Paste the API key");
    expect(seenKeys).toEqual([]);
  });

  it.each([
    ["missing", null],
    ["wrong length", "c2hvcnQ="],
  ])("refuses to save with a %s master key", async (_name, value) => {
    master = value;
    await expect(connection().connect("cvn_good")).rejects.toThrow("INTEGRATIONS_ENCRYPTION_KEY");
    expect(cfg).toEqual({});
    expect((await connection().status()).hasEncryptionKey).toBe(false);
  });

  it("is not connected once the master key changes", async () => {
    await connected();
    master = generateKeyB64();
    expect(await connection().status()).toMatchObject({ hasKey: true, keyReadable: false, connected: false });
    expect(await connection().client()).toBeNull();
    expect(await plugin().status()).toEqual({ installed: true, statusLabel: "Key not readable" });
  });

  it.each([
    ["disconnect", () => connection().disconnect()],
    ["uninstall", () => plugin().uninstall()],
  ])("wipes the key on %s", async (_name, act) => {
    await connected();
    await act();
    expect((cfg.caravan as { apiKey: unknown }).apiKey).toBeNull();
    expect(await connection().client()).toBeNull();
  });

  it("gives a client that sends the stored key, only while installed", async () => {
    await connection().connect("cvn_good");
    expect(await connection().client()).toBeNull();
    await plugin().install();
    seenKeys = [];
    await (await connection().client())!.getSchema();
    expect(seenKeys).toEqual(["cvn_good"]);
  });

  it("labels an installed plugin with no key", async () => {
    await plugin().install();
    expect(await plugin().status()).toEqual({ installed: true, statusLabel: "Key missing" });
  });
});
