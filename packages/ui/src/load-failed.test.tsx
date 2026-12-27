// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { LoadFailed } from "./load-failed"
import { toast } from "./toast"

afterEach(() => {
  toast.dismiss()
  cleanup()
})

it("says why in a toast and stays in the page with Retry", () => {
  const onRetry = vi.fn()
  render(<LoadFailed message="Could not load drivers." onRetry={onRetry} />)
  expect(toast.toasts().map((t) => t.title)).toEqual(["Could not load drivers."])
  expect(screen.getByText("Could not load drivers.")).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "Retry" }))
  expect(onRetry).toHaveBeenCalledOnce()
})

it("shows no toast without a message", () => {
  render(<LoadFailed />)
  expect(toast.toasts()).toEqual([])
  expect(screen.getByText("Could not load this.")).toBeTruthy()
})
