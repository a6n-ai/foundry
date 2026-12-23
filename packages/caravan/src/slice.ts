import { z } from "zod";
import { envelopeSchema, integrationSlice, type SliceStores } from "@foundry/commons/plugin-kit";
import { sealedSecret } from "@foundry/commons/secret-box";
import { CARAVAN_PLUGIN_ID } from "./plugin";

const schema = z.object({
  installed: z.boolean().default(false),
  apiKey: envelopeSchema.nullable().default(null),
});

export type CaravanDeps = SliceStores & { masterKey: () => string | null | undefined };

export const caravanSlice = (deps: SliceStores) => integrationSlice(CARAVAN_PLUGIN_ID, schema, deps);
export const apiKeySecret = (deps: CaravanDeps) => sealedSecret("caravan.apiKey", deps.masterKey);
