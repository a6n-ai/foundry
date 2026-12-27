// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { showError } from "../../toast"
import { type ComponentProps } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("../../toast", () => ({ showError: vi.fn(), toast: { success: vi.fn(), error: vi.fn() } }))

import { MembersScreen } from "./members"
import { filterMembers, memberFacets, memberStatus, suggestionsFor } from "./members/filters"
import { InviteDialog, InviteForm } from "./members/invite"
import type { ActionResult, InviteResult, MemberRow } from "./types"

// jsdom gaps the ui-sdk popups touch, as in resource-table.test.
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
  vi.useRealTimers()
})

type Row = MemberRow & { open: number }

const row = (id: string, name: string, over: Partial<Row> = {}): Row => ({
  id, name, email: `${name.toLowerCase()}@x.io`, role: "member", status: "active", passwordSet: true,
  lastSignIn: null, latestInvite: null, inviteLink: null, open: 0, ...over,
})

// "me" has no password, so its menu exists (Resend invite) even though Remove is hidden.
const members = [row("me", "Ann", { passwordSet: false }), row("u2", "Bo", { open: 7 })]
const roles = [{ name: "admin", builtIn: true }, { name: "member", builtIn: true }]
const errorText = (err: unknown) => `mapped:${(err as Error).message}`

function setup(over: Partial<ComponentProps<typeof MembersScreen<Row>>> = {}, fail: Partial<ComponentProps<typeof MembersScreen<Row>>["actions"]> = {}) {
  const actions = {
    invite: vi.fn(async (): Promise<InviteResult> => ({ ok: true, sent: true, inviteLink: "https://x/i" })),
    resend: vi.fn(async (): Promise<InviteResult> => ({ ok: true, sent: true, inviteLink: "https://x/i" })),
    remove: vi.fn(async (): Promise<ActionResult> => ({ ok: true })),
    changeRole: vi.fn(async (): Promise<ActionResult> => ({ ok: true })),
    ...fail,
  }
  const onChanged = vi.fn()
  const onSearch = vi.fn()
  const props = {
    members, statuses: {}, selfId: "me", roles, canChangeRoles: true, canRemove: true, search: {},
    onSearch, actions, errorText, onChanged, ...over,
  }
  const view = render(<MembersScreen<Row> {...props} />)
  const rerender = (next: Partial<typeof props>) => view.rerender(<MembersScreen<Row> {...props} {...next} />)
  return { actions: props.actions, onChanged, onSearch, rerender }
}

const type = (label: string, value: string) => fireEvent.change(screen.getByRole("textbox", { name: label }), { target: { value } })
const fillInvite = () => {
  type("Email", "Cy@x.io")
  type("Name", "Cy")
  fireEvent.click(screen.getByRole("button", { name: "Invite" }))
}
const openMenu = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name: `${name} actions` }))
  await screen.findByRole("menu")
}

describe("MembersScreen", () => {
  it("invite sends email, name, role", async () => {
    const { actions, onChanged } = setup()
    fillInvite()
    expect(await screen.findByRole("status")).toHaveTextContent("Invite sent to cy@x.io.")
    expect(actions.invite).toHaveBeenCalledWith({ email: "Cy@x.io", name: "Cy", role: "member" })
    expect(onChanged).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole("button", { name: "Done" }))
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("")
  })

  it("unsent invite shows the link and Copy link", async () => {
    const invite = vi.fn(async (): Promise<InviteResult> => ({ ok: true, sent: false, inviteLink: "https://x/link", reason: "bounce" }))
    setup({}, { invite })
    fillInvite()
    expect(await screen.findByRole("status")).toHaveTextContent("The invite to cy@x.io could not be sent. mapped:bounce Copy the link and send it another way.")
    expect(screen.getByRole("textbox", { name: "Invite link" })).toHaveValue("https://x/link")
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument()
  })

  it("a thrown invite keeps the form, shows errorText and re-enables the button", async () => {
    setup({}, { invite: vi.fn(async () => Promise.reject(new Error("net"))) })
    fillInvite()
    await waitFor(() => expect(showError).toHaveBeenCalledWith("mapped:net"))
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("Cy@x.io")
    expect(screen.getByRole("button", { name: "Invite" })).toBeEnabled()
  })

  it("a thrown remove keeps the dialog open, shows errorText and re-enables the button", async () => {
    setup({}, { remove: vi.fn(async () => Promise.reject(new Error("net"))) })
    await openMenu("Bo")
    fireEvent.click(screen.getByRole("menuitem", { name: "Remove" }))
    fireEvent.click(await screen.findByRole("button", { name: "Remove member" }))
    await waitFor(() => expect(showError).toHaveBeenCalledWith("mapped:net"))
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Remove member" })).toBeEnabled()
  })

  it("remove calls the action, with the app's description when given", async () => {
    const { actions, onChanged } = setup({ removeDescription: (m) => `${m.email} leaves.` })
    await openMenu("Bo")
    fireEvent.click(screen.getByRole("menuitem", { name: "Remove" }))
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("bo@x.io leaves.")
    fireEvent.click(screen.getByRole("button", { name: "Remove member" }))
    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce())
    expect(actions.remove).toHaveBeenCalledWith("u2")
  })

  it("remove is hidden for yourself", async () => {
    setup()
    await openMenu("Ann")
    expect(screen.getByRole("menuitem", { name: "Resend invite" })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Remove" })).not.toBeInTheDocument()
  })

  it("role is a badge without canChangeRoles", () => {
    setup({ canChangeRoles: false })
    expect(screen.queryByRole("combobox", { name: "Role for Bo" })).not.toBeInTheDocument()
    expect(screen.getAllByText("Member", { selector: "[data-slot=badge]" })).toHaveLength(2)
  })

  it("role is a select with canChangeRoles", () => {
    setup()
    expect(screen.getByRole("combobox", { name: "Role for Bo" })).toBeInTheDocument()
  })

  it("extra column and row action render", async () => {
    const onSelect = vi.fn()
    setup({
      extraColumns: [{ header: "Open inquiries", cell: (m) => `open:${m.open}` }],
      rowActions: (m) => [{ label: "Reports to", onSelect: () => onSelect(m.id) }],
    })
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["#", "Member", "Role", "Open inquiries", "Status", "Invite", "Last sign-in", "Actions"])
    expect(screen.getByText("open:7")).toBeInTheDocument()
    await openMenu("Bo")
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Reports to", "Remove"])
    fireEvent.click(screen.getByRole("menuitem", { name: "Reports to" }))
    expect(onSelect).toHaveBeenCalledWith("u2")
  })

  it("empty states: none yet, app copy, and no match", () => {
    const { rerender } = setup({ members: [] })
    expect(screen.getByText("Invite someone above to add them to the team.")).toBeInTheDocument()
    rerender({ emptyDescription: "Share inquiries." })
    expect(screen.getByText("Share inquiries.")).toBeInTheDocument()
    rerender({ search: { q: "zz" } })
    expect(screen.getByText("No members match")).toBeInTheDocument()
  })

  it("search text is pushed trimmed after a pause, and follows the search prop", () => {
    vi.useFakeTimers()
    const { onSearch, rerender } = setup({ search: { role: "member" } })
    const box = screen.getByRole("searchbox", { name: "Search name or email" })
    fireEvent.change(box, { target: { value: "bo " } })
    act(() => void vi.advanceTimersByTime(299))
    expect(onSearch).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(onSearch).toHaveBeenCalledExactlyOnceWith({ role: "member", q: "bo" })
    rerender({ search: { role: "member", q: "bo" } })
    expect(box).toHaveValue("bo ")
    expect(screen.queryByText("ann@x.io")).not.toBeInTheDocument()
    rerender({ search: {} })
    act(() => void vi.advanceTimersByTime(1000))
    expect(box).toHaveValue("")
    expect(onSearch).toHaveBeenCalledOnce()
  })
})

describe("member filters", () => {
  const m = (name: string, role: string, status: string, passwordSet: boolean) => ({ name, email: `${name.toLowerCase()}@x.io`, role, status, passwordSet })
  const rows = [m("Ann", "admin", "active", true), m("Bo", "member", "active", false), m("Cy", "member", "removed", true)]

  it("status: removed beats everything, an active member without a password is invited", () => {
    expect(rows.map(memberStatus)).toEqual(["active", "invited", "removed"])
  })

  it("filters by role, status and search text together", () => {
    expect(filterMembers(rows, { role: "member" }).map((r) => r.name)).toEqual(["Bo", "Cy"])
    expect(filterMembers(rows, { status: "invited" }).map((r) => r.name)).toEqual(["Bo"])
    expect(filterMembers(rows, { q: "  AN " }).map((r) => r.name)).toEqual(["Ann"])
    expect(filterMembers(rows, { role: "member", q: "cy@" }).map((r) => r.name)).toEqual(["Cy"])
  })

  it("one suggestion per unfiltered facet, the preferred option first", () => {
    const facets = memberFacets(["owner", "member"])
    expect(suggestionsFor(facets, {}).map((s) => [s.key, s.value])).toEqual([["role", "owner"], ["status", "active"]])
    expect(suggestionsFor(facets, { role: "member" }, { status: "invited" }).map((s) => [s.key, s.value])).toEqual([["status", "invited"]])
  })
})

it("a thrown invite keeps InviteDialog open, shows errorText and re-enables the button", async () => {
  const onOpenChange = vi.fn()
  const invite = vi.fn(async () => Promise.reject(new Error("net")))
  render(<InviteDialog open onOpenChange={onOpenChange} roles={roles} invite={invite} errorText={errorText} onChanged={vi.fn()} />)
  type("Email", "cy@x.io")
  type("Name", "Cy")
  fireEvent.click(screen.getByRole("button", { name: "Send invite" }))
  await waitFor(() => expect(showError).toHaveBeenCalledWith("mapped:net"))
  expect(screen.getByRole("dialog")).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Send invite" })).toBeEnabled()
  expect(onOpenChange).not.toHaveBeenCalled()
})

// The members page shows the inline form while the "Invite member" dialog can open over it.
it("two invite forms on one page share no id, and every label points at its own field", () => {
  const props = { done: () => {}, roles: [], invite: vi.fn(), errorText, onChanged: () => {} }
  const html = render(
    <>
      <InviteForm {...props} inline />
      <InviteForm {...props} />
    </>,
  ).container.innerHTML
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
  const targets = [...html.matchAll(/<label[^>]*\sfor="([^"]+)"/g)].map((m) => m[1])
  expect(new Set(ids).size).toBe(ids.length)
  expect(targets).toHaveLength(4)
  expect(new Set(targets).size).toBe(4)
  for (const target of targets) expect(ids).toContain(target)
})

describe("MembersScreen for apps with their own rules", () => {
  it("shows a row that is not manageable as text with no Remove", () => {
    setup({ manageable: (m) => m.id !== "u2", members: [members[0]!, row("u2", "Bo", { role: "owner" })] })
    expect(screen.queryByRole("combobox", { name: "Role for Bo" })).toBeNull()
    expect(screen.queryByRole("button", { name: /actions for bo/i })).toBeNull()
    expect(screen.getByText("Owner")).toBeInTheDocument()
  })

  it("drops the Invite and Last sign-in headers when columns are off", () => {
    setup({ columns: { invite: false, lastSignIn: false } })
    expect(screen.queryByRole("columnheader", { name: "Invite" })).toBeNull()
    expect(screen.queryByRole("columnheader", { name: "Last sign-in" })).toBeNull()
    expect(screen.getByRole("columnheader", { name: "Status" })).toBeInTheDocument()
  })

  it("sends an empty name and shows the app's footer when askName is off", async () => {
    const { actions } = setup({ askName: false, inviteFooter: "Ask an owner to change roles." })
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull()
    expect(screen.getByText("Ask an owner to change roles.")).toBeInTheDocument()
    type("Email", "cy@x.io")
    fireEvent.click(screen.getByRole("button", { name: "Invite" }))
    await waitFor(() => expect(actions.invite).toHaveBeenCalledWith({ email: "cy@x.io", name: "", role: "member" }))
  })

  it("preselects defaultRole", async () => {
    const { actions } = setup({ askName: false, defaultRole: "admin" })
    type("Email", "cy@x.io")
    fireEvent.click(screen.getByRole("button", { name: "Invite" }))
    await waitFor(() => expect(actions.invite).toHaveBeenCalledWith({ email: "cy@x.io", name: "", role: "admin" }))
  })
})
