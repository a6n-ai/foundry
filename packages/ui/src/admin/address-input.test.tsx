// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { toast } from "../toast"
import { AddressInput, getAddressErrors, type AddressProvider, type AddressValue } from "./address-input"

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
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
})

afterEach(cleanup)

describe("AddressInput", () => {
  it("does not search again after a pick, and merges details into the latest value", async () => {
    let resolve!: (details: Partial<AddressValue>) => void
    const provider: AddressProvider = {
      search: vi.fn(async () => [{ id: "1", label: "100 Lemon Ave" }]),
      getDetails: vi.fn(() => new Promise<Partial<AddressValue>>((r) => (resolve = r))),
    }
    const onChange = vi.fn()
    const { rerender } = render(<AddressInput provider={provider} value={{ country: "US" }} onChange={onChange} />)
    fireEvent.change(screen.getByRole("combobox", { name: "Search address" }), { target: { value: "Lemon" } })
    fireEvent.click(await screen.findByRole("option", { name: /100 Lemon Ave/ }))

    rerender(<AddressInput provider={provider} value={{ country: "US", line2: "Unit 4" }} onChange={onChange} />)
    await act(async () => {
      resolve({ line1: "100 Lemon Ave" })
      await new Promise((r) => setTimeout(r, 200))
    })

    expect(onChange).toHaveBeenLastCalledWith({ country: "US", line2: "Unit 4", line1: "100 Lemon Ave" })
    expect(provider.search).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("renders manual fields when provider is omitted and validates required fields", () => {
    render(<AddressInput defaultValue={{ country: "DE" }} errors={getAddressErrors({ country: "DE" })} />)
    expect(screen.getByLabelText("Street address")).toBeInvalid()
    expect(screen.getByLabelText("Postal code")).toBeInvalid()
    expect(getAddressErrors({ country: "HK", line1: "1 Connaught Rd", city: "Central" })).toEqual({})
  })

  it("searches with provider, fills details on select, and falls back on search error", async () => {
    const onChange = vi.fn()
    const provider: AddressProvider = {
      search: vi.fn(async () => [{ id: "1", label: "100 Lemon Ave, Austin, TX" }]),
      getDetails: vi.fn(async () => ({ line1: "100 Lemon Ave", city: "Austin", state: "TX", postalCode: "78701" })),
    }
    render(<AddressInput provider={provider} value={{ country: "US" }} onChange={onChange} />)

    fireEvent.change(screen.getByRole("combobox", { name: "Search address" }), { target: { value: "Lemon" } })
    const option = await screen.findByRole("option", { name: /100 Lemon Ave/ })
    fireEvent.click(option)

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        country: "US",
        line1: "100 Lemon Ave",
        city: "Austin",
        state: "TX",
        postalCode: "78701",
      })
    )

    const failingProvider: AddressProvider = {
      search: vi.fn(async () => {
        throw new Error("offline")
      }),
    }
    cleanup()
    render(<AddressInput provider={failingProvider} defaultValue={{ country: "US" }} />)
    fireEvent.change(screen.getByRole("combobox", { name: "Search address" }), { target: { value: "Lemon" } })
    await waitFor(() => expect(toast.toasts()[0]?.title).toMatch(/manual/i))
    expect(screen.getByLabelText("Street address")).toBeInTheDocument()
  })
})
