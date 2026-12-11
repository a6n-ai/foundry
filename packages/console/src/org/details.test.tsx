// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@foundry/ui/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { toast } from "@foundry/ui/toast"
import { DetailsScreen, type DetailField } from "./details"
import type { ActionResult } from "./types"

afterEach(cleanup)

const fields: DetailField[] = [
  { key: "name", label: "Name", maxLength: 80, required: true },
  { key: "phone", label: "Phone", type: "tel", maxLength: 30 },
]

function setup({ canEdit = true, onSave = vi.fn(async (): Promise<ActionResult> => ({ ok: true })) } = {}) {
  const onChanged = vi.fn()
  render(
    <DetailsScreen
      fields={fields}
      values={{ name: "Acme", extra: "kept" }}
      canEdit={canEdit}
      onSave={onSave}
      onChanged={onChanged}
      errorText={(err) => `mapped:${(err as Error).message}`}
    />,
  )
  const input = (label: string) => screen.getByRole("textbox", { name: label })
  const type = (label: string, value: string) => fireEvent.change(input(label), { target: { value } })
  const save = () => screen.getByRole("button", { name: "Save" })
  return { onSave, onChanged, input, type, save }
}

describe("DetailsScreen", () => {
  it("details disables Save until dirty", async () => {
    const { onSave, onChanged, type, save } = setup()
    expect(save()).toBeDisabled()
    expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument()
    type("Name", "Acme ")
    expect(save()).toBeDisabled()
    type("Name", " ")
    expect(save()).toBeDisabled()
    type("Name", "Acme")
    type("Phone", "123")
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument()
    fireEvent.click(save())
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce())
    expect(onSave).toHaveBeenCalledWith({ name: "Acme", phone: "123", extra: "kept" })
  })

  it("details is read-only without canEdit", () => {
    const { input } = setup({ canEdit: false })
    expect(input("Name")).toHaveAttribute("readonly")
    expect(input("Phone")).toHaveAttribute("readonly")
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument()
    expect(screen.getByText("Only owners and admins can change these details.")).toBeInTheDocument()
  })

  it("refusal shows errorText and keeps input", async () => {
    const { onChanged, input, type, save } = setup({ onSave: vi.fn(async (): Promise<ActionResult> => ({ ok: false, code: "nope" })) })
    type("Name", "Other")
    fireEvent.click(save())
    expect(await screen.findByRole("alert")).toHaveTextContent("mapped:nope")
    expect(input("Name")).toHaveValue("Other")
    expect(onChanged).not.toHaveBeenCalled()
  })

  it("thrown error re-enables Save", async () => {
    const { type, save } = setup({ onSave: vi.fn(async (): Promise<ActionResult> => Promise.reject(new Error("net"))) })
    type("Name", "Other")
    fireEvent.click(save())
    expect(await screen.findByRole("alert")).toHaveTextContent("mapped:net")
    expect(save()).toBeEnabled()
  })

  it("is titled Business details", () => {
    setup()
    expect(screen.getByText("Business details")).toBeInTheDocument()
  })

  it("shows the app's description, and its hint until there are unsaved changes", () => {
    const props = { fields, values: { name: "Acme" }, canEdit: true, onSave: vi.fn(), onChanged: vi.fn(), errorText: String }
    render(<DetailsScreen {...props} description="Seen in the sidebar." hint="Keep it short." />)
    expect(screen.getByText("Seen in the sidebar.")).toBeInTheDocument()
    expect(screen.getByText("Keep it short.")).toBeInTheDocument()
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Other" } })
    expect(screen.queryByText("Keep it short.")).not.toBeInTheDocument()
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument()
  })

  it("keeps the draft when the same values come again, and takes new saved values", () => {
    const props = { fields, canEdit: true, onSave: vi.fn(), onChanged: vi.fn(), errorText: String }
    const { rerender } = render(<DetailsScreen {...props} values={{ name: "Acme" }} />)
    const name = screen.getByRole("textbox", { name: "Name" })
    fireEvent.change(name, { target: { value: "Acme   Ltd" } })
    rerender(<DetailsScreen {...props} values={{ name: "Acme" }} />)
    expect(name).toHaveValue("Acme   Ltd")
    rerender(<DetailsScreen {...props} values={{ name: "Acme Ltd" }} />)
    expect(name).toHaveValue("Acme Ltd")
    expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument()
  })

  it("takes the app's own copy for the card, the button, the toast and the read-only line", async () => {
    const copy = { title: "Organisation name", saveLabel: "Save name", savedMessage: "Organisation renamed", readOnlyHint: "Only owners and admins can rename the organisation." }
    const props = { ...copy, fields, values: { name: "Acme" }, onChanged: vi.fn(), errorText: String }
    const onSave = vi.fn(async (): Promise<ActionResult> => ({ ok: true }))
    const { rerender } = render(<DetailsScreen {...props} canEdit onSave={onSave} savedDescription={(v) => v.name!.trim()} />)
    expect(screen.getByText("Organisation name")).toBeInTheDocument()
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: " Other " } })
    fireEvent.click(screen.getByRole("button", { name: "Save name" }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Organisation renamed", { description: "Other" }))
    rerender(<DetailsScreen {...props} canEdit={false} onSave={onSave} />)
    expect(screen.getByText(copy.readOnlyHint)).toBeInTheDocument()
  })
})
