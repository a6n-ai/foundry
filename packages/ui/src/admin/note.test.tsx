// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Note, NoteAction, NoteContent, NoteLabel } from "./note"

afterEach(cleanup)

describe("Note", () => {
  it("is an alert for errors and a note otherwise, named in words", () => {
    render(
      <>
        <Note variant="error">Broken</Note>
        <Note variant="warning">Careful</Note>
        <Note>Plain</Note>
      </>
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Error: Broken")
    const [warning, plain] = screen.getAllByRole("note")
    expect(warning).toHaveTextContent("Warning: Careful")
    expect(plain).toHaveTextContent("Plain")
    expect(plain!.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("takes the action as a prop or as NoteAction", () => {
    render(
      <>
        <Note action={<button>Upgrade</button>}>One</Note>
        <Note disabled>
          <NoteContent>
            <NoteLabel>Region Change:</NoteLabel>Restarts.
          </NoteContent>
          <NoteAction>
            <button>Retry</button>
          </NoteAction>
        </Note>
      </>
    )
    expect(screen.getByRole("button", { name: "Upgrade" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled()
  })

  it("drops the icon when icon is null", () => {
    render(<Note icon={null}>Bare</Note>)
    expect(screen.getByRole("note").querySelector("svg")).toBeNull()
  })
})
