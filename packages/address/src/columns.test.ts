import { describe, expect, it } from "vitest";
import { getTableConfig as sqliteConfig } from "drizzle-orm/sqlite-core";
import { getTableConfig as pgConfig } from "drizzle-orm/pg-core";
import { buildTables, c, defineTable } from "@foundry/database/factory";
import { addressColumns } from "./columns";
import { makeAddressTables } from "./schema";

const table = defineTable("customer_addresses", { ...c.updatable("adr"), ...addressColumns() });
const BASE = ["id", "public_id", "app_id", "created_at", "created_by", "updated_at", "updated_by"];
const domain = (cols: { name: string }[]) => cols.map((x) => x.name).filter((n) => !BASE.includes(n)).sort();

describe("addressColumns", () => {
  it("has the same domain columns as the Postgres table", () => {
    const pg = makeAddressTables({ users: { id: {} } as never, organization: { id: {} } as never }).customerAddresses;
    expect(domain(sqliteConfig(buildTables({ table }, "sqlite").table).columns)).toEqual(domain(pgConfig(pg).columns));
  });
  it("keeps lat and lng exact on D1 as whole micro-degrees", () => {
    const cols = sqliteConfig(buildTables({ table }, "sqlite").table).columns;
    expect(cols.find((x) => x.name === "lat")?.getSQLType()).toBe("integer");
  });
});
