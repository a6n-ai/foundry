import { describe, expect, it } from "vitest";
import { applicableRules, type ApplicableRule } from "../applicable";

const r = (key: string, over: Partial<ApplicableRule> = {}): ApplicableRule => ({ key, kind: "duration", percent: 5, targetKey: null, ...over });
const keys = (rules: ApplicableRule[], ctx = {}) => applicableRules(rules, { targets: { delivery: "mwf" }, weeks: 4, eatingDays: 3, tiffins: 26, ...ctx }).map((x) => x.key);

describe("applicableRules", () => {
  it("keeps only the highest count tier reached per kind and target", () => {
    expect(keys([r("six", { minTiffins: 6 }), r("month", { minTiffins: 26 }), r("two", { minTiffins: 52 })])).toEqual(["month"]);
  });
  it("lets different kinds and targets add up", () => {
    expect(keys([r("len", { minTiffins: 26 }), r("freq", { kind: "delivery", targetKey: "mwf" }), r("other", { kind: "delivery", targetKey: "tts" })])).toEqual(["len", "freq"]);
  });
  it("keeps flat money-off rows and drops empty ones", () => {
    expect(keys([r("flat", { percent: 0, amount: 500 }), r("nothing", { percent: 0 })])).toEqual(["flat"]);
  });
});
