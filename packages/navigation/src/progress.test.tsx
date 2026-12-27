// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { NavigationProgress } from "./progress";

// Real navigations are covered in Realm: apps/tiffin-grab/src/__tests__/navigation-behaviour.test.tsx.
afterEach(cleanup);
const bar = (status: string, to: string, at: string) => {
  render(<NavigationProgress useRouterState={({ select }) => select({ status, location: { href: to }, resolvedLocation: { href: at } })} />);
  return screen.queryByRole("progressbar");
};

test("shows while another page loads", () => expect(bar("pending", "/slow", "/")).not.toBeNull());
test("is gone once the page is ready", () => expect(bar("idle", "/slow", "/slow")).toBeNull());
test("a same-page refresh, such as a poll, stays silent", () => expect(bar("pending", "/", "/")).toBeNull());
