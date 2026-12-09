import type { Condition, FilterCondition } from "@foundry/commons";
import { ValidationError } from "@foundry/commons";
import {
  and,
  eq,
  getTableColumns,
  gt,
  gte,
  inArray,
  ilike,
  like,
  lt,
  lte,
  or,
  type SQL,
} from "drizzle-orm";
import type { AnyColumn, AnyTable, Dialect } from "./types";

/** Field names come from the request, so only own keys count: `constructor` is not a column. */
function lookup(map: Record<string, AnyColumn>, field: string): AnyColumn {
  const col = Object.hasOwn(map, field) ? map[field] : undefined;
  if (!col) throw new ValidationError(`Unknown field: ${field}`);
  return col;
}

const columnsOf = (table: AnyTable) => getTableColumns(table) as Record<string, AnyColumn>;

export function resolveColumn(table: AnyTable, field: string): AnyColumn {
  return lookup(columnsOf(table), field);
}

export type FilterResolver = (f: FilterCondition) => SQL | undefined;

export function conditionToSql(
  condition: Condition | undefined,
  resolve: FilterResolver,
): SQL | undefined {
  if (!condition) return undefined;
  if (condition.type === "complex") {
    const parts = condition.conditions
      .map((c) => conditionToSql(c, resolve))
      .filter((s): s is SQL => Boolean(s));
    if (parts.length === 0) return undefined;
    return condition.operator === "and" ? and(...parts) : or(...parts);
  }
  return resolve(condition);
}

export function columnResolver(
  map: Record<string, AnyColumn>,
  dialect: Dialect = "pg",
): FilterResolver {
  const matchLike = dialect === "pg" ? ilike : like;
  return (f) => {
    const col = lookup(map, f.field);
    switch (f.operator) {
      case "eq":
        return eq(col, f.value);
      case "in": {
        const vals = f.value as unknown[];
        return vals.length ? inArray(col, vals) : undefined;
      }
      case "like":
        return matchLike(col, f.value as string);
      case "gt":
        return gt(col, f.value);
      case "gte":
        return gte(col, f.value);
      case "lt":
        return lt(col, f.value);
      case "lte":
        return lte(col, f.value);
      case "between": {
        const [a, b] = f.value as [unknown, unknown];
        return and(gte(col, a), lte(col, b));
      }
    }
  };
}

export function toDrizzleWhere(
  table: AnyTable,
  condition?: Condition,
  dialect: Dialect = "pg",
): SQL | undefined {
  return conditionToSql(condition, columnResolver(columnsOf(table), dialect));
}
