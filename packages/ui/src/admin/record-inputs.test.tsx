// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { PhoneIcon } from "lucide-react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { FollowUpPicker, followUpAt } from "./follow-up-picker"
import { ReasonDialog } from "./reason-dialog"
import { StatusTiles } from "./status-tiles"

afterEach(cleanup)

// 28 Dec 2026, 21:00 UTC: already the 29th in Dubai (UTC+4).
const NOW = Date.UTC(2026, 11, 28, 21)

describe("FollowUpPicker", () => {
  it("counts days in the time zone and lands at 10 in the morning", () => {
    expect(followUpAt("tomorrow", NOW, "Asia/Dubai")).toBe(Date.UTC(2026, 11, 30, 6))
    expect(followUpAt("3d", NOW, "Asia/Dubai")).toBe(Date.UTC(2027, 0, 1, 6))
    expect(followUpAt("1w", NOW, "Asia/Dubai")).toBe(Date.UTC(2027, 0, 5, 6))
  })

  it("picks, unpicks and takes an exact date", () => {
    const onChange = vi.fn()
    const view = render(<FollowUpPicker timeZone="Asia/Dubai" now={NOW} value={null} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Tomorrow" }))
    expect(onChange).toHaveBeenLastCalledWith({ key: "tomorrow", at: Date.UTC(2026, 11, 30, 6) })
    view.rerender(<FollowUpPicker timeZone="Asia/Dubai" now={NOW} value={{ key: "tomorrow", at: 1 }} onChange={onChange} />)
    expect(screen.getByRole("button", { name: "Tomorrow" })).toHaveAttribute("aria-pressed", "true")
    fireEvent.click(screen.getByRole("button", { name: "Tomorrow" }))
    expect(onChange).toHaveBeenLastCalledWith(null)
    fireEvent.change(screen.getByLabelText("Pick follow-up date"), { target: { value: "2027-01-10" } })
    expect(onChange).toHaveBeenLastCalledWith({ key: "date", iso: "2027-01-10", at: Date.UTC(2027, 0, 10, 6) })
  })
})

// The dialog is a popover, which jsdom counts as hidden: hence `hidden: true`.
describe("ReasonDialog", () => {
  it("needs a reason, then saves it with the trimmed note", () => {
    const onSave = vi.fn()
    render(<ReasonDialog open onOpenChange={() => {}} title="Mark lost" confirmLabel="Mark lost" reasons={[{ value: "price", label: "Price" }]} onSave={onSave} />)
    const confirm = screen.getByRole("button", { name: "Mark lost", hidden: true })
    expect(confirm).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "Price", hidden: true }))
    fireEvent.change(screen.getByRole("textbox", { hidden: true }), { target: { value: "  too dear  " } })
    fireEvent.click(confirm)
    expect(onSave).toHaveBeenCalledWith("price", "too dear")
  })
})

describe("StatusTiles", () => {
  it("groups the statuses, marks the current one and reports a pick", () => {
    const onPick = vi.fn()
    render(
      <StatusTiles
        current="new"
        onPick={onPick}
        groups={[{ label: "Lead", options: [{ value: "new", label: "New", icon: PhoneIcon }, { value: "responded", label: "Responded", icon: PhoneIcon }] }]}
      />,
    )
    expect(screen.getByRole("group", { name: "Lead" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "New" })).toHaveAttribute("aria-pressed", "true")
    fireEvent.click(screen.getByRole("button", { name: "Responded" }))
    expect(onPick).toHaveBeenCalledWith("responded")
  })
})
