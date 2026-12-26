import type { AnyRouter } from "@tanstack/react-router";

/**
 * Spread into every app's `createRouter`. A visited page opens from the router's cache at once and reloads behind it
 * (`defaultStaleTime` stays 0), so a loading state only appears for a page that was never opened or preloaded.
 */
export const navigationDefaults = {
  scrollRestoration: true,
  defaultPreload: "intent",
  // Long enough to cover hover-to-click, short enough that a page changed since is not served old.
  defaultPreloadStaleTime: 5_000,
  // Fast loads never flash a loading state, and a shown one stays long enough not to flicker.
  defaultPendingMs: 150,
  defaultPendingMinMs: 300,
} as const;

/**
 * Wrap `createRouter(...)` with this. A search, filter, tab or page number stays on the same path, so the current rows
 * stay on screen (and the search box keeps its focus) under the progress bar until the new ones arrive.
 */
export function keepPageOnFilter<TRouter extends AnyRouter>(router: TRouter): TRouter {
  router.subscribe("onBeforeNavigate", ({ pathChanged }) => {
    router.options.defaultPendingMs = pathChanged ? navigationDefaults.defaultPendingMs : Infinity;
  });
  return router;
}
