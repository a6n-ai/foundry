import { type AnyCol, buildTables, c, defineTable } from "@foundry/database/factory";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import { describe, expect, it } from "vitest";
import { discountColumns } from "../columns";

const names = (own: Record<string, AnyCol> = {}) =>
  getTableConfig(buildTables({ discounts: defineTable("discounts", { ...c.updatable("dsc"), ...discountColumns(), ...own }) }, "sqlite").discounts).columns.map((x) => x.name);

describe("discountColumns", () => {
  it("uses TiffinGrab's names by default", () => {
    expect(names()).toEqual(expect.arrayContaining(["name", "kind", "target_id", "percent", "active", "min_tiffins", "amount", "starts_on", "ends_on"]));
  });
  it("lets an app keep a column name it already ships", () => {
    const own = names({ percent: c.int("pct").notNull() });
    expect(own).toContain("pct");
    expect(own).not.toContain("percent");
  });
});
