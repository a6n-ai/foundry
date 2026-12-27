// @vitest-environment jsdom
import { toast } from "@foundry/ui/toast";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAddressBook } from "../hooks";
import type { SavedAddress } from "../rules";

const addr = (publicId: string, isDefault = false): SavedAddress => ({
  publicId, label: publicId, fullName: null, addressLine: "1 A St", addressUnit: null, city: "T",
  province: null, postalCode: "M5V 2T6", deliveryInstructions: null, isDefault, lat: null, lng: null,
});

describe("useAddressBook", () => {
  it("setDefault flips the badge immediately and rolls back on failure", async () => {
    const actions = {
      create: vi.fn(), update: vi.fn(), archive: vi.fn(),
      setDefault: vi.fn().mockRejectedValue(new Error("nope")),
    };
    const { result } = renderHook(() => useAddressBook({ initial: [addr("home", true), addr("work")], actions }));
    let ok = true;
    await act(async () => { ok = await result.current.setDefault("work"); });
    expect(ok).toBe(false);
    expect(result.current.addresses.find((a) => a.isDefault)?.publicId).toBe("home");
    expect(toast.toasts().map((t) => t.title)).toEqual(["nope"]);
  });

  it("archive removes the row after the server confirms", async () => {
    const actions = { create: vi.fn(), update: vi.fn(), setDefault: vi.fn(), archive: vi.fn().mockResolvedValue({ movedToDefault: true }) };
    const { result } = renderHook(() => useAddressBook({ initial: [addr("home", true), addr("work")], actions }));
    await act(async () => { await result.current.archive("work"); });
    expect(result.current.addresses.map((a) => a.publicId)).toEqual(["home"]);
  });
});
