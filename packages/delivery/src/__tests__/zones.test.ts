import { describe, expect, it } from "vitest";
import {
  clampRadiusKm,
  coveringZones,
  matchPostalZone,
  type DeliveryType,
  type ZoneWithTypes,
} from "../zones";

const type = (key: string, sortOrder: number, extra: Partial<DeliveryType> = {}): DeliveryType => ({
  key, label: key, requiresAddress: true, requiresSchedule: false, minSubtotal: 0, discountPct: 0, sortOrder, active: true, ...extra,
});
const instant = type("instant", 1, { discountPct: 15 });
const scheduled = type("scheduled", 2, { requiresSchedule: true, minSubtotal: 35 });

const circle = (name: string, radiusKm: number, types: DeliveryType[] = [], active = true): ZoneWithTypes => ({
  name, radiusKm, postalPrefixes: [], slotWindow: null, active, types, publicId: name,
});
const postal = (name: string, postalPrefixes: string[], types: DeliveryType[] = [], active = true): ZoneWithTypes => ({
  name, radiusKm: null, postalPrefixes, slotWindow: "9–12", active, types, publicId: name,
});

// puchkaman's seeded shape: Inner 7km offers instant+scheduled, Outer 20km scheduled only.
const inner = circle("Inner", 7, [instant, scheduled]);
const outer = circle("Outer", 20, [scheduled]);
const rings = [outer, inner]; // deliberately unsorted

describe("matchPostalZone", () => {
  const zones = [
    postal("Etobicoke", ["M8", "M9"]),
    postal("Markham", ["L3R"]),
    postal("L3", ["L3"]),
    postal("Inactive", ["X1"], [], false),
    circle("Ring", 50),
  ];
  it("normalises case and spacing", () => expect(matchPostalZone("m9v 1a1", zones)?.name).toBe("Etobicoke"));
  it("prefers the longest prefix", () => expect(matchPostalZone("L3R 9K1", zones)?.name).toBe("Markham"));
  it("ignores inactive and circle zones", () => {
    expect(matchPostalZone("X1Y 2Z3", zones)).toBeNull();
    expect(matchPostalZone("K1A 0B1", zones)).toBeNull();
  });
});

describe("coveringZones", () => {
  it("postal match wins over any circle", () => {
    const zones = [circle("Ring", 50), postal("Downtown", ["M5"])];
    expect(coveringZones({ postalCode: "M5V", distanceKm: 1 }, zones).map((z) => z.name)).toEqual(["Downtown"]);
  });
  it("falls back to circles, smallest first, boundary inclusive", () => {
    expect(coveringZones({ postalCode: "K1A", distanceKm: 7 }, rings).map((z) => z.name)).toEqual(["Inner", "Outer"]);
  });
  it("is empty with no postal hit and no distance", () => {
    expect(coveringZones({ postalCode: "K1A" }, rings)).toEqual([]);
  });
});

describe("rings", () => {
  it("clampRadiusKm keeps a ring between its neighbours", () => {
    expect(clampRadiusKm(19.995, rings, "Inner")).toBeCloseTo(19.99);
    expect(clampRadiusKm(7.001, rings, "Outer")).toBeCloseTo(7.01);
    expect(clampRadiusKm(0, rings, "Inner")).toBeCloseTo(0.01);
  });
});
