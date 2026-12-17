import type { PluginServer } from "@foundry/commons/plugin";
import { slicePlugin } from "@foundry/commons/plugin-kit";
import type { WhatsApp } from "./config";
import { WHATSAPP_PLUGIN_ID } from "./plugin";

export function whatsappPlugin(whatsapp: WhatsApp): PluginServer {
  return slicePlugin({
    id: WHATSAPP_PLUGIN_ID,
    slice: whatsapp.slice,
    statusLabel: (c) => (c.showButton ? "Button on" : "Button off"),
  });
}
