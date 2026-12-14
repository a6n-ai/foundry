import { describe, expect, it } from "vitest";
import { getTableConfig as sqliteConfig } from "drizzle-orm/sqlite-core";
import { getTableConfig as pgConfig } from "drizzle-orm/pg-core";
import { buildTables, c, defineTable } from "@foundry/database/factory";
import * as cols from "./columns";
import { fileResourceType, fileSystem, fileSystemNodeType, filesAccessPath, filesSecuredAccessKey } from "./schema/files";

const BASE = ["id", "public_id", "app_id", "created_at", "created_by", "updated_at", "updated_by"];
const domain = (list: { name: string }[]) => list.map((x) => x.name).filter((n) => !BASE.includes(n)).sort();

const pairs = [
  ["files_file_system", "fsy", cols.fileSystemColumns, fileSystem],
  ["files_access_path", "fap", cols.filesAccessPathColumns, filesAccessPath],
  ["files_secured_access_key", "fsk", cols.filesSecuredAccessKeyColumns, filesSecuredAccessKey],
] as const;

describe("storage columns", () => {
  it.each(pairs)("%s has the same domain columns as the Postgres table", (name, prefix, make, pgTable) => {
    const def = defineTable(name, { ...c.updatable(prefix), ...make() });
    expect(domain(sqliteConfig(buildTables({ def }, "sqlite").def).columns)).toEqual(domain(pgConfig(pgTable as never).columns));
  });
  it("keeps the enum values the Postgres enums have", () => {
    expect([...cols.FILE_RESOURCE_TYPES]).toEqual([...fileResourceType.enumValues]);
    expect([...cols.FILE_SYSTEM_NODE_TYPES]).toEqual([...fileSystemNodeType.enumValues]);
  });
});
