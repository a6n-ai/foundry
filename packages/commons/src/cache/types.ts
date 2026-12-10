/**
 * A hit from a storage tier. `get` returns `undefined` on a miss and this wrapper on a hit, so a
 * cached `null`/`undefined` (negative cache) is not mistaken for a miss.
 */
export interface CacheEntry<T> {
  value: T;
}

export interface CacheTier {
  get<T>(key: string): Promise<CacheEntry<T> | undefined>;
  set<T>(key: string, value: T, ttlMs?: number): Promise<void>;
  del(key: string): Promise<void>;
  clear(): Promise<void>;
}
