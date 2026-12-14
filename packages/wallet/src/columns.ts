import { c } from "@foundry/database/factory";

/**
 * The domain columns of the wallet tables for any database, matching `makeWalletTables` in `./schema`. Spread each into
 * the app's own `defineTable` with `c.base("wlt")` (wallet_ledger, coin_rate) or `c.updatable("evp")` (event_payout).
 * The app adds the foreign keys (`user_id`, `order_id`), the indexes named in `./schema`, a unique on `event_payout.event_type`,
 * and a check limiting `direction` to "credit" | "debit" and `event_type` to the app's events (the Postgres enums).
 */
export const walletLedgerColumns = () => ({
  userId: c.ref("user_id").notNull(),
  direction: c.string("direction", 16).notNull(),
  /** Set on earn, null on spend. */
  eventType: c.string("event_type", 64),
  sourceType: c.string("source_type", 32).notNull(),
  sourceId: c.string("source_id", 128).notNull(),
  /** Always positive; direction gives the sign. */
  coins: c.int("coins").notNull(),
  memo: c.text("memo"),
  orderId: c.ref("order_id"),
  reservedUntil: c.time("reserved_until"),
});

export const eventPayoutColumns = () => ({
  eventType: c.string("event_type", 64).notNull(),
  enabled: c.bool("enabled").notNull().default(false),
  coins: c.int("coins").notNull().default(0),
});

export const coinRateColumns = () => ({
  currency: c.string("currency", 8).notNull(),
  valuePerCoin: c.decimal("value_per_coin", 4).notNull(),
});
