import { TruckIcon } from "lucide-react";
import type { PluginMeta, PluginNavSection, PluginStatus } from "@foundry/commons/plugin";

export const CARAVAN_PLUGIN_ID = "caravan" as const;
export const CARAVAN_SETTINGS_HREF = "/dashboard/settings/caravan";

export const CARAVAN_PLUGIN_META: PluginMeta = {
  id: CARAVAN_PLUGIN_ID,
  label: "Caravan",
  description: "Send each day's deliveries to Caravan for route planning and drivers.",
  icon: TruckIcon,
  settingsHref: CARAVAN_SETTINGS_HREF,
  category: "Operations",
  tone: "sky",
};

/** Client-safe: a sidebar can call it without pulling the store-bound server factory into the bundle. */
export function caravanNavSections(status: PluginStatus): PluginNavSection[] {
  if (!status.installed) return [];
  return [{ label: "Caravan", items: [{ title: "Connection", href: CARAVAN_SETTINGS_HREF, icon: TruckIcon }] }];
}
