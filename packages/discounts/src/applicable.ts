/** Which catalog rules apply to a plan. The engine then adds them up and caps the total. */
export type ApplicableRule = {
  key: string;
  kind: string;
  percent: number;
  /** Flat money off, for a kind priced per unit; such a row has percent 0. */
  amount?: number | null;
  /** null = applies to every target of this kind */
  targetKey: string | null;
  minWeeks?: number | null;
  /** delivery only: needs at least this many eating days. Tiers resolve to the highest one reached, never stacking. */
  minEatingDays?: number | null;
  /** needs at least this many units (tiffins, meals or delivery days) in the whole plan. Highest tier reached wins. */
  minTiffins?: number | null;
};

export type ApplicableContext = {
  /** the selected target's key per kind, e.g. { delivery: "frq_x", meal_size: "msz_y" } */
  targets: Record<string, string | undefined>;
  weeks: number;
  eatingDays: number;
  /** The plan's total units. Absent means unknown, and then every rule with a `minTiffins` is unmet. */
  tiffins?: number;
};

// Within each (kind, target) group only the highest tier survives; untiered rows are never dropped.
function keepTopTier<T>(rows: T[], group: (r: T) => string, min: (r: T) => number | null): T[] {
  const top = new Map<string, number>();
  for (const r of rows) {
    const m = min(r);
    if (m != null) top.set(group(r), Math.max(top.get(group(r)) ?? 0, m));
  }
  return rows.filter((r) => min(r) == null || min(r) === top.get(group(r)));
}

export function applicableRules<T extends ApplicableRule>(rules: readonly T[], ctx: ApplicableContext): T[] {
  const met = rules.filter(
    (r) =>
      (r.percent > 0 || (r.amount ?? 0) > 0) &&
      (r.minWeeks == null || ctx.weeks >= r.minWeeks) &&
      (r.minEatingDays == null || ctx.eatingDays >= r.minEatingDays) &&
      (r.minTiffins == null || (ctx.tiffins != null && ctx.tiffins >= r.minTiffins)) &&
      (r.targetKey == null || r.targetKey === ctx.targets[r.kind]),
  );
  const group = (r: T) => `${r.kind}:${r.targetKey ?? ""}`;
  return keepTopTier(keepTopTier(met, group, (r) => r.minEatingDays ?? null), group, (r) => r.minTiffins ?? null);
}
