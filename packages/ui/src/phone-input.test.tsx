// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, expect, it, vi } from "vitest"
import { PhoneInput } from "./phone-input"

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
  Element.prototype.getAnimations = () => []
  Element.prototype.scrollIntoView = function () {}
  Element.prototype.checkVisibility = () => true
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList
  document.elementFromPoint = () => null
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})
afterEach(cleanup)

// Enter takes the first match, so the first match has to be the country that was meant.
it.each([
  ["india", "IN"],
  ["+91", "IN"],
  ["uae", "AE"],
  ["uk", "GB"],
  ["usa", "US"],
  ["+44", "GB"],
  ["+1", "US"],
])("picks the meant country for %s", async (query, country) => {
  const onCountryChange = vi.fn()
  render(<PhoneInput defaultCountry="FR" onCountryChange={onCountryChange} />)
  await act(async () => {
    fireEvent.click(screen.getByRole("button"))
  })
  const search = screen.getByPlaceholderText("Search country...")
  await act(async () => {
    fireEvent.change(search, { target: { value: query } })
  })
  await act(async () => {
    fireEvent.keyDown(search, { key: "Enter" })
  })
  expect(onCountryChange).toHaveBeenLastCalledWith(country)
})

it("opens on the full list again after a search", async () => {
  render(<PhoneInput defaultCountry="AE" />)
  const open = () => act(async () => void fireEvent.click(screen.getAllByRole("button")[0]))
  const search = () => screen.getByPlaceholderText("Search country...") as HTMLInputElement
  await open()
  await act(async () => void fireEvent.change(search(), { target: { value: "india" } }))
  await act(async () => void fireEvent.keyDown(search(), { key: "Enter" }))
  await open()
  if (!screen.queryByPlaceholderText("Search country...")) await open()
  expect(search().value).toBe("")
})
