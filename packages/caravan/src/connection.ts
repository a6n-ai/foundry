import { createCaravanClient, type CaravanBinding, type CaravanClient } from "@caravan/sdk";
import { ValidationError } from "@foundry/commons";
import { apiKeySecret, caravanSlice, type CaravanDeps } from "./slice";

export type CaravanTransport = { binding: CaravanBinding } | { url: string; fetch?: typeof fetch };

export type CaravanStatus = {
  installed: boolean;
  hasKey: boolean;
  keyReadable: boolean;
  hasEncryptionKey: boolean;
  connected: boolean;
};

/** One Caravan organization per app. The API key names it, and is stored sealed. */
export function createCaravanConnection(deps: CaravanDeps & { transport: () => CaravanTransport }) {
  const slice = caravanSlice(deps);
  // The key is read uncached: a removed or replaced key must stop working at once on every instance.
  const fresh = caravanSlice({ store: deps.store });
  const secret = apiKeySecret(deps);
  // A wrong-length encryption key makes sealing throw, so probe it instead of failing inside a save.
  const usableKey = (): boolean => {
    try {
      return secret.seal("probe") !== null;
    } catch {
      return false;
    }
  };

  return {
    /** Checks the key against Caravan first, so a bad paste never replaces a working one. */
    async connect(apiKey: string): Promise<void> {
      const key = apiKey.trim();
      if (!key) throw new ValidationError("Paste the API key from Caravan");
      if (!usableKey()) {
        throw new ValidationError(
          secret.hasKey()
            ? "INTEGRATIONS_ENCRYPTION_KEY is not a valid 32-byte base64 key, so the API key cannot be stored safely"
            : "Server is missing INTEGRATIONS_ENCRYPTION_KEY, so the API key cannot be stored safely",
        );
      }
      const res = await createCaravanClient({ apiKey: key, ...deps.transport() }).getSchema();
      if (!res.ok) {
        if (res.status === 401) throw new ValidationError("Caravan did not accept this API key");
        throw new ValidationError(res.status === 0 ? "Could not reach Caravan. Try again." : res.error);
      }
      await slice.update({ apiKey: secret.seal(key)! });
    },
    disconnect: () => slice.update({ apiKey: null }),
    async status(): Promise<CaravanStatus> {
      const cfg = await fresh.get();
      const keyReadable = secret.open(cfg.apiKey) != null;
      return {
        installed: cfg.installed,
        hasKey: cfg.apiKey != null,
        keyReadable,
        hasEncryptionKey: usableKey(),
        connected: cfg.installed && keyReadable,
      };
    },
    /** Null unless installed with a readable key. */
    async client(): Promise<CaravanClient | null> {
      const cfg = await fresh.get();
      const apiKey = secret.open(cfg.apiKey);
      return cfg.installed && apiKey ? createCaravanClient({ apiKey, ...deps.transport() }) : null;
    },
  };
}
