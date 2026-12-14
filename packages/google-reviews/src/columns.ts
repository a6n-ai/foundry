import { c } from "@foundry/database/factory";

/**
 * The columns of `review_nudges` for any database, matching `reviewNudges` in `./db`. The email is the primary key (no
 * generated id), so an app declares it with `defineTable` and spreads these in; the app adds an index on `sent_at`.
 * The store in `./db` is typed for Postgres; a D1 app writes the same two upserts with `onConflictDoUpdate`.
 */
export const reviewNudgeColumns = () => ({
  email: c.string("email", 255).notNull(),
  sentAt: c.timestamp("sent_at"),
  doneAt: c.timestamp("done_at"),
  createdAt: c.timestamp("created_at").notNull().$defaultFn(() => new Date()),
});
