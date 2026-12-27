// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { toast } from "../toast"
import { ErrorState } from "./error-state"

afterEach(() => {
  toast.dismiss()
  cleanup()
})

it("says why in a toast and stays in the page with Retry", () => {
  const onRetry = vi.fn()
  render(<ErrorState error={new Error("offline")} errorText={() => "Could not load docs."} onRetry={onRetry} />)
  expect(toast.toasts().map((t) => t.title)).toEqual(["Could not load docs."])
  expect(screen.getByText("Could not load docs.")).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "Retry" }))
  expect(onRetry).toHaveBeenCalledOnce()
})
