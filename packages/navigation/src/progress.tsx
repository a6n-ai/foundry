import { useRouterState } from "@tanstack/react-router";

/**
 * The bar at the top of the window, shown from the click until the new page is ready. Mount once, in the root layout.
 * Same-page refreshes (polls, a reload after a save) leave the address alone and stay silent.
 */
export function NavigationProgress() {
  const navigating = useRouterState({ select: (s) => s.status === "pending" && s.location.href !== s.resolvedLocation?.href });
  if (!navigating) return null;
  return (
    <div role="progressbar" aria-label="Loading page" className="navigation-progress">
      <div />
    </div>
  );
}
