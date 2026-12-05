import { describe, expect, it } from "vitest";
import { getTableConfig, pgTable, text } from "drizzle-orm/pg-core";
import { makeDiscountTables } from "../schema";

const organization = pgTable("organization", { id: text("id").primaryKey() });
const { discountKind, discounts } = makeDiscountTables({ organization });
const cfg = getTableConfig(discounts);
const col = (n: string) => cfg.columns.find((c) => c.name === n)!;

describe("makeDiscountTables", () => {
  it("names table and enum, defaults kinds", () => {
    expect(cfg.name).toBe("discounts");
    expect(discountKind.enumName).toBe("discount_kind");
    expect(discountKind.enumValues).toEqual(["delivery", "duration"]);
  });

  it("has the expected columns and nullability", () => {
    for (const n of ["key", "name", "kind", "percent", "active"]) expect(col(n).notNull).toBe(true);
    for (const n of ["target_id", "starts_at", "ends_at", "min_weeks", "amount", "organization_id"])
      expect(col(n).notNull).toBe(false);
    expect(col("key").isUnique).toBe(true);
    expect(col("active").default).toBe(true);
  });

  it("adds food_category with the app's default only when asked", () => {
    const { discounts } = makeDiscountTables({ organization, foodCategoryDefault: "tiffin" });
    expect(discounts.foodCategory.name).toBe("food_category");
    expect(discounts.foodCategory.notNull).toBe(true);
    expect(discounts.foodCategory.default).toBe("tiffin");
    expect(cfg.columns.some((c) => c.name === "food_category")).toBe(false);
  });

  it("has a nullable min_eating_days column", () => {
    const { discounts } = makeDiscountTables({ organization });
    expect(discounts.minEatingDays.name).toBe("min_eating_days");
    expect(discounts.minEatingDays.notNull).toBe(false);
  });

  it("has a nullable min_tiffins column", () => {
    const { discounts } = makeDiscountTables({ organization });
    expect(discounts.minTiffins.name).toBe("min_tiffins");
    expect(discounts.minTiffins.notNull).toBe(false);
  });

  it("keeps the percent range check and org FK", () => {
    expect(cfg.checks.map((c) => c.name)).toEqual(["discounts_percent_range"]);
    expect(cfg.foreignKeys).toHaveLength(1);
  });

  it("lets an app override kinds", () => {
    const t = makeDiscountTables({ organization, kinds: ["delivery", "duration", "loyalty"] });
    expect(t.discountKind.enumValues).toContain("loyalty");
  });
});
