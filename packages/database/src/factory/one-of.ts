import { sql, type SQL } from "drizzle-orm";

/** `col IN ('a', 'b')` with the values written into the SQL, because a CHECK constraint cannot hold bound parameters. */
export function oneOf(col: unknown, values: readonly string[]): SQL {
  const list = values.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ");
  return sql`${col} IN (${sql.raw(list)})`;
}
