type State = { status: string; location: { href: string }; resolvedLocation?: { href: string } };
// The app's own `useRouterState` from TanStack Router: Foundry packages import no framework.
type UseRouterState = (options: { select: (state: State) => boolean }) => boolean;

/**
 * The bar at the top of the window, shown from the click until the new page is ready. Mount once, in the root layout:
 * `<NavigationProgress useRouterState={useRouterState} />`.
 * Same-page refreshes (polls, a reload after a save) leave the address alone and stay silent.
 */
export function NavigationProgress({ useRouterState }: { useRouterState: UseRouterState }) {
  const navigating = useRouterState({ select: (s) => s.status === "pending" && s.location.href !== s.resolvedLocation?.href });
  if (!navigating) return null;
  return (
    <div role="progressbar" aria-label="Loading page" className="navigation-progress">
      <div />
    </div>
  );
}
