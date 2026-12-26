// @vitest-environment jsdom
import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { keepPageOnFilter, navigationDefaults } from "./router";

afterEach(cleanup);
const pause = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

test("a filter keeps the page and its focus while it loads; another page shows its loading state", async () => {
  let hold = false;
  let release = () => {};
  const wait = () => (hold ? new Promise<void>((resolve) => (release = resolve)) : Promise.resolve());
  const root = createRootRoute();
  const list = createRoute({
    getParentRoute: () => root,
    path: "/",
    validateSearch: (s: Record<string, unknown>) => ({ q: s.q as string | undefined }),
    loaderDeps: ({ search }) => ({ q: search.q }),
    loader: wait,
    component: () => <input aria-label="Search" />,
    pendingComponent: () => <p>loading list</p>,
  });
  const other = createRoute({ getParentRoute: () => root, path: "/other", loader: wait, component: () => <p>other</p>, pendingComponent: () => <p>loading other</p> });
  const router = keepPageOnFilter(createRouter({ ...navigationDefaults, scrollRestoration: false, routeTree: root.addChildren([list, other]), history: createMemoryHistory({ initialEntries: ["/"] }) }));
  await act(async () => void render(<RouterProvider router={router as never} />));
  const input = await screen.findByLabelText("Search");
  input.focus();

  hold = true;
  await act(async () => void router.navigate({ to: "/", search: { q: "a" } }));
  await pause(400);
  expect(screen.queryByText("loading list")).toBeNull();
  expect(document.activeElement).toBe(input);
  await act(async () => release());
  await pause(50);
  expect(document.activeElement).toBe(input);

  await act(async () => void router.navigate({ to: "/other" }));
  await pause(400);
  expect(screen.getByText("loading other")).toBeTruthy();
  await act(async () => release());
});
