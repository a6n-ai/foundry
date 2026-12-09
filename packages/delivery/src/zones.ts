/**
 * A delivery zone is EITHER a postal zone (`postalPrefixes` non-empty, `radiusKm` null)
 * OR a circle measured from the store (`radiusKm` set, no prefixes). The DB enforces
 * that with a CHECK; numerics arrive as strings there and are converted on read.
 */

export type Zone = {
  /** DB row id when read from a query — apps stamp it on orders. Absent on test fixtures. */
  id?: bigint;
  publicId?: string;
  name: string;
  radiusKm: number | null;
  postalPrefixes: string[];
  slotWindow: string | null;
  active: boolean;
  lat?: number | null;
  lng?: number | null;
};

export type DeliveryType = {
  id?: bigint;
  publicId?: string;
  key: string;
  label: string;
  description?: string | null;
  /** false = pickup: no address, no zone. */
  requiresAddress: boolean;
  requiresSchedule: boolean;
  minSubtotal: number;
  discountPct: number;
  sortOrder: number;
  active: boolean;
};

export type ZoneWithTypes = Zone & { types: DeliveryType[] };

/** Where the customer is. Postal is checked first; distance only matters when no postal zone matches. */
export type DeliveryLocation = { postalCode?: string | null; distanceKm?: number | null };

export const isPostalZone = (z: Zone): boolean => z.radiusKm == null;

export function normalizePostal(postalCode: string): string {
  return postalCode.replace(/\s+/g, "").toUpperCase();
}

export function matchPostalZone<Z extends Zone>(postalCode: string | null | undefined, zones: Z[]): Z | null {
  const code = postalCode ? normalizePostal(postalCode) : "";
  if (!code) return null;
  let best: { zone: Z; len: number } | null = null;
  for (const zone of zones) {
    if (!zone.active || !isPostalZone(zone)) continue;
    for (const prefix of zone.postalPrefixes) {
      const p = normalizePostal(prefix);
      if (p && code.startsWith(p) && (!best || p.length > best.len)) best = { zone, len: p.length };
    }
  }
  return best?.zone ?? null;
}

/** True when any active circle exists — the app only needs to geocode the address then. */
export function hasCircleZones(zones: Zone[]): boolean {
  return zones.some((z) => z.active && !isPostalZone(z));
}

/**
 * Zones serving this location, most specific first: the matching postal zone alone, else
 * every active circle covering the distance (smallest first). Empty = not served.
 */
export function coveringZones<Z extends Zone>(location: DeliveryLocation, zones: Z[]): Z[] {
  const postal = matchPostalZone(location.postalCode, zones);
  if (postal) return [postal];
  const d = location.distanceKm;
  if (d == null) return [];
  return zones
    .filter((z) => z.active && !isPostalZone(z) && d <= (z.radiusKm as number))
    .sort((a, b) => (a.radiusKm as number) - (b.radiusKm as number));
}

/** Minimum gap kept between circle radii so rings never share or cross a boundary. */
export const RING_GAP_KM = 0.01;

/**
 * Clamp a circle's radius between its neighbouring active circles so a save or map drag
 * can never reorder or overlap rings. Postal zones are ignored.
 */
export function clampRadiusKm(radiusKm: number, zones: Zone[], excludePublicId: string | null): number {
  const others = zones
    .filter((z) => z.active && !isPostalZone(z) && z.publicId !== excludePublicId)
    .map((z) => z.radiusKm as number);
  const smaller = others.filter((r) => r < radiusKm);
  const larger = others.filter((r) => r > radiusKm);
  const lower = smaller.length ? Math.max(...smaller) + RING_GAP_KM : RING_GAP_KM;
  const upper = larger.length ? Math.min(...larger) - RING_GAP_KM : Infinity;
  return Math.min(Math.max(radiusKm, lower), Math.max(lower, upper));
}
