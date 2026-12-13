import { type AnyCol, buildTables, c, defineTable } from "@foundry/database/factory";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import { describe, expect, it } from "vitest";
import { assertInAppPath, makeCode, normalizeCode } from "../code";
import { shortLinkColumns } from "../columns";

const names = (own: Record<string, AnyCol>) =>
  getTableConfig(buildTables({ short_links: defineTable("short_links", own) }, "sqlite").short_links).columns.map((x) => x.name);

describe("shortLinkColumns", () => {
  it("adds only code and target to the app's own table", () => {
    const base = names(c.base("lnk"));
    expect(names({ ...c.base("lnk"), ...shortLinkColumns() }).filter((n) => !base.includes(n))).toEqual(["code", "target"]);
  });
});

describe("code rules", () => {
  it("work without the Postgres table", () => {
    expect(normalizeCode(makeCode())).toHaveLength(8);
    expect(assertInAppPath("/plan?a=1")).toBe("/plan?a=1");
  });
});
