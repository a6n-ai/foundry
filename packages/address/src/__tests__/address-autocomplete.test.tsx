// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAddressAutocomplete } from "../ui/address-fields";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setup() {
  const pending: ((addressLine: string) => void)[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(
      () =>
        new Promise((done) => {
          pending.push((addressLine) => done({ json: async () => ({ place: { addressLine } }) }));
        }),
    ),
  );
  const onResolve = vi.fn();
  const { result } = renderHook(() =>
    useAddressAutocomplete({ id: "a", onChange: () => {}, onResolve, resolveUrl: "/resolve", suggestUrl: "/suggest" }),
  );
  return { result, pending, onResolve };
}

describe("address pick", () => {
  it("ignores a slow resolve that lands after a later pick", async () => {
    const { result, pending, onResolve } = setup();
    let first!: Promise<void>, second!: Promise<void>;
    act(() => void (first = result.current.pick({ placeId: "1", label: "1 A St" })));
    act(() => void (second = result.current.pick({ placeId: "2", label: "2 B St" })));
    await act(async () => {
      pending[1]!("2 B St");
      await second;
      pending[0]!("1 A St");
      await first;
    });
    expect(onResolve.mock.calls).toEqual([[{ addressLine: "2 B St" }]]);
  });

  it("ignores a resolve that lands after the customer typed again", async () => {
    const { result, pending, onResolve } = setup();
    let first!: Promise<void>;
    act(() => void (first = result.current.pick({ placeId: "1", label: "1 A St" })));
    act(() => result.current.onInputChange("9 Z"));
    await act(async () => {
      pending[0]!("1 A St");
      await first;
    });
    expect(onResolve).not.toHaveBeenCalled();
  });
});
