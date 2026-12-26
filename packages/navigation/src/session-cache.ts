const FRESH_MS = 30_000;
const USABLE_MS = 5 * 60_000;

export type SessionCache<T> = {
  /** Pass the route's `preload` flag: a hovered link is not a visit. */
  get(href: string, options?: { preload?: boolean }): Promise<T | null>;
  /** The first page came from the server with its session, so the first click needs no lookup. */
  seed(href: string, value: T): void;
  /** The next same-page refresh keeps the session (opening a conversation refreshes only the mail). */
  keepOnce(): void;
  /** Call on sign-out and on a workspace switch. */
  clear(): void;
};

type Options<T> = {
  load: () => Promise<T | null>;
  onChange: () => void;
  /** A session the guard would redirect (no password yet, no workspace) is not remembered: finishing setup must show at once. */
  complete?: (value: T) => boolean;
};

/**
 * Lets a layout guard answer a click from memory instead of making the page wait for the server.
 * This only decides what is drawn: every server function must still check access itself.
 *
 * A page change is answered at once while the session is under 5 min old, and refreshes it in the background after 30 s.
 * A same-page refresh (router.invalidate after a save) asks the server. `onChange` runs when a background refresh
 * finds a different or ended session; it should invalidate the router.
 */
export function createSessionCache<T>({ load, onChange, complete = () => true }: Options<T>): SessionCache<T> {
  const remember = (href: string, value: T | null) => (value && complete(value) ? { at: Date.now(), href, value } : null);
  let entry: { at: number; href: string; value: T } | null = null;
  let keep = false;
  let refreshing = false;
  // Raised by clear() and by every blocking load, so an older answer that arrives late is dropped.
  let generation = 0;

  async function refresh() {
    if (refreshing) return;
    refreshing = true;
    const started = generation;
    try {
      const value = await load();
      if (started !== generation || !entry) return;
      const changed = JSON.stringify(value) !== JSON.stringify(entry.value);
      entry = remember(entry.href, value);
      if (!changed) return;
      keep = entry !== null; // the reload that onChange starts is answered by the value just fetched
      onChange();
    } catch {
      // Offline or a failed request: keep the current session; the next page change tries again.
    } finally {
      refreshing = false;
    }
  }

  return {
    async get(href, { preload = false } = {}) {
      if (typeof window === "undefined") return load(); // a Worker module is shared between people: never remember there
      const age = entry ? Date.now() - entry.at : Infinity;
      const samePage = !preload && entry?.href === href;
      const kept = keep;
      if (!preload) keep = false;
      if (entry && age < USABLE_MS && (!samePage || kept)) {
        if (!preload) entry.href = href;
        if (age >= FRESH_MS) void refresh();
        return entry.value;
      }
      const started = ++generation;
      const value = await load();
      if (started === generation) entry = remember(preload ? (entry?.href ?? "") : href, value);
      return value;
    },
    seed(href, value) {
      if (typeof window !== "undefined" && !entry) entry = remember(href, value);
    },
    keepOnce() {
      keep = true;
    },
    clear() {
      generation++;
      entry = null;
      keep = false;
    },
  };
}
