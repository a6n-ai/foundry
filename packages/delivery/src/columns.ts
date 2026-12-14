import { c } from "@foundry/database/factory";

/**
 * The domain columns of each delivery table for any database, matching `makeDeliveryTables` in `./schema`. Spread each
 * into the app's own `defineTable`, which adds the id and audit columns (`c.updatable("zon")`, prefixes: zon, dty, dzt,
 * dcc, dsg, dcn, dsp, atg), the foreign keys and the indexes and checks named in `./schema`. Postal prefixes are JSON
 * text on D1, so the zone shape check becomes `(radius_km IS NULL) <> (json_array_length(postal_prefixes) = 0)`.
 * `charge_type` is text limited to "none" | "fixed" | "percent" by an app check.
 */
export const DELIVERY_CHARGE_TYPES = ["none", "fixed", "percent"] as const;
export type DeliveryChargeType = (typeof DELIVERY_CHARGE_TYPES)[number];

const orgId = () => c.ref("organization_id");

export const deliveryZoneColumns = () => ({
  name: c.text("name").notNull(),
  radiusKm: c.decimal("radius_km", 2),
  postalPrefixes: c.json<string[]>("postal_prefixes").notNull().default([]),
  slotWindow: c.text("slot_window"),
  lat: c.decimal("lat", 6),
  lng: c.decimal("lng", 6),
  active: c.bool("active").notNull().default(true),
  organizationId: orgId(),
});

export const deliveryTypeColumns = () => ({
  key: c.string("key", 64).notNull(),
  label: c.text("label").notNull(),
  description: c.text("description"),
  requiresAddress: c.bool("requires_address").notNull().default(true),
  requiresSchedule: c.bool("requires_schedule").notNull().default(false),
  minSubtotal: c.decimal("min_subtotal", 2).notNull().default("0.00"),
  discountPct: c.decimal("discount_pct", 2).notNull().default("0.00"),
  sortOrder: c.int("sort_order").notNull().default(0),
  active: c.bool("active").notNull().default(true),
  organizationId: orgId(),
});

export const deliveryZoneTypeColumns = () => ({
  zoneId: c.ref("zone_id").notNull(),
  typeId: c.ref("type_id").notNull(),
});

export const deliveryChargeConfigColumns = () => ({
  baseCharge: c.decimal("base_charge", 2).notNull().default("0.00"),
  storeLat: c.decimal("store_lat", 6),
  storeLng: c.decimal("store_lng", 6),
  organizationId: orgId(),
});

const ruleColumns = () => ({
  name: c.string("name", 120).notNull(),
  description: c.text("description"),
  chargeType: c.string("charge_type", 16).$type<DeliveryChargeType>().notNull().default("none"),
  chargeValue: c.decimal("charge_value", 2).notNull().default("0.00"),
  active: c.bool("active").notNull().default(true),
  sortOrder: c.int("sort_order").notNull().default(0),
  organizationId: orgId(),
});

export const deliveryStrategyGroupColumns = () => ({
  name: c.text("name").notNull(),
  description: c.text("description"),
  active: c.bool("active").notNull().default(true),
  sortOrder: c.int("sort_order").notNull().default(0),
  organizationId: orgId(),
});

export const deliveryStrategyConnectionColumns = () => ({
  name: c.text("name").notNull(),
  groupId: c.ref("group_id").notNull(),
  sortOrder: c.int("sort_order").notNull().default(0),
  organizationId: orgId(),
});

export const deliveryStrategyColumns = () => ({
  ...ruleColumns(),
  groupId: c.ref("group_id"),
  connectionId: c.ref("connection_id"),
  chargeBasis: c.string("charge_basis", 16).$type<"once" | "per_delivery">().notNull().default("once"),
});

export const addressTagColumns = () => ruleColumns();
