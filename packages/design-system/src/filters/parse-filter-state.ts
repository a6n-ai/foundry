import {
  and, or, eq, inList, like, between, gte, lte,
  type Condition,
} from "@foundry/commons/model/condition";
import type { PageRequest } from "@foundry/commons/util/pagination";
export type { FacetDef, Option } from "./facet";
import type { FacetDef } from "./facet";
import { dateParamRange } from "./date-param";

export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const DEFAULT_SIZE = 25;

export type FilterState = { condition: Condition | undefined; page: PageRequest; q: string };

const num = (v: string | undefined): number | undefined => {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** `?page=&size=` read one way for every list: a bad page is 0, a size the list does not offer is the default. */
function pageRequest(page: string | undefined, size: string | undefined, sizes: readonly number[], dflt: number): PageState {
  const p = Math.trunc(num(page) ?? 0);
  const n = Number(size);
  // Past safe integers the offset prints as 1e+21, which the database rejects.
  return { page: Number.isSafeInteger(p) && p > 0 ? p : 0, size: sizes.includes(n) ? n : dflt };
}

export function parseFilterState(
  spec: FacetDef[],
  sp: Record<string, string | undefined>,
  opts?: { sizes?: readonly number[]; defaultSize?: number; /** Zone ISO `from`/`to` days are read in. */ timeZone?: string },
): FilterState {
  const sizes = opts?.sizes ?? PAGE_SIZES;
  const defaultSize = opts?.defaultSize ?? DEFAULT_SIZE;
  const parts: Condition[] = [];
  let q = "";

  for (const f of spec) {
    if (f.kind === "search") {
      q = sp.q?.trim().replace(/\s+/g, " ") ?? "";
      // Every word must hit some field, in any order, so "kumar ram" and
      // "ram  kumar" both find "Ram Kumar" (like compiles to ilike: case-blind).
      for (const word of q.split(" ").filter(Boolean)) {
        parts.push(or(...f.fields.map((field) => like(field, `%${word}%`))));
      }
      continue;
    }
    if (f.kind === "dateRange") {
      const { from: a, to: b } = dateParamRange(sp.from, sp.to, opts?.timeZone);
      if (a != null && b != null) parts.push(between(f.field, Math.min(a, b), Math.max(a, b)));
      else if (a != null) parts.push(gte(f.field, a));
      else if (b != null) parts.push(lte(f.field, b));
      continue;
    }
    const raw = sp[f.field];
    if (!raw) continue;
    if (f.kind === "pills" || f.kind === "select") {
      parts.push(eq(f.field, raw));
    } else if (f.kind === "multi") {
      const vals = raw.split(",").map((s) => s.trim()).filter(Boolean);
      if (vals.length) parts.push(inList(f.field, vals));
    }
  }

  return {
    condition: parts.length ? and(...parts) : undefined,
    page: pageRequest(sp.page, sp.size, sizes, defaultSize),
    q,
  };
}

export type PageState = { page: number; size: number };

export function parsePagination(sp: { get(key: string): string | null }): PageState {
  return pageRequest(sp.get("page") ?? undefined, sp.get("size") ?? undefined, PAGE_SIZES, DEFAULT_SIZE);
}

export const pageOffset = (page: number, size: number) => page * size;
