import { describe, expect, it } from "vitest"
import { withEditorHeaders } from "../headers"

describe("withEditorHeaders", () => {
  it("caches hashed files for a year", () => {
    expect(withEditorHeaders("/_editor/v1/assets/a-1b2c.js", new Response("x")).headers.get("cache-control")).toBe("public, max-age=31536000, immutable")
  })
  it("always rechecks the page and lets only the same origin frame it", () => {
    const { headers } = withEditorHeaders("/_editor/v1/", new Response("x"))
    expect(headers.get("cache-control")).toBe("no-cache")
    expect(headers.get("content-security-policy")).toContain("frame-ancestors 'self'")
    expect(headers.get("content-security-policy")).toContain("script-src 'self';")
  })
  it("does not cache a missing file", () => {
    expect(withEditorHeaders("/_editor/v1/assets/old.js", new Response("x", { status: 404 })).headers.get("cache-control")).toBe("no-cache")
  })
  it("passes a 304 through without a body", () => {
    expect(withEditorHeaders("/_editor/v1/", new Response(null, { status: 304 })).status).toBe(304)
  })
})
