// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { PageLoading } from "./page-loading";

afterEach(cleanup);
const blocks = () => document.querySelectorAll("[data-slot=skeleton]").length;

test("the page's own header shows, and the wait is announced once", () => {
  render(<PageLoading header={<h1>Orders</h1>} layout="list" toolbar columns={5} rows={3} />);
  expect(screen.getByRole("heading").textContent).toBe("Orders");
  expect(screen.getAllByRole("status")).toHaveLength(1);
  // Search and filter, then a heading row and three rows of five.
  expect(blocks()).toBe(2 + 4 * 5);
});

test.each(["list", "rows", "inbox", "form", "detail", "cards"] as const)("%s draws placeholders", (layout) => {
  render(<PageLoading layout={layout} stats={4} />);
  expect(blocks()).toBeGreaterThan(8);
});
