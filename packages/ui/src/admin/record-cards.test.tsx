// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { DeliveryCalendar } from "./delivery-calendar"
import { DeliveryStatusCard } from "./delivery-status-card"
import { PaymentClaimCard } from "./payment-claim-card"
import { ConsoleRouterProvider } from "./router"
import { createMemoryConsoleRouter } from "./testing"
import { WorkQueue } from "./work-queue"

// jsdom has no Web Animations; a closing dialog asks for them.
Element.prototype.getAnimations = () => []
afterEach(cleanup)

// Dialogs are popovers, which jsdom counts as hidden.
const hidden = (name: string) => screen.getByRole("button", { name, hidden: true })

describe("WorkQueue", () => {
  const view = (props: Partial<Parameters<typeof WorkQueue>[0]> = {}) =>
    render(
      <ConsoleRouterProvider router={createMemoryConsoleRouter({ pathname: "/" })}>
        <WorkQueue title="Next leads" items={[]} empty="No leads due." {...props} />
      </ConsoleRouterProvider>,
    )

  it("shows each item with its link, reason, status and actions", () => {
    view({
      meta: "2 to act on",
      items: [{ key: "1", name: "Asha Rao", to: "/leads/1", reason: "Overdue", status: "New", actions: <button>Call</button> }],
    })
    expect(screen.getByRole("heading", { name: "Next leads" })).toBeInTheDocument()
    expect(screen.getByText("2 to act on")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Asha Rao" })).toHaveAttribute("href", "/leads/1")
    expect(screen.getByText("Overdue")).toBeInTheDocument()
    expect(screen.getByText("New")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Call" })).toBeInTheDocument()
  })

  it("shows the empty text, or the error instead of anything else", () => {
    view()
    expect(screen.getByText("No leads due.")).toBeInTheDocument()
    cleanup()
    view({ error: "Could not load." })
    expect(screen.getByText("Could not load.")).toBeInTheDocument()
    expect(screen.queryByText("No leads due.")).not.toBeInTheDocument()
  })
})

describe("DeliveryStatusCard", () => {
  const actions = () => ({ onDelivered: vi.fn(async () => {}), onNotDelivered: vi.fn(async () => {}), onUndo: vi.fn(async () => {}) })

  it("offers Delivered or Not delivered once a day is waiting", async () => {
    const on = actions()
    render(<DeliveryStatusCard state="awaiting" {...on} />)
    expect(screen.getByText("Awaiting confirmation")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Mark delivered" }))
    await waitFor(() => expect(on.onDelivered).toHaveBeenCalled())
    fireEvent.click(screen.getByRole("button", { name: "Mark not delivered…" }))
    expect(on.onNotDelivered).not.toHaveBeenCalled()
    fireEvent.click(hidden("Mark not delivered"))
    await waitFor(() => expect(on.onNotDelivered).toHaveBeenCalled())
  })

  it("can undo a delivered day, and shows no buttons for a day still ahead", () => {
    const on = actions()
    render(<DeliveryStatusCard state="delivered" {...on} />)
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument()
    cleanup()
    render(<DeliveryStatusCard state="upcoming" {...on}><button>Pause</button></DeliveryStatusCard>)
    expect(screen.queryByRole("button", { name: "Mark delivered" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()
  })

  it("shows only the state when the viewer may not change it", () => {
    render(<DeliveryStatusCard state="awaiting" />)
    expect(screen.getByText("Awaiting confirmation")).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })
})

describe("DeliveryCalendar", () => {
  const days = { "2026-12-30": { label: "Scheduled" }, "2027-01-04": { label: "Paused", tone: "warn" as const } }

  it("shows the focused month, picks a delivery day and jumps to the last one", () => {
    const onSelect = vi.fn()
    render(<DeliveryCalendar days={days} selected="2026-12-30" onSelect={onSelect} />)
    expect(screen.getByText("December 2026")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "30 Dec, Scheduled" })).toHaveAttribute("aria-pressed", "true")
    fireEvent.click(screen.getByRole("button", { name: "Last delivery" }))
    expect(onSelect).toHaveBeenLastCalledWith("2027-01-04")
    expect(screen.getByText("January 2027")).toBeInTheDocument()
  })

  it("moves by month and lists only the delivery days", () => {
    render(<DeliveryCalendar days={days} selected="2026-12-30" onSelect={() => {}} />)
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    expect(screen.getByText("January 2027")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Delivery days" }))
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
  })
})

describe("DeliveryCalendar with deliveries counted", () => {
  const days = {
    "2026-12-30": [{ label: "Delivered", color: "#16a34a", units: 2 }],
    "2026-12-31": { label: "Scheduled" },
    "2027-01-04": [{ label: "Paused" }, { label: "Scheduled", units: 1 }],
  }
  const unitLabel = (n: number) => `${n} ${n === 1 ? "meal" : "meals"}`

  it("counts what arrives, shows every status on a day, and explains itself", () => {
    render(<DeliveryCalendar days={days} selected={null} defaultMonth="2026-12" onSelect={() => {}} unitLabel={unitLabel} note="Truck days bring food." />)
    expect(screen.getByRole("button", { name: "30 Dec, Delivered, 2 meals" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "4 Jan, Paused, Scheduled, 1 meal" })).toBeInTheDocument()
    expect(screen.getByText("Truck days bring food.")).toBeInTheDocument()
  })

  it("lists only the days something arrives, grouped by month", () => {
    render(<DeliveryCalendar days={days} selected={null} defaultMonth="2026-12" onSelect={() => {}} unitLabel={unitLabel} />)
    fireEvent.click(screen.getByRole("button", { name: "Delivery days" }))
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
    expect(screen.getByRole("heading", { name: "January 2027 · 1 delivery" })).toBeInTheDocument()
  })

  it("can pick a day with nothing on it, and takes a different last day", () => {
    const onSelect = vi.fn()
    render(<DeliveryCalendar days={days} selected={null} defaultMonth="2026-12" onSelect={onSelect} anyDay lastDay="2026-12-31" />)
    fireEvent.click(screen.getByRole("button", { name: "15 Dec" }))
    expect(onSelect).toHaveBeenLastCalledWith("2026-12-15")
    fireEvent.click(screen.getByRole("button", { name: "Last delivery" }))
    expect(onSelect).toHaveBeenLastCalledWith("2026-12-31")
  })
})

describe("PaymentClaimCard", () => {
  it("shows the claim and approves it", async () => {
    const onApprove = vi.fn(async () => {})
    render(<PaymentClaimCard amount="AED 90" status={{ label: "To verify", variant: "amber" }} rows={[["Reference", "AB12"]]} proof={{ src: "/p.png", name: "Proof" }} onApprove={onApprove} />)
    expect(screen.getByText("AED 90")).toBeInTheDocument()
    expect(screen.getByText("AB12")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "Proof" })).toHaveAttribute("src", "/p.png")
    fireEvent.click(screen.getByRole("button", { name: "Approve" }))
    await waitFor(() => expect(onApprove).toHaveBeenCalled())
  })

  it("needs a reason to reject", async () => {
    const onReject = vi.fn(async () => {})
    render(<PaymentClaimCard amount="AED 90" noProof="No screenshot uploaded." onReject={onReject} />)
    expect(screen.getByText("No screenshot uploaded.")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Reject…" }))
    expect(screen.getByRole("button", { name: "Confirm reject" })).toBeDisabled()
    fireEvent.change(screen.getByRole("textbox", { name: "Reason" }), { target: { value: " Wrong amount " } })
    fireEvent.click(screen.getByRole("button", { name: "Confirm reject" }))
    await waitFor(() => expect(onReject).toHaveBeenCalledWith("Wrong amount"))
  })
})
