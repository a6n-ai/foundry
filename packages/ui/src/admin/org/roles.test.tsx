// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { showError, toast } from "../../toast"
import { type ComponentProps } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("../../toast", () => ({ showError: vi.fn(), toast: { success: vi.fn(), error: vi.fn() } }))

import { RolesScreen } from "./roles"
import type { ActionResult } from "./types"

// jsdom gaps the ui-sdk popups touch, as in members.test.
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
  document.head.append(Object.assign(document.createElement("style"), { textContent: "[popover][data-open] { display: block !important }" }))
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const groups = [
  { resource: "member", label: "Members", actions: [{ permission: "member:create", label: "Invite" }, { permission: "member:delete", label: "Remove" }] },
]
const roles = [
  { name: "admin", builtIn: true, permissions: ["member:create", "member:delete"], memberCount: 2 },
  { name: "chef", builtIn: false, permissions: ["member:create"], memberCount: 1 },
]
const errorText = (err: unknown) => `mapped:${(err as Error).message}`

function setup(over: Partial<ComponentProps<typeof RolesScreen>> = {}, fail: Partial<ComponentProps<typeof RolesScreen>["actions"]> = {}) {
  const actions = {
    create: vi.fn(async (): Promise<ActionResult> => ({ ok: true })),
    update: vi.fn(async (): Promise<ActionResult> => ({ ok: true })),
    remove: vi.fn(async (): Promise<ActionResult> => ({ ok: true })),
    ...fail,
  }
  const onChanged = vi.fn()
  render(
    <RolesScreen
      roles={roles} groups={groups} mine={["member:create"]} canCreate canUpdate canDelete
      actions={actions} errorText={errorText} onChanged={onChanged} {...over}
    />,
  )
  return { actions, onChanged }
}

const openCreate = () => fireEvent.click(screen.getByRole("button", { name: "Create role" }))
const submitButton = () => screen.getAllByRole("button", { name: "Create role" }).at(-1)!
const fillCreate = (name: string) => {
  openCreate()
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: name } })
  fireEvent.click(screen.getByRole("checkbox", { name: "Invite" }))
  fireEvent.click(submitButton())
}
const openMenu = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Actions for chef" }))
  await screen.findByRole("menu")
}

describe("RolesScreen", () => {
  it("built-in role has no menu", () => {
    setup()
    expect(screen.queryByRole("button", { name: "Actions for admin" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Actions for chef" })).toBeInTheDocument()
    expect(screen.getByText("2 permissions · 2 members")).toBeInTheDocument()
    expect(screen.getByText("1 permission · 1 member")).toBeInTheDocument()
  })


  it("controls the viewer lacks are absent", async () => {
    setup({ canCreate: false, canUpdate: false })
    expect(screen.queryByRole("button", { name: "Create role" })).not.toBeInTheDocument()
    await openMenu()
    expect(screen.queryByRole("menuitem", { name: "Edit role" })).not.toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Delete role" })).toBeInTheDocument()
  })

  it("permission the viewer lacks is disabled", () => {
    setup()
    openCreate()
    expect(screen.getByRole("checkbox", { name: "Remove" })).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByRole("checkbox", { name: "Invite" })).not.toHaveAttribute("aria-disabled", "true")
  })

  it("create lowercases and trims the name", async () => {
    const { actions, onChanged } = setup()
    fillCreate("  Sales-Lead ")
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce())
    expect(actions.create).toHaveBeenCalledWith({ name: "sales-lead", permissions: ["member:create"] })
    expect(toast.success).toHaveBeenCalledWith("Role sales-lead created")
    expect(screen.queryByRole("textbox", { name: "Name" })).not.toBeInTheDocument()
  })

  it("a thrown create keeps the dialog, shows errorText and re-enables the button", async () => {
    setup({}, { create: vi.fn(async () => Promise.reject(new Error("net"))) })
    fillCreate("sales")
    await waitFor(() => expect(showError).toHaveBeenCalledWith("mapped:net"))
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("sales")
    await waitFor(() => expect(submitButton()).toBeEnabled())
  })

  it("edit saves the role's own name and ticks", async () => {
    const { actions } = setup()
    await openMenu()
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit role" }))
    fireEvent.click(await screen.findByRole("button", { name: "Save role" }))
    await waitFor(() => expect(actions.update).toHaveBeenCalledWith({ name: "chef", permissions: ["member:create"] }))
  })

  it("role_in_use shows errorText", async () => {
    const { onChanged } = setup({}, { remove: vi.fn(async (): Promise<ActionResult> => ({ ok: false, code: "role_in_use" })) })
    await openMenu()
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete role" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("mapped:role_in_use"))
    expect(onChanged).not.toHaveBeenCalled()
  })
})

describe("RolesScreen read-only view", () => {
  it("lists each role's action labels by group", () => {
    setup({
      showPermissions: true,
      groups: [{ resource: "stop", label: "Stops", actions: [{ permission: "stop:read", label: "See stops" }, { permission: "stop:create", label: "Add stops" }] }],
      roles: [{ name: "driver", builtIn: true, permissions: ["stop:read"], memberCount: 0 }],
    })
    expect(screen.getByText("Stops: See stops")).toBeInTheDocument()
    expect(screen.queryByText(/Add stops/)).toBeNull()
  })

  it("replaces the description and footer", () => {
    setup({ description: "What each role can do in this workspace.", footer: "Change it under Members." })
    expect(screen.getByText("What each role can do in this workspace.")).toBeInTheDocument()
    expect(screen.getByText("Change it under Members.")).toBeInTheDocument()
  })
})
