import { describe, expect, it } from "vitest";
import { normalizeE164, resolveWhatsApp, whatsappConfigSchema, whatsappHref } from "../config";

const defaults = { e164: "16472449813", greeting: "Hi TiffinGrab!" };
const cfg = (over: object) => whatsappConfigSchema.parse(over);

describe("whatsapp config", () => {
  it("starts uninstalled with the button on and nothing overridden", () => {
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
  it("links to the app defaults and hides the button before the plugin is installed", () => {
    expect(resolveWhatsApp(cfg({ e164: "14165550123", greeting: "Hello" }), defaults)).toEqual({
      href: whatsappHref("16472449813", "Hi TiffinGrab!"),
      showButton: false,
    });
  });
  it("uses the site's number and greeting once installed, and each falls back on its own", () => {
    expect(resolveWhatsApp(cfg({ installed: true, e164: "14165550123" }), defaults).href).toBe(whatsappHref("14165550123", "Hi TiffinGrab!"));
    expect(resolveWhatsApp(cfg({ installed: true, greeting: "  Hello  " }), defaults).href).toBe(whatsappHref("16472449813", "Hello"));
  });
  it("shows the button only when installed and switched on", () => {
    expect(resolveWhatsApp(cfg({ installed: true }), defaults).showButton).toBe(true);
    expect(resolveWhatsApp(cfg({ installed: true, showButton: false }), defaults).showButton).toBe(false);
  });
  it("encodes the greeting", () => {
    expect(whatsappHref("1", "Hi! I'd like plans")).toBe("https://wa.me/1?text=Hi!%20I'd%20like%20plans");
  });
});
