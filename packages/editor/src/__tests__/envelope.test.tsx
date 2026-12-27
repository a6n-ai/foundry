// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Envelope } from "../app/envelope"
import type { EditorOptions, EmailValue, ShowTarget } from "../protocol"
import { defaultTheme } from "../theme"

const blank: EmailValue = { subject: "", previewText: "", content: { v: 1, surface: "email", mode: "visual", theme: defaultTheme, blocks: [] } }
const options: EditorOptions = { surface: "email", variables: [], from: "hello@example.com", canSetReplyTo: true }

function Host({ start = blank, show = null, readOnly = false, given = options }: { start?: EmailValue; show?: ShowTarget | null; readOnly?: boolean; given?: EditorOptions }) {
  const [value, setValue] = useState(start)
  return <Envelope value={value} options={given} readOnly={readOnly} show={show} update={(next) => setValue({ ...value, ...next })} />
}
const field = (name: string) => screen.queryByLabelText(name) as HTMLInputElement | null

afterEach(cleanup)

describe("the rows above the email", () => {
  it("opens Reply-To and Preview text on click, ready to type", () => {
    render(<Host />)
    expect(field("Reply-To")).toBeNull()
    expect(field("Preview text")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Reply-To" }))
    expect(document.activeElement).toBe(field("Reply-To"))
    fireEvent.click(screen.getByRole("button", { name: "Preview text" }))
    expect(document.activeElement).toBe(field("Preview text"))
    expect(screen.queryAllByRole("button")).toEqual([])
  })

  it("shows filled fields at once and keeps them while they are cleared", () => {
    render(<Host start={{ ...blank, previewText: "Hi", replyTo: "a@b.co" }} />)
    fireEvent.change(field("Preview text")!, { target: { value: "" } })
    fireEvent.change(field("Reply-To")!, { target: { value: "" } })
    expect(field("Preview text")).not.toBeNull()
    expect(field("Reply-To")).not.toBeNull()
  })

  it("names a bad Reply-To after typing, not during", () => {
    render(<Host start={{ ...blank, replyTo: "hello" }} />)
    expect(screen.getByRole("alert").textContent).toContain("hello@example.com")
    fireEvent.focus(field("Reply-To")!)
    expect(screen.queryByRole("alert")).toBeNull()
    fireEvent.change(field("Reply-To")!, { target: { value: "me@example.com" } })
    fireEvent.blur(field("Reply-To")!)
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("offers Reply-To only when the app keeps it, and nothing to a reader", () => {
    render(<Host given={{ ...options, canSetReplyTo: undefined }} />)
    expect(screen.queryByRole("button", { name: "Reply-To" })).toBeNull()
    cleanup()
    render(<Host readOnly />)
    expect(screen.queryAllByRole("button")).toEqual([])
  })

  it("opens and focuses the field the app points at", () => {
    render(<Host show={{ field: "previewText" }} />)
    expect(document.activeElement).toBe(field("Preview text"))
  })
})
