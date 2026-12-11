import { describe, expect, it } from "vitest";
import type { SQL } from "drizzle-orm";
import { PgDialect, pgTable, text } from "drizzle-orm/pg-core";
import { makeDeliveryTables } from "../schema";
import { createDeliveryService, type DeliveryService } from "../service";

const organization = pgTable("organization", { id: text("id").primaryKey() });

/** Every query finds nothing; `wheres` keeps each filter as SQL text. */
function recordingService() {
  const wheres: string[] = [];
  const db: unknown = new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === "then") return (done: (rows: unknown[]) => unknown) => done([]);
        if (key === "transaction") return (run: (tx: unknown) => unknown) => run(db);
        return (arg: SQL) => {
          if (key === "where") wheres.push(new PgDialect().sqlToQuery(arg).sql);
          return db;
        };
      },
    },
  );
  const service = createDeliveryService({
    db: db as never,
    tables: makeDeliveryTables({ organization }),
    isStrategyInUse: async () => false,
    isAddressTagInUse: async () => false,
  });
  return { service, wheres };
}

type Write = (s: DeliveryService, orgId?: string | null) => Promise<unknown>;

const writes: Record<string, Write> = {
  deleteDeliveryStrategy: (s, org) => s.deleteDeliveryStrategy("x", org),
  saveAddressTag: (s, org) => s.saveAddressTag({ id: "x", name: "n", chargeType: "none", chargeValue: 0 }, org),
  deleteAddressTag: (s, org) => s.deleteAddressTag("x", org),
  saveDeliveryStrategyGroup: (s, org) => s.saveDeliveryStrategyGroup({ id: "x", name: "n" }, org),
  deleteDeliveryStrategyGroup: (s, org) => s.deleteDeliveryStrategyGroup("x", org),
  connectDeliveryStrategy: (s, org) => s.connectDeliveryStrategy("x", [], org),
  saveZone: (s, org) => s.saveZone({ publicId: "x", name: "n", postalPrefixes: ["M5V"], active: true }, org),
  retireZone: (s, org) => s.retireZone("x", org),
  setZoneTypes: (s, org) => s.setZoneTypes("x", [], org),
  saveType: (s, org) =>
    s.saveType(
      { publicId: "x", key: "k", label: "l", requiresAddress: false, requiresSchedule: false, minSubtotal: 0, discountPct: 0, sortOrder: 0, active: true },
      org,
    ),
  retireType: (s, org) => s.retireType("x", org),
};

/** The filter on the row being changed: the last one run before "not found". */
async function targetFilter(write: Write, orgId?: string | null) {
  const { service, wheres } = recordingService();
  await expect(write(service, orgId)).rejects.toThrow("not found");
  return wheres.at(-1)!;
}

describe.each(Object.entries(writes))("%s", (_, write) => {
  it("changes only the caller's own rows, never shared ones", async () => {
    const filter = await targetFilter(write, "org_a");
    expect(filter).toMatch(/"organization_id" = \$/);
    expect(filter).not.toMatch(/"organization_id" is null/);
  });

  it.each([null, undefined])("changes only shared rows when the org is %s", async (orgId) => {
    const filter = await targetFilter(write, orgId);
    expect(filter).toMatch(/"organization_id" is null/);
    expect(filter).not.toMatch(/"organization_id" = \$/);
  });
});

describe("listing", () => {
  const filterFor = async (orgId?: string | null) => {
    const { service, wheres } = recordingService();
    await service.listZones({ includeInactive: false, orgId });
    return wheres.at(-1)!;
  };

  it("shows an org its own and the shared rows", async () => {
    expect(await filterFor("org_a")).toMatch(/"organization_id" = \$\d+ or .*"organization_id" is null/);
  });

  it("shows only shared rows for a null org", async () => {
    const filter = await filterFor(null);
    expect(filter).toMatch(/"organization_id" is null/);
    expect(filter).not.toMatch(/"organization_id" = \$/);
  });

  it("shows everything when no org is given", async () => {
    expect(await filterFor(undefined)).not.toMatch(/organization_id/);
  });
});
