export interface Env {
  LOGS: R2Bucket;
}

/** One archived line: what a later query needs. Request headers and the query string are dropped, they can carry tokens. */
export function toRow(e: TraceItem) {
  const req = e.event && "request" in e.event ? e.event.request : undefined;
  return {
    ts: e.eventTimestamp,
    script: e.scriptName,
    outcome: e.outcome,
    method: req?.method,
    url: req ? req.url.split("?")[0] : undefined,
    cpuMs: e.cpuTime,
    wallMs: e.wallTime,
    logs: e.logs.map((l) => ({ ts: l.timestamp, level: l.level, message: l.message })),
    exceptions: e.exceptions.map((x) => ({ ts: x.timestamp, name: x.name, message: x.message })),
    truncated: e.truncated,
  };
}

/** Hour folders keep a DuckDB glob (`workers/2026/12/21/*`) cheap. */
export function toKey(now: Date, id: string): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `workers/${now.getUTCFullYear()}/${p(now.getUTCMonth() + 1)}/${p(now.getUTCDate())}/${p(now.getUTCHours())}/${now.getTime()}-${id}.ndjson.gz`;
}

export default {
  async tail(events: TraceItem[], env: Env): Promise<void> {
    if (events.length === 0) return;
    const ndjson = events.map((e) => JSON.stringify(toRow(e))).join("\n") + "\n";
    // R2 put needs a known length, so the gzip stream is read into bytes first.
    const gz = await new Response(new Blob([ndjson]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
    await env.LOGS.put(toKey(new Date(), crypto.randomUUID()), gz, { httpMetadata: { contentType: "application/x-ndjson", contentEncoding: "gzip" } });
  },
} satisfies ExportedHandler<Env>;
