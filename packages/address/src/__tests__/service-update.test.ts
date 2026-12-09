import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { createAddressService } from "../service";

const row = {
  id: 1n, publicId: "adr_home", label: "Home", fullName: null, addressLine: "1 A St", addressUnit: null, city: "Toronto",
  province: "ON", postalCode: "M5V 2T6", deliveryInstructions: null, isDefault: false, lat: null, lng: null,
};
const input = { addressLine: "1 A St", city: "Toronto", postalCode: "M5V 2T6" };

function setup(geocode?: (address: string) => Promise<{ lat: number; lng: number } | null>, unlockedRead: object = row) {
  const writes: Record<string, unknown>[] = [];
  const state = { inTx: false };
  const executed: SQL[] = [];
  const tx = {
    execute: async (q: SQL) => {
      executed.push(q);
    },
    // awaited bare = "other rows in the book" (none); with .limit = the row being edited
    select: () => ({ from: () => ({ where: () => Object.assign(Promise.resolve([]), { limit: async () => [row] }) }) }),
    update: () => ({
      set: (v: Record<string, unknown>) => {
        writes.push(v);
        return { where: () => ({ returning: async () => [{ ...row, ...v }] }) };
      },
    }),
  };
  const db = {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [unlockedRead] }) }) }),
    transaction: async (fn: (t: typeof tx) => unknown) => {
      state.inTx = true;
      try {
        return await fn(tx);
      } finally {
        state.inTx = false;
      }
    },
  };
  const service = createAddressService({ db: db as never, tables: { customerAddresses: {} } as never, geocode });
  return { service, writes, state, executed };
}

describe("address update", () => {
  it("keeps the stored province when the form does not send one", async () => {
    const { service, writes } = setup();
    await service.update({ userId: 1n }, "adr_home", input);
    expect(writes[0].province).toBe("ON");
  });

  it("drops the stored province when the postal code moves to another area", async () => {
    const { service, writes } = setup();
    await service.update({ userId: 1n }, "adr_home", { ...input, city: "Vancouver", postalCode: "V5K 0A1" });
    expect(writes[0].province).toBeNull();
  });

  it("clears the province when null is sent on purpose", async () => {
    const { service, writes } = setup();
    await service.update({ userId: 1n }, "adr_home", { ...input, province: null });
    expect(writes[0].province).toBeNull();
  });

  it("geocodes a moved address before it opens the transaction and takes the lock", async () => {
    const calls: boolean[] = [];
    const { service, writes, state } = setup(async () => {
      calls.push(state.inTx);
      return { lat: 43.5, lng: -79.5 };
    });
    await service.update({ userId: 1n }, "adr_home", { ...input, addressLine: "2 B St" });
    expect(calls).toEqual([false]);
    expect(writes[0]).toMatchObject({ lat: "43.500000", lng: "-79.500000", province: "ON" });
  });

  // Postgres keeps (int4, int4) locks apart from bigint locks, which apps use for their own row ids.
  it("locks the book in the two-key space, so a user id cannot collide with an app's row-id lock", async () => {
    const { service, executed } = setup();
    await service.update({ userId: 3_000_000_000n }, "adr_home", input);
    const { sql, params } = new PgDialect().sqlToQuery(executed[0]);
    expect(sql).toBe("select pg_advisory_xact_lock(hashtext('foundry.address-book'), hashtext($1))");
    expect(params).toEqual(["3000000000"]);
  });

  it("keeps coordinates when another edit moves the row between the first read and the lock", async () => {
    // first read already matches the target; the locked read (`row`) is somewhere else
    const { service, writes } = setup(undefined, { ...row, addressLine: "2 B St", lat: "43.500000", lng: "-79.500000" });
    await service.update({ userId: 1n }, "adr_home", { ...input, addressLine: "2 B St" });
    expect(writes[0]).toMatchObject({ lat: "43.500000", lng: "-79.500000" });
  });

  it("does not geocode when the location is unchanged", async () => {
    let calls = 0;
    const { service, writes } = setup(async () => {
      calls++;
      return null;
    });
    await service.update({ userId: 1n }, "adr_home", input);
    expect(calls).toBe(0);
    expect(writes[0]).not.toHaveProperty("lat");
  });
});
