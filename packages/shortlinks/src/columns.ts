import { c } from "@foundry/database/factory";

/**
 * The columns of a short links table for any database. Spread into the app's own `defineTable`, which adds the id,
 * audit and organization columns and the unique rule on `code`. TiffinGrab keeps the Postgres table in `./schema`.
 */
export const shortLinkColumns = () => ({
  code: c.string("code", 16).notNull(),
  // Always an in-app path ("/…"), never a URL: see assertInAppPath.
  target: c.text("target").notNull(),
});
