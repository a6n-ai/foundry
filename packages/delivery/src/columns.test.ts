import { describe, expect, it } from "vitest";
import { getTableConfig as sqliteConfig } from "drizzle-orm/sqlite-core";
import { getTableConfig as pgConfig } from "drizzle-orm/pg-core";
import { buildTables, c, defineTable } from "@foundry/database/factory";
import * as cols from "./columns";
import { makeDeliveryTables } from "./schema";

const BASE = ["id", "public_id", "app_id", "created_at", "created_by", "updated_at", "updated_by"];
const domain = (list: { name: string }[]) => list.map((x) => x.name).filter((n) => !BASE.includes(n)).sort();
const pg = makeDeliveryTables({ organization: { id: {} } as never });

const pairs = [
  ["delivery_zones", "zon", cols.deliveryZoneColumns, pg.deliveryZones],
  ["delivery_types", "dty", cols.deliveryTypeColumns, pg.deliveryTypes],
  ["delivery_zone_types", "dzt", cols.deliveryZoneTypeColumns, pg.deliveryZoneTypes],
  ["delivery_charge_configs", "dcc", cols.deliveryChargeConfigColumns, pg.deliveryChargeConfigs],
  ["delivery_strategy_groups", "dsg", cols.deliveryStrategyGroupColumns, pg.deliveryStrategyGroups],
  ["delivery_strategy_connections", "dcn", cols.deliveryStrategyConnectionColumns, pg.deliveryStrategyConnections],
  ["delivery_strategies", "dsp", cols.deliveryStrategyColumns, pg.deliveryStrategies],
  ["address_tags", "atg", cols.addressTagColumns, pg.addressTags],
] as const;

describe("delivery columns", () => {
  it.each(pairs)("%s has the same domain columns as the Postgres table", (name, prefix, make, pgTable) => {
    const def = defineTable(name, { ...c.updatable(prefix), ...make() });
    const ours = sqliteConfig(buildTables({ def }, "sqlite").def).columns;
    expect(domain(ours)).toEqual(domain(pgConfig(pgTable as never).columns));
  });
  it("keeps the charge types the Postgres enum has", () => {
    expect([...cols.DELIVERY_CHARGE_TYPES]).toEqual([...pg.deliveryChargeType.enumValues]);
  });
});
