import { z } from "zod";
import { integrationSlice, type SliceStores } from "@foundry/commons/plugin-kit";
import { WHATSAPP_KEY } from "./plugin";

/** Country code and number, digits only: what wa.me takes. */
export const E164_RE = /^[1-9]\d{7,14}$/;
export const GREETING_MAX = 300;

export const whatsappConfigSchema = z.object({
  installed: z.boolean().default(false),
  /** The floating chat button. The /wa link works whether or not it is shown. */
  showButton: z.boolean().default(true),
  /** Null keeps the app's own support number. */
  e164: z.string().regex(E164_RE).nullable().default(null),
  /** Null keeps the app's own greeting. */
  greeting: z.string().max(GREETING_MAX).nullable().default(null),
});
export type WhatsAppConfig = z.infer<typeof whatsappConfigSchema>;

/** What an app uses when a site has not set its own. */
export type WhatsAppDefaults = { e164: string; greeting: string };

/** Safe for an admin UI. */
export type WhatsAppStatus = { installed: boolean; showButton: boolean; e164: string | null; greeting: string | null };

export function createWhatsApp(deps: SliceStores) {
  const slice = integrationSlice(WHATSAPP_KEY, whatsappConfigSchema, deps);
  return {
    slice,
    getConfig: slice.get,
    update: slice.update,
    async status(): Promise<WhatsAppStatus> {
      const { installed, showButton, e164, greeting } = await slice.get();
      return { installed, showButton, e164, greeting };
    },
    /** What a page or redirect needs: the link (always, from the site's settings or the defaults) and whether to show the button. */
    async resolve(defaults: WhatsAppDefaults) {
      return resolveWhatsApp(await slice.get(), defaults);
    },
  };
}
export type WhatsApp = ReturnType<typeof createWhatsApp>;

/** Digits only, no "+": what the admin types ("+1 (647) 244-9813") becomes what wa.me wants. */
export const normalizeE164 = (input: string): string => input.replace(/\D/g, "");

export const whatsappHref = (e164: string, greeting: string): string => `https://wa.me/${e164}?text=${encodeURIComponent(greeting)}`;

/** The link never depends on the plugin being installed: pages already point at it. Only the button follows the switch. */
export function resolveWhatsApp(cfg: WhatsAppConfig, defaults: WhatsAppDefaults): { href: string; showButton: boolean } {
  const configured = cfg.installed;
  return {
    href: whatsappHref((configured && cfg.e164) || defaults.e164, (configured && cfg.greeting?.trim()) || defaults.greeting),
    showButton: cfg.installed && cfg.showButton,
  };
}
