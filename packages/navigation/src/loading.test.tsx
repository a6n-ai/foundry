// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { loadingState } from "./loading";

afterEach(cleanup);

test("the loading copy shows the real page but takes no input, so nothing typed is lost", () => {
  const Loading = loadingState(() => <input aria-label="Search" />);
  render(<Loading />);
  expect(screen.getByLabelText("Search").closest("[inert]")).toBeTruthy();
});
