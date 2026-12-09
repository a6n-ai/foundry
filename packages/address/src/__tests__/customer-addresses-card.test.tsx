// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { SavedAddress } from "../rules";
import { CustomerAddressesCard } from "../ui/customer-addresses-card";

// jsdom lacks the top-layer APIs ui-sdk dialogs call.
beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "")
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open")
  }
  Element.prototype.getAnimations = () => []
  Element.prototype.scrollIntoView = function () {}
  Element.prototype.checkVisibility = () => true
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList
  document.elementFromPoint = () => null
  document.elementsFromPoint = () => []
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent: "[popover][data-open] { display: block !important }",
    })
  )
})


globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

const home: SavedAddress = {
  publicId: "adr_home", label: "Home", fullName: null, addressLine: "1 A St", addressUnit: null, city: "Toronto",
  province: null, postalCode: "M5V 2T6", deliveryInstructions: null, isDefault: true, lat: null, lng: null,
};

describe("CustomerAddressesCard", () => {
  afterEach(cleanup);

  it("a refused save keeps the dialog open and shows the reason inside it", async () => {
    const actions = {
      create: vi.fn().mockRejectedValue(new Error("You already have an address called Home")),
      update: vi.fn(), setDefault: vi.fn(), archive: vi.fn(),
    };
    render(<CustomerAddressesCard initial={[home]} actions={actions} />);
    fireEvent.click(screen.getByRole("button", { name: /add address/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /^save$/i }));
    await waitFor(() => expect(within(dialog).getByText(/You already have an address called/)).toBeTruthy());
  });

  it("editing an address keeps its province, which the delivery form does not show", async () => {
    const actions = { create: vi.fn(), update: vi.fn().mockResolvedValue(home), setDefault: vi.fn(), archive: vi.fn() };
    render(<CustomerAddressesCard initial={[{ ...home, province: "ON" }]} actions={actions} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit Home" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /^save$/i }));
    await waitFor(() => expect(actions.update).toHaveBeenCalledWith("adr_home", expect.objectContaining({ province: "ON" })));
  });
});
