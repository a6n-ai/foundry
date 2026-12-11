// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { Feedback } from "./feedback"

afterEach(cleanup)

it("sends nothing on a dry run", () => {
  const onSubmit = vi.fn()
  render(<Feedback dryRun type="inline" label="docs" onSubmit={onSubmit} />)
  fireEvent.click(screen.getAllByRole("radio")[0]!)
  fireEvent.submit(document.querySelector("form")!)
  expect(onSubmit).not.toHaveBeenCalled()
})
