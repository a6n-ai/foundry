// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form } from "@foundry/ui/form";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AddressFormFields } from "../ui/address-form-fields";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("autofill drops blank values and never swaps a full postal code for an area code", async () => {
  Element.prototype.scrollIntoView = function () {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => ({
      json: async () =>
        url.endsWith("suggest")
          ? { suggestions: [{ placeId: "1", label: "1 A St" }] }
          : { place: { addressLine: "1 A St", city: "", province: "ON", postalCode: "M4N", lat: 43, lng: -79 } },
    })),
  );
  const onAutofill = vi.fn();
  function Harness() {
    const form = useForm({ defaultValues: { addressLine: "", city: "Toronto", postalCode: "M4N 1A1" } });
    return (
      <Form {...form}>
        <AddressFormFields control={form.control} preset="delivery" resolveUrl="/address/resolve" onAutofill={onAutofill} />
      </Form>
    );
  }
  render(<Harness />);
  const line = screen.getByRole("combobox");
  fireEvent.change(line, { target: { value: "1 A" } });
  await screen.findByRole("option", {}, { timeout: 2000 });
  fireEvent.keyDown(line, { key: "ArrowDown" });
  fireEvent.keyDown(line, { key: "Enter" });
  await waitFor(() => expect(onAutofill).toHaveBeenCalled());
  expect(onAutofill).toHaveBeenCalledWith({ addressLine: "1 A St", province: "ON" });
});
