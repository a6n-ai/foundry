import { describe, expect, it } from "vitest";
import { getTableConfig as sqliteConfig } from "drizzle-orm/sqlite-core";
import { getTableConfig as pgConfig } from "drizzle-orm/pg-core";
import { buildTables, defineTable } from "@foundry/database/factory";
import { reviewNudgeColumns } from "./columns";
import { reviewNudges } from "./db";

describe("reviewNudgeColumns", () => {
  it("has the same columns as the Postgres table", () => {
    const def = defineTable("review_nudges", { ...reviewNudgeColumns() });
    const names = (list: { name: string }[]) => list.map((x) => x.name).sort();
    expect(names(sqliteConfig(buildTables({ def }, "sqlite").def).columns)).toEqual(names(pgConfig(reviewNudges).columns));
  });
});
