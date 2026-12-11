// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { Slider } from "./slider"

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

afterEach(cleanup)

describe("admin Slider", () => {
  it("renders label readout, range inputs, and forwards onValueCommitted", () => {
    const onValueChange = vi.fn()
    const onValueCommitted = vi.fn()
    render(
      <Slider
        label="Range"
        defaultValue={[25, 75]}
        showStartInput
        showEndInput
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
      />
    )
    expect(screen.getByText("Range")).toBeInTheDocument()
    expect(screen.getByText("25 – 75")).toBeInTheDocument()
    const startInput = screen.getByRole("spinbutton", { name: "Minimum value" })
    fireEvent.change(startInput, { target: { value: "40" } })
    expect(onValueChange).toHaveBeenCalledWith([40, 75])
    expect(onValueCommitted).toHaveBeenCalledWith([40, 75])
  })
})
