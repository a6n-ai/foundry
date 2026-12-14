import { c } from "@foundry/database/factory";

/**
 * The columns of a saved customer address for any database, identical to `makeAddressTables` in `./schema`.
 * Spread into the app's own `defineTable("customer_addresses", ...)`, which adds the id and audit columns, the
 * `user_id` foreign key (cascade), and these indexes: one default per user among live rows
 * (`unique on user_id where is_default and archived_at is null`), plus plain ones on `user_id` and `organization_id`.
 * `lat` and `lng` are decimals with 6 places; an app can add its own columns after the spread.
 */
export const addressColumns = () => ({
  userId: c.ref("user_id").notNull(),
  /** "Home", "Work", or the street line. Unique per user among live rows (enforced in the service). */
  label: c.text("label").notNull(),
  fullName: c.text("full_name"),
  addressLine: c.text("address_line").notNull(),
  addressUnit: c.text("address_unit"),
  city: c.text("city").notNull(),
  province: c.text("province"),
  postalCode: c.text("postal_code").notNull(),
  deliveryInstructions: c.text("delivery_instructions"),
  lat: c.decimal("lat", 6),
  lng: c.decimal("lng", 6),
  isDefault: c.bool("is_default").notNull().default(false),
  /** Soft delete: hidden from lists, kept so snapshots and orders can still reference it. */
  archivedAt: c.time("archived_at"),
  organizationId: c.ref("organization_id"),
});
