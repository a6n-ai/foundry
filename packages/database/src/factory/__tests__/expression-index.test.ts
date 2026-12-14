import { describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { buildTables, c, defineTable, unique } from "../index";

const person = defineTable(
  "person",
  { id: c.id("per"), email: c.string("email", 120), orgId: c.ref("org_id") },
  (t) => [
    unique("person_email_ci").on((x) => sql`lower(${x.email})`).where((x) => sql`${x.email} is not null`),
    unique("person_org_email").on((x) => sql`coalesce(${x.orgId}, '')`, t.email),
  ],
);

describe("expression indexes", () => {
  it("enforces a case-insensitive unique index on sqlite", async () => {
    const t = buildTables({ person }, "sqlite").person;
    const db = drizzle({ connection: { url: ":memory:" } });
    await db.run(sql`create table person (id text primary key, email text, org_id text)`);
    await db.run(sql`create unique index person_email_ci on person (lower(email)) where email is not null`);
    await db.insert(t).values({ email: "A@x.com" });
    await expect(db.insert(t).values({ email: "a@X.com" })).rejects.toThrow();
  });
  it("rejects expression indexes on mysql", () => {
    const plain = defineTable("plain", { id: c.id("pln"), email: c.string("email", 120) }, () => [
      unique("plain_email_ci").on((x) => sql`lower(${x.email})`),
    ]);
    expect(() => buildTables({ plain }, "mysql")).toThrow(/expression/);
  });
  it("builds on pg", () => {
    expect(() => buildTables({ person }, "pg")).not.toThrow();
  });
});
