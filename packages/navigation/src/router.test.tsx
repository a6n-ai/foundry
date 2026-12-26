import { expect, test } from "vitest";
import { keepPageOnFilter, navigationDefaults } from "./router";

// Real navigations are covered in Realm: apps/tiffin-grab/src/__tests__/navigation-behaviour.test.tsx.
test("a filter never brings up the loading state; the next page change does again", () => {
  let navigate = (_: { pathChanged: boolean }) => {};
  const router = keepPageOnFilter({ options: { defaultPendingMs: 150 as number }, subscribe: (_event: "onBeforeNavigate", fn: typeof navigate) => (navigate = fn) });
  navigate({ pathChanged: false });
  expect(router.options.defaultPendingMs).toBe(Infinity);
  navigate({ pathChanged: true });
  expect(router.options.defaultPendingMs).toBe(navigationDefaults.defaultPendingMs);
});
