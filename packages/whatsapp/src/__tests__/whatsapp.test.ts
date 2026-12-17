import { describe, expect, it } from "vitest";
import { normalizeE164, resolveWhatsApp, whatsappConfigSchema, whatsappHref } from "../config";

const defaults = { greeting: "Hi TiffinGrab!" };
const cfg = (over: object) => whatsappConfigSchema.parse(over);

describe("whatsapp config", () => {
  it("starts uninstalled with the button on and nothing set", () => {
    expect(cfg({})).toEqual({ installed: false, showButton: true, e164: null, greeting: null });
  });
  it("rejects numbers wa.me cannot open", () => {
    expect(whatsappConfigSchema.safeParse({ e164: "+16472449813" }).success).toBe(false);
    expect(whatsappConfigSchema.safeParse({ e164: "123" }).success).toBe(false);
    expect(whatsappConfigSchema.safeParse({ e164: "16472449813" }).success).toBe(true);
  });
  it("turns what an admin types into digits", () => {
    expect(normalizeE164("+1 (647) 244-9813")).toBe("16472449813");
  });
});

describe("resolveWhatsApp", () => {
  it("has no link and no button before the plugin is installed, whatever is saved", () => {
    expect(resolveWhatsApp(cfg({ e164: "14165550123", greeting: "Hello" }), defaults)).toEqual({ href: null, showButton: false });
  });
  it("has no link and no button without a number", () => {
    expect(resolveWhatsApp(cfg({ installed: true }), defaults)).toEqual({ href: null, showButton: false });
  });
  it("links to the site's number with its greeting, falling back to the default greeting only", () => {
    expect(resolveWhatsApp(cfg({ installed: true, e164: "14165550123", greeting: "  Hello  " }), defaults).href).toBe(whatsappHref("14165550123", "Hello"));
    expect(resolveWhatsApp(cfg({ installed: true, e164: "14165550123" }), defaults).href).toBe(whatsappHref("14165550123", "Hi TiffinGrab!"));
  });
  it("shows the button only when installed, switched on and the site has a number", () => {
    expect(resolveWhatsApp(cfg({ installed: true, e164: "14165550123" }), defaults).showButton).toBe(true);
    expect(resolveWhatsApp(cfg({ installed: true, e164: "14165550123", showButton: false }), defaults).showButton).toBe(false);
  });
  it("encodes the greeting", () => {
    expect(whatsappHref("1", "Hi! I'd like plans")).toBe("https://wa.me/1?text=Hi!%20I'd%20like%20plans");
  });
});
