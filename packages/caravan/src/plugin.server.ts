import type { PluginServer } from "@foundry/commons/plugin";
import { slicePlugin } from "@foundry/commons/plugin-kit";
import { CARAVAN_PLUGIN_ID, caravanNavSections } from "./plugin";
import { apiKeySecret, caravanSlice, type CaravanDeps } from "./slice";

export function caravanPlugin(deps: CaravanDeps): PluginServer {
  const secret = apiKeySecret(deps);
  return slicePlugin({
    id: CARAVAN_PLUGIN_ID,
    slice: caravanSlice(deps),
    statusLabel: (cfg) => (!cfg.apiKey ? "Key missing" : secret.open(cfg.apiKey) != null ? "Connected" : "Key not readable"),
    // Removing the plugin drops the key, so reinstalling asks for it again.
    onUninstall: () => ({ apiKey: null }),
    nav: caravanNavSections,
  });
}
