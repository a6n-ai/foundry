import { describe, expect, it } from "vitest";
import { getTableConfig as sqliteConfig } from "drizzle-orm/sqlite-core";
import { getTableConfig as pgConfig, pgEnum } from "drizzle-orm/pg-core";
import { buildTables, c, defineTable } from "@foundry/database/factory";
import { coinRateColumns, eventPayoutColumns, walletLedgerColumns } from "./columns";
import { makeWalletTables } from "./schema";

const BASE = ["id", "public_id", "app_id", "created_at", "created_by", "updated_at", "updated_by"];
const domain = (list: { name: string }[]) => list.map((x) => x.name).filter((n) => !BASE.includes(n)).sort();
const pg = makeWalletTables({
  users: { id: {} } as never,
  orders: { id: {} } as never,
  appEvent: pgEnum("app_event", ["order_created"]),
  ledgerDirection: pgEnum("ledger_direction", ["credit", "debit"]),
});

const pairs = [
  ["wallet_ledger", "wlt", walletLedgerColumns, pg.walletLedger],
  ["event_payout", "evp", eventPayoutColumns, pg.eventPayout],
  ["coin_rate", "cnr", coinRateColumns, pg.coinRate],
] as const;

describe("wallet columns", () => {
  it.each(pairs)("%s has the same domain columns as the Postgres table", (name, prefix, make, pgTable) => {
    const def = defineTable(name, { ...c.updatable(prefix), ...make() });
    expect(domain(sqliteConfig(buildTables({ def }, "sqlite").def).columns)).toEqual(domain(pgConfig(pgTable as never).columns));
  });
  it("keeps the coin value exact on D1 as whole ten-thousandths", () => {
    const def = defineTable("coin_rate", { ...c.base("cnr"), ...coinRateColumns() });
    const cols = sqliteConfig(buildTables({ def }, "sqlite").def).columns;
    expect(cols.find((x) => x.name === "value_per_coin")?.getSQLType()).toBe("integer");
  });
});
