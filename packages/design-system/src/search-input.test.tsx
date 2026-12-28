// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchInput } from "./search-input";

vi.mock("@foundry/ui/use-mobile", () => ({ useIsMobile: () => false }));

afterEach(cleanup);

describe("SearchInput", () => {
  it("is a pill on admin screens and keeps its shape elsewhere", () => {
    render(<SearchInput value="" onChange={() => {}} />);
    const frame = screen.getByRole("textbox", { name: "Search…" }).parentElement!;
    expect(frame.className.split(" ")).toContain("rounded-lg");
    expect(frame.className.split(" ")).toContain("in-[.admin-ui]:rounded-(--ui-radius-badge)");
  });
});
