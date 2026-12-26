// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SearchInput } from "./search-input";

vi.mock("@foundry/ui/use-mobile", () => ({ useIsMobile: () => false }));

afterEach(cleanup);

it("is named by its placeholder, or by aria-label when given", () => {
  render(<SearchInput value="" onChange={() => {}} placeholder="Search members" />);
  render(<SearchInput value="" onChange={() => {}} aria-label="Filter by email" />);
  expect(screen.getByRole("textbox", { name: "Search members" })).toBeTruthy();
  expect(screen.getByRole("textbox", { name: "Filter by email" })).toBeTruthy();
});
