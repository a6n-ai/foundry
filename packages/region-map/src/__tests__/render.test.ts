// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { RegionMap, type Region } from "../region-map";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const region: Region = {
  box: { w: -80.1, s: 43.35, e: -78.7, n: 44.1 }, width: 1000, height: 800, shields: [], districts: [],
  outer: { x: -100, y: -100, w: 1200, h: 1000 },
};

it("gives each map on a page its own clip path", () => {
  // jsdom has neither observer: report a size and "near the viewport" at once, so the svg draws.
  vi.stubGlobal("ResizeObserver", class {
    constructor(private cb: (e: unknown[]) => void) {}
    observe() { this.cb([{ contentRect: { width: 400, height: 300 } }]); }
    disconnect() {}
  });
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private cb: (e: unknown[]) => void) {}
    observe() { this.cb([{ isIntersecting: true }]); }
    disconnect() {}
  });
  const map = () => createElement(RegionMap, { src: "/r.svg", region, places: [{ id: "a", name: "A", lat: 43.65, lng: -79.38 }], label: "map" });
  const { container } = render(createElement("div", null, map(), map()));
  const ids = [...container.querySelectorAll("clipPath")].map((c) => c.id);
  expect(new Set(ids).size).toBe(2);
  const used = [...container.querySelectorAll("g[clip-path]")].map((g) => g.getAttribute("clip-path"));
  expect(used).toEqual(ids.map((id) => `url(#${id})`));
});
