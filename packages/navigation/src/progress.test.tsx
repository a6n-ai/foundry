// @vitest-environment jsdom
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { NavigationProgress } from "./progress";
import { navigationDefaults } from "./router";

let release: () => void;
let hold: boolean;
const wait = () => (hold ? new Promise<void>((resolve) => (release = resolve)) : Promise.resolve());

async function open() {
  const root = createRootRoute({ component: () => (<><NavigationProgress /><Outlet /></>) });
  const home = createRoute({ getParentRoute: () => root, path: "/", loader: wait, component: () => <p>home</p> });
  const slow = createRoute({ getParentRoute: () => root, path: "/slow", loader: wait, component: () => <p>slow</p> });
  const router = createRouter({ ...navigationDefaults, scrollRestoration: false, routeTree: root.addChildren([home, slow]), history: createMemoryHistory({ initialEntries: ["/"] }) });
  await act(async () => void render(<RouterProvider router={router as never} />));
  await screen.findByText("home");
  return router;
}

beforeEach(() => void (hold = false));
afterEach(cleanup);

test("the bar shows from the click until the page is ready", async () => {
  const router = await open();
  expect(screen.queryByRole("progressbar")).toBeNull();
  hold = true;
  let done!: Promise<void>;
  await act(async () => void (done = router.navigate({ to: "/slow" as never })));
  expect(screen.getByRole("progressbar")).toBeTruthy();
  await act(async () => (release(), await done));
  await screen.findByText("slow");
  expect(screen.queryByRole("progressbar")).toBeNull();
});

test("a same-page refresh, such as a poll, stays silent", async () => {
  const router = await open();
  hold = true;
  let done!: Promise<void>;
  await act(async () => void (done = router.invalidate()));
  expect(screen.queryByRole("progressbar")).toBeNull();
  await act(async () => (release(), await done));
});
