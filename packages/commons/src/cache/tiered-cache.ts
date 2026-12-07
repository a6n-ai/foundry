import { isWorkers } from "../runtime/platform";
import type { CacheEntry, CacheTier } from "./types";

export interface TieredCacheOptions {
  name: string;
  tiers: CacheTier[];
  defaultTtlMs?: number;
  negativeCache?: boolean;
}

/**
 * Read-through cache over an ordered list of tiers — the TS analog of the
 * reference Caffeine+Redis `CacheService`.
 *
 * - `get` walks tiers near→far and backfills nearer tiers on a far hit.
 * - `getOrSet` is the read-through primitive (= `cacheValueOrGet`) with
 *   single-flight stampede protection: concurrent misses for the same key share
 *   one supplier call. Not on Workers, where each miss loads for itself.
 * - `evict`/`evictAll` drop from every tier. (A Redis tier will additionally
 *   broadcast eviction via pub/sub so sibling instances' L1 stays coherent —
 *   that lives in the tier, not here.)
 */
export class TieredCache {
  private readonly inflight = new Map<string, Promise<unknown>>();

  constructor(private readonly opts: TieredCacheOptions) {}

  private fullKey(key: string): string {
    return `${this.opts.name}:${key}`;
  }

  async get<T>(key: string): Promise<CacheEntry<T> | undefined> {
    const fk = this.fullKey(key);
    const { tiers } = this.opts;
    for (let i = 0; i < tiers.length; i++) {
      const hit = await tiers[i].get<T>(fk);
      if (hit !== undefined) {
        for (let j = 0; j < i; j++) await tiers[j].set(fk, hit.value, this.opts.defaultTtlMs);
        return hit;
      }
    }
    return undefined;
  }

  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    const fk = this.fullKey(key);
    const ttl = ttlMs ?? this.opts.defaultTtlMs;
    await Promise.all(this.opts.tiers.map((t) => t.set(fk, value, ttl)));
  }

  async evict(key: string): Promise<void> {
    const fk = this.fullKey(key);
    await Promise.all(this.opts.tiers.map((t) => t.del(fk)));
  }

  async evictAll(): Promise<void> {
    await Promise.all(this.opts.tiers.map((t) => t.clear()));
  }

  async getOrSet<T>(key: string, supplier: () => Promise<T>, ttlMs?: number): Promise<T> {
    const hit = await this.get<T>(key);
    if (hit !== undefined) return hit.value;

    const load = async () => {
      const value = await supplier();
      if (value != null || this.opts.negativeCache) await this.set(key, value, ttlMs);
      return value;
    };
    // On Workers a load belongs to the request that started it: if that request answers first, the
    // promise never settles, and every later miss that shared it would hang.
    if (isWorkers()) return load();

    const fk = this.fullKey(key);
    const existing = this.inflight.get(fk);
    if (existing) return existing as Promise<T>;

    const p = load().finally(() => this.inflight.delete(fk));
    this.inflight.set(fk, p);
    return p;
  }
}
