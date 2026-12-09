import { describe, expect, it } from "vitest";
import { createAddressService } from "../service";

const row = {
  id: 1n, publicId: "adr_home", label: "Home", fullName: null, addressLine: "1 A St", addressUnit: null, city: "Toronto",
  province: "ON", postalCode: "M5V 2T6", deliveryInstructions: null, isDefault: false, lat: null, lng: null,
};
const input = { addressLine: "1 A St", city: "Toronto", postalCode: "M5V 2T6" };

function setup() {
  const writes: Record<string, unknown>[] = [];
  const tx = {
    execute: async () => {},
    // awaited bare = "other rows in the book" (none); with .limit = the row being edited
    select: () => ({ from: () => ({ where: () => Object.assign(Promise.resolve([]), { limit: async () => [row] }) }) }),
    update: () => ({
      set: (v: Record<string, unknown>) => {
        writes.push(v);
        return { where: () => ({ returning: async () => [{ ...row, ...v }] }) };
      },
    }),
  };
  const db = { transaction: (fn: (t: typeof tx) => unknown) => fn(tx) };
  const service = createAddressService({ db: db as never, tables: { customerAddresses: {} } as never });
  return { service, writes };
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
});
