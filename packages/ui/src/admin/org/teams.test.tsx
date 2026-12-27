// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { showError, toast } from "../../toast"
import { type ComponentProps } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("../../toast", () => ({ showError: vi.fn(), toast: { success: vi.fn(), error: vi.fn() } }))

import { TeamsScreen } from "./teams"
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

const teams = [{ id: "t1", name: "Kitchen", members: [{ userId: "u1", name: "Ann" }] }]
const people = [{ id: "u1", name: "Ann" }, { id: "u2", name: "Bo" }]
const errorText = (err: unknown) => `mapped:${(err as Error).message}`
const ok = async (): Promise<ActionResult> => ({ ok: true })

type Props = ComponentProps<typeof TeamsScreen>

function setup(over: Partial<Props> = {}, fail: Partial<Props["actions"]> = {}) {
  const actions = { create: vi.fn(ok), rename: vi.fn(ok), remove: vi.fn(ok), addMember: vi.fn(ok), removeMember: vi.fn(ok), ...fail }
  const onChanged = vi.fn()
  render(<TeamsScreen teams={teams} people={people} canCreate canDelete actions={actions} errorText={errorText} onChanged={onChanged} {...over} />)
  return { actions, onChanged }
}

const choose = async (item: string) => {
  fireEvent.click(screen.getByRole("button", { name: "Actions for Kitchen" }))
  fireEvent.click(await screen.findByRole("menuitem", { name: item }))
}
const submitButton = () => screen.getAllByRole("button", { name: "Create team" }).at(-1)!
const fillCreate = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name: "Create team" }))
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: name } })
  fireEvent.click(submitButton())
}

describe("TeamsScreen", () => {
  it("lists each team with its people and the count", () => {
    setup()
    expect(screen.getByText("Kitchen")).toBeInTheDocument()
    expect(screen.getByText("Ann")).toBeInTheDocument()
    expect(screen.getByText("1 team")).toBeInTheDocument()
  })

  it("create sends the name", async () => {
    const { actions, onChanged } = setup()
    fillCreate("Drivers")
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce())
    expect(actions.create).toHaveBeenCalledWith("Drivers")
    expect(toast.success).toHaveBeenCalledWith("Team Drivers created")
    expect(screen.queryByRole("textbox", { name: "Name" })).not.toBeInTheDocument()
  })

  it("a thrown create keeps the dialog, shows errorText and re-enables the button", async () => {
    setup({}, { create: vi.fn(async () => Promise.reject(new Error("net"))) })
    fillCreate("Drivers")
    await waitFor(() => expect(showError).toHaveBeenCalledWith("mapped:net"))
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Drivers")
    await waitFor(() => expect(submitButton()).toBeEnabled())
  })

  it("rename sends the id and the new name", async () => {
    const { actions } = setup()
    await choose("Rename team")
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Cooks" } })
    fireEvent.click(screen.getByRole("button", { name: "Save name" }))
    await waitFor(() => expect(actions.rename).toHaveBeenCalledWith("t1", "Cooks"))
    expect(toast.success).toHaveBeenCalledWith("Team renamed")
  })

  it("ticking a person calls addMember, unticking removeMember", async () => {
    const { actions, onChanged } = setup()
    await choose("Manage members")
    fireEvent.click(screen.getByRole("checkbox", { name: "Bo" }))
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Bo" })).toBeChecked())
    expect(actions.addMember).toHaveBeenCalledWith("t1", "u2")
    fireEvent.click(screen.getByRole("checkbox", { name: "Ann" }))
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Ann" })).not.toBeChecked())
    expect(actions.removeMember).toHaveBeenCalledWith("t1", "u1")
    expect(onChanged).toHaveBeenCalledTimes(2)
    expect(toast.success).not.toHaveBeenCalled()
  })

  it.each([
    ["refused tick stays unticked", async (): Promise<ActionResult> => ({ ok: false, code: "nope" })],
    ["thrown tick stays unticked", async (): Promise<ActionResult> => Promise.reject(new Error("nope"))],
  ])("%s", async (_, addMember) => {
    const { onChanged } = setup({}, { addMember: vi.fn(addMember) })
    await choose("Manage members")
    fireEvent.click(screen.getByRole("checkbox", { name: "Bo" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("mapped:nope"))
    expect(screen.getByRole("checkbox", { name: "Bo" })).not.toBeChecked()
    expect(onChanged).not.toHaveBeenCalled()
  })

  it("delete removes the team", async () => {
    const { actions, onChanged } = setup()
    await choose("Delete team")
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce())
    expect(actions.remove).toHaveBeenCalledWith("t1")
    expect(toast.success).toHaveBeenCalledWith("Team Kitchen deleted")
  })

  it("create is hidden without canCreate", () => {
    setup({ canCreate: false })
    expect(screen.queryByRole("button", { name: "Create team" })).not.toBeInTheDocument()
  })

  it("delete is hidden without canDelete", async () => {
    setup({ canDelete: false })
    fireEvent.click(screen.getByRole("button", { name: "Actions for Kitchen" }))
    await screen.findByRole("menu")
    expect(screen.getByRole("menuitem", { name: "Manage members" })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Delete team" })).not.toBeInTheDocument()
  })
})

describe("TeamsScreen locked team", () => {
  it("has no actions menu and says why", () => {
    render(
      <TeamsScreen
        teams={[...teams, { id: "t2", name: "Drivers", members: [], locked: true }]}
        people={people}
        canCreate
        canDelete
        actions={{ create: ok, rename: ok, remove: ok, addMember: ok, removeMember: ok }}
        errorText={errorText}
        onChanged={() => {}}
      />,
    )
    expect(screen.getByRole("button", { name: "Actions for Kitchen" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Actions for Drivers" })).toBeNull()
    expect(screen.getByText("Managed by roles")).toBeInTheDocument()
  })
})
