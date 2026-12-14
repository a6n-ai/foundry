import { describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { buildTables, c, check, defineTable, oneOf } from "../index";

const KINDS = ["a", "it's"] as const;
const thing = defineTable("thing", { id: c.id("thg"), kind: c.string("kind", 16).notNull() }, () => [
  check("thing_kind_check", (t) => oneOf(t.kind, KINDS)),
]);

describe("oneOf", () => {
  it("builds a check that has no bound parameters and rejects other values", async () => {
    const db = drizzle({ connection: { url: ":memory:" } });
    await db.run(sql`create table thing (id text primary key, kind text not null check (${oneOf(sql.raw("kind"), KINDS)}))`);
    await db.run(sql`insert into thing (id, kind) values ('1', 'a')`);
    await db.run(sql`insert into thing (id, kind) values ('2', 'it''s')`);
    await expect(db.run(sql`insert into thing (id, kind) values ('3', 'zzz')`)).rejects.toThrow();
  });
  it("is usable inside a defineTable check on every dialect", () => {
    for (const d of ["sqlite", "pg", "mysql"] as const) expect(() => buildTables({ thing }, d)).not.toThrow();
  });
});
