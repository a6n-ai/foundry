import { c } from "@foundry/database/factory";

/**
 * The rule columns of a discounts table for any database. Spread into the app's own `defineTable`, which adds the id,
 * audit and organization columns. Percent and amount are integers (the app picks the unit), because SQLite has no
 * exact decimal. TiffinGrab keeps the Postgres table in `./schema`.
 * An app that already ships other column names overrides those keys after the spread.
 */
export const discountColumns = () => ({
  name: c.string("name", 80).notNull(),
  kind: c.string("kind", 16).notNull().default("duration"),
  // Soft ref (no FK); null = every row of that kind.
  targetId: c.string("target_id", 64),
  percent: c.int("percent").notNull().default(0),
  active: c.bool("active").notNull().default(true),
  // 0 = no minimum.
  minTiffins: c.int("min_tiffins").notNull().default(0),
  amount: c.int("amount"),
  // "YYYY-MM-DD", both inclusive, in the business timezone.
  startsOn: c.string("starts_on", 10),
  endsOn: c.string("ends_on", 10),
});
