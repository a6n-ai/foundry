import { describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { getTableConfig as sqliteCfg } from "drizzle-orm/sqlite-core";
import { getTableConfig as pgCfg } from "drizzle-orm/pg-core";
import { buildTables, c, defineTable } from "../index";
import { decimalToInt, intToDecimal } from "../decimal";

const price = defineTable("price", {
  id: c.id("prc"),
  amount: c.decimal("amount", 2).notNull(),
  grams: c.decimal("grams", 1),
  rate: c.decimal("rate", 4).notNull().default("0.0000"),
});

describe("decimal conversion", () => {
  it("turns a decimal string into whole units without float error", () => {
    expect(decimalToInt("12.50", 2)).toBe(1250);
    expect(decimalToInt("0.1", 2)).toBe(10);
    expect(decimalToInt("19.99", 2)).toBe(1999);
    expect(decimalToInt("-3.5", 2)).toBe(-350);
    expect(decimalToInt("7", 2)).toBe(700);
    expect(decimalToInt("1.005", 2)).toBe(101);
  });
  it("turns whole units back into a fixed-scale string", () => {
    expect(intToDecimal(1250, 2)).toBe("12.50");
    expect(intToDecimal(5, 2)).toBe("0.05");
    expect(intToDecimal(-350, 2)).toBe("-3.50");
    expect(intToDecimal(70, 1)).toBe("7.0");
    expect(intToDecimal(12345, 4)).toBe("1.2345");
  });
  it("rejects what is not a number", () => {
    expect(() => decimalToInt("abc", 2)).toThrow();
    expect(() => decimalToInt("", 2)).toThrow();
  });
});

describe("c.decimal columns", () => {
  it("sqlite stores whole units, the app sees decimal strings", async () => {
    const t = buildTables({ price }, "sqlite").price;
    const db = drizzle({ connection: { url: ":memory:" } });
    await db.run(sql`create table price (id text primary key, amount integer not null, grams integer, rate integer not null default 0)`);
    await db.insert(t).values({ amount: "12.50", grams: "7.5", rate: "0.0125" });
    const [row] = await db.select().from(t);
    expect(row.amount).toBe("12.50");
    expect(row.grams).toBe("7.5");
    expect(row.rate).toBe("0.0125");
    const raw = await db.all<{ amount: number; grams: number; rate: number }>(sql`select amount, grams, rate from price`);
    expect(raw[0]).toEqual({ amount: 1250, grams: 75, rate: 125 });
  });
  it("sqlite keeps null as null", async () => {
    const t = buildTables({ price }, "sqlite").price;
    const db = drizzle({ connection: { url: ":memory:" } });
    await db.run(sql`create table price (id text primary key, amount integer not null, grams integer, rate integer not null default 0)`);
    await db.insert(t).values({ amount: "1.00" });
    expect((await db.select().from(t))[0].grams).toBeNull();
  });
  it("pg keeps numeric with the scale", () => {
    const cols = pgCfg(buildTables({ price }, "pg").price).columns;
    expect(cols.map((x) => [x.name, x.getSQLType()])).toEqual([
      ["id", "text"], ["amount", "numeric(12, 2)"], ["grams", "numeric(12, 1)"], ["rate", "numeric(12, 4)"],
    ]);
  });
  it("sqlite column type is integer", () => {
    expect(sqliteCfg(buildTables({ price }, "sqlite").price).columns.map((x) => x.getSQLType())).toEqual(["text", "integer", "integer", "integer"]);
  });
});

describe("c.alias", () => {
  it("mirrors another column and is never written", async () => {
    const t = buildTables({ thing: defineTable("thing", { id: c.id("thg"), publicId: c.alias("public_id", "id") }) }, "sqlite").thing;
    const db = drizzle({ connection: { url: ":memory:" } });
    await db.run(sql`create table thing (id text primary key, public_id text generated always as ("id") virtual)`);
    await db.insert(t).values({ id: "thg_a" });
    expect((await db.select().from(t))[0]).toEqual({ id: "thg_a", publicId: "thg_a" });
  });
});

describe("c.real", () => {
  it("round-trips a measured number exactly and maps to the native float type", async () => {
    const place = defineTable("place", { id: c.id("plc"), lat: c.real("lat").notNull(), lng: c.real("lng") });
    const t = buildTables({ place }, "sqlite").place;
    const db = drizzle({ connection: { url: ":memory:" } });
    await db.run(sql`create table place (id text primary key, lat real not null, lng real)`);
    await db.insert(t).values({ lat: 51.044733 });
    const [row] = await db.select().from(t);
    expect(row.lat).toBe(51.044733);
    expect(row.lng).toBeNull();
    expect(pgCfg(buildTables({ place }, "pg").place).columns.map((x) => x.getSQLType())).toEqual(["text", "double precision", "double precision"]);
    expect(sqliteCfg(t).columns.map((x) => x.getSQLType())).toEqual(["text", "real", "real"]);
  });
});
