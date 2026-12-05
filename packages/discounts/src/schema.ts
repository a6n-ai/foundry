import { updatableColumns } from "@foundry/database";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  type AnyPgTable,
  type PgColumnBuilderBase,
} from "drizzle-orm/pg-core";

/**
 * Central catalog-discount table, identical in every adopting app. Applicable
 * rows ADD UP (except eating-day tiers, see the app's resolver; the app caps the sum). Built per app because `organization_id`
 * FKs to that app's own organization table, and `kinds` lets an app extend the
 * enum (same Postgres type name, different value set — like makeWalletTables).
 * `target_id` is a soft ref (no FK); null = every row of that kind.
 * `foodCategoryDefault` adds a NOT NULL `food_category` column (soft ref to the
 * app's category key) for apps that scope discounts per category.
 */
type DiscountDeps<K> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  organization: AnyPgTable & { id: any };
  kinds?: K;
};

function buildDiscountTables<K extends [string, ...string[]], E extends Record<string, PgColumnBuilderBase>>(
  deps: DiscountDeps<K>,
  extra: E,
) {
  const { organization } = deps;
  const kinds = (deps.kinds ?? ["delivery", "duration"]) as K;
  const discountKind = pgEnum("discount_kind", kinds);

  const discounts = pgTable(
    "discounts",
    {
      ...updatableColumns("dsc"),
      key: text("key").notNull().unique(),
      name: text("name").notNull(),
      kind: discountKind("kind").notNull(),
      targetId: bigint("target_id", { mode: "bigint" }),
      percent: numeric("percent", { precision: 5, scale: 2 }).notNull(),
      active: boolean("active").notNull().default(true),
      startsAt: bigint("starts_at", { mode: "number" }),
      endsAt: bigint("ends_at", { mode: "number" }),
      minWeeks: integer("min_weeks"),
      // Delivery tiers: applies when the customer eats at least this many days a week; the highest tier per target wins.
      minEatingDays: integer("min_eating_days"),
      // Count tiers: applies when the plan is at least this many tiffins; the highest tier reached wins.
      minTiffins: integer("min_tiffins"),
      // Flat money off, for kinds an app prices per unit (e.g. a meal size's list price).
      // The additive engine reads only `percent`, so a flat row there keeps percent 0.
      amount: numeric("amount", { precision: 10, scale: 2 }),
      organizationId: text("organization_id").references(() => organization.id),
      ...extra,
    },
    (t) => [check("discounts_percent_range", sql`${t.percent} >= 0 AND ${t.percent} <= 100`)],
  );

  return { discountKind, discounts };
}

const foodCategoryColumn = (value: string) => ({ foodCategory: text("food_category").notNull().default(value) });

export function makeDiscountTables<K extends [string, ...string[]] = ["delivery", "duration"]>(
  deps: DiscountDeps<K> & { foodCategoryDefault: string },
): ReturnType<typeof buildDiscountTables<K, ReturnType<typeof foodCategoryColumn>>>;
export function makeDiscountTables<K extends [string, ...string[]] = ["delivery", "duration"]>(
  deps: DiscountDeps<K> & { foodCategoryDefault?: undefined },
): ReturnType<typeof buildDiscountTables<K, Record<never, never>>>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function makeDiscountTables(deps: DiscountDeps<[string, ...string[]]> & { foodCategoryDefault?: string }): any {
  return buildDiscountTables(deps, deps.foodCategoryDefault === undefined ? {} : foodCategoryColumn(deps.foodCategoryDefault));
}

// The form without food_category. Named through the builder: ReturnType of an overloaded function is not reliable here.
type Tables = ReturnType<typeof buildDiscountTables<[string, ...string[]], Record<never, never>>>;
export type DiscountRow = Tables["discounts"]["$inferSelect"];
export type NewDiscountRow = Tables["discounts"]["$inferInsert"];
