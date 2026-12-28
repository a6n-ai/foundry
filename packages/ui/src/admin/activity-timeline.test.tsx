// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { ActivityTimeline, type ActivityItem } from "./activity-timeline"

afterEach(cleanup)

// 28 Dec 2026, 12:00 UTC.
const NOW = Date.UTC(2026, 11, 28, 12)
const HOUR = 3_600_000
const item = (over: Partial<ActivityItem> & { id: string }): ActivityItem => ({
  type: "note",
  title: over.id,
  createdAt: NOW - HOUR,
  actor: { label: "Asha", kind: "staff" },
  ...over,
})
const filters = [
  { key: "all", label: "All", types: null },
  { key: "calls", label: "Calls", types: ["call"] },
]
const view = (items: ActivityItem[], props: Partial<Parameters<typeof ActivityTimeline>[0]> = {}) =>
  render(<ActivityTimeline items={items} filters={filters} now={NOW} timeZone="Asia/Dubai" {...props} />)

describe("ActivityTimeline", () => {
  it("lists newest first, with who did it, the note, the outcome and the follow-up", () => {
    view([
      item({ id: "Older", createdAt: NOW - 2 * HOUR }),
      item({ id: "Newer", note: "Wants lunch", outcome: "Answered", nextFollowUpAt: NOW + 24 * HOUR }),
    ])
    const titles = screen.getAllByRole("listitem").map((li) => li.textContent)
    expect(titles[0]).toContain("Newer")
    expect(titles[1]).toContain("Older")
    expect(titles[0]).toContain("Asha")
    expect(titles[0]).toContain("Staff")
    expect(screen.getByText("Wants lunch")).toBeInTheDocument()
    expect(screen.getByText("Answered")).toBeInTheDocument()
    expect(screen.getByText("Follow-up 29 Dec 2026")).toBeInTheDocument()
  })

  it("filters by type and says when nothing matches", () => {
    view([item({ id: "A note" })])
    fireEvent.click(screen.getByRole("button", { name: "Calls" }))
    expect(screen.queryByText("A note")).not.toBeInTheDocument()
    expect(screen.getByText("Nothing matches this filter.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Calls" })).toHaveAttribute("aria-pressed", "true")
  })

  it("shows the empty action when there is nothing at all", () => {
    view([], { emptyAction: <button>Add note</button> })
    expect(screen.getByText("No activity yet")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Add note" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "All" })).not.toBeInTheDocument()
  })

  it("grouped: days in the given time zone, system events folded away", () => {
    view(
      [
        item({ id: "Just now" }),
        item({ id: "Sync", system: true, actor: { label: "System", kind: "system" } }),
        // 27 Dec 21:00 UTC is already 28 Dec in Dubai.
        item({ id: "Late", createdAt: Date.UTC(2026, 11, 27, 21) }),
        item({ id: "Before", createdAt: NOW - 24 * HOUR }),
      ],
      { grouped: true },
    )
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual(["Today", "Yesterday"])
    expect(screen.queryByText("Sync")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "1 system event" }))
    expect(screen.getByText("Sync")).toBeInTheDocument()
  })
})
