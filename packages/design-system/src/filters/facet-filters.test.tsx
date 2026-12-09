// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FacetFilters } from "./facet-filters";

vi.mock("@foundry/ui/navigation", () => ({
  useRouter: () => ({ replace: () => {}, push: () => {} }),
  usePathname: () => "/classes",
  useSearchParams: () => new URLSearchParams("from=2026-03-05&to=2026-03-09"),
}));

afterEach(cleanup);

it("shows a date range given as ISO days, which the server filter also accepts", () => {
  render(<FacetFilters spec={[{ kind: "dateRange", field: "startsAt", label: "Date" }]} />);
  expect(screen.getByRole("button", { name: /Mar.* 5, 2026 – Mar.* 9, 2026/ })).toBeTruthy();
});
