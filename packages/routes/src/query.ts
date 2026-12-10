import type { Condition, PageRequest } from "@foundry/commons";

export interface Query {
  page?: number;
  size?: number;
  sort?: { field: string; dir: "asc" | "desc" };
  condition?: Condition;
}

const MAX_PAGE_SIZE = 1000;

/** Page and size come from the client: whole numbers, no negative offset, no unbounded read. */
export function boundPage(page: unknown, size: unknown): { page: number; size: number } {
  const whole = (v: unknown, fallback: number, min: number, max: number) => {
    const n = Number(v ?? fallback);
    return Number.isFinite(n) ? Math.min(Math.max(Math.trunc(n), min), max) : fallback;
  };
  return { page: whole(page, 0, 0, Number.MAX_SAFE_INTEGER), size: whole(size, 10, 1, MAX_PAGE_SIZE) };
}

export function parseListParams(url: URL): PageRequest {
  const sortField = url.searchParams.get("sort");
  const dir = url.searchParams.get("dir") === "desc" ? "desc" : "asc";
  const req: PageRequest = boundPage(url.searchParams.get("page"), url.searchParams.get("size"));
  if (sortField) req.sort = { field: sortField, dir };
  return req;
}
