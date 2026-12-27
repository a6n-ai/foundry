/**
 * Pass as `tanstackStart({ router: { codeSplittingOptions: navigationCodeSplitting } })`.
 * A page is its own loading state (`component` and `pendingComponent` are the same function), so both must live in one
 * file: by default the router splits only `component` out, and the page then fails with "X is not defined".
 * Plain JavaScript because Node loads it from node_modules for vite.config.ts, where it does not strip types.
 */
export const navigationCodeSplitting = {
  defaultBehavior: [["component", "pendingComponent"], ["errorComponent"], ["notFoundComponent"]],
};
