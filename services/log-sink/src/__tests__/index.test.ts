import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import worker, { toKey, toRow } from "../index";

const item = (over: Record<string, unknown> = {}) =>
  ({
    scriptName: "tiffin-grab",
    outcome: "ok",
    eventTimestamp: 1700000000000,
    cpuTime: 3,
    wallTime: 9,
    truncated: false,
    event: { request: { method: "GET", url: "https://app.tiffingrab.ca/orders?token=secret", headers: { authorization: "x" } } },
    logs: [{ timestamp: 1700000000001, level: "log", message: ["hi"] }],
    exceptions: [],
    ...over,
  }) as unknown as TraceItem;

describe("log-sink", () => {
  it("toRow drops the query string and headers", () => {
    const row = toRow(item());
    expect(row.url).toBe("https://app.tiffingrab.ca/orders");
    expect(JSON.stringify(row)).not.toContain("secret");
    expect(JSON.stringify(row)).not.toContain("authorization");
  });

  it("toKey folders by UTC hour", () => {
    expect(toKey(new Date("2026-12-21T09:05:00Z"), "abc")).toMatch(/^workers\/2026\/12\/21\/09\/\d+-abc\.ndjson\.gz$/);
  });

  it("tail writes one gzipped NDJSON line per event, and nothing for an empty batch", async () => {
    const puts: { key: string; body: ReadableStream }[] = [];
    const env = { LOGS: { put: async (key: string, body: ReadableStream) => void puts.push({ key, body }) } } as unknown as { LOGS: R2Bucket };
    await worker.tail([], env);
    expect(puts).toHaveLength(0);
    await worker.tail([item(), item({ outcome: "exception" })], env);
    const buf = Buffer.from(await new Response(puts[0]!.body).arrayBuffer());
    const lines = gunzipSync(buf).toString().trim().split("\n").map((l) => JSON.parse(l));
    expect(lines.map((l) => l.outcome)).toEqual(["ok", "exception"]);
  });
});
