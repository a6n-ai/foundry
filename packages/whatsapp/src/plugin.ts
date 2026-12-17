import { MessageCircleIcon } from "lucide-react";
import type { PluginMeta } from "@foundry/commons/plugin";
import { LOGO } from "./logo";

export const WHATSAPP_PLUGIN_ID = "whatsapp" as const;
export const WHATSAPP_KEY = "whatsapp" as const;
export const WHATSAPP_SETTINGS_HREF = "/dashboard/settings/whatsapp";

export const WHATSAPP_PLUGIN_META: PluginMeta = {
  id: WHATSAPP_PLUGIN_ID,
  label: "WhatsApp",
  description: "A chat button on the public site and a short /wa link that opens a WhatsApp chat with your greeting filled in.",
  icon: MessageCircleIcon,
  settingsHref: WHATSAPP_SETTINGS_HREF,
  category: "Marketing",
  tone: "green",
  logo: LOGO,
};
