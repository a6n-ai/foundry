// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { HOLD_MS, HoldButton } from "../app/hold-button"

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const setup = (onHold = vi.fn(async () => {})) => {
  render(<HoldButton label="Hold to edit" hint="Press and hold" onHold={onHold} />)
  return { onHold, button: screen.getByRole("button") }
}
beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it("acts once after a full hold", async () => {
  const { onHold, button } = setup()
  fireEvent.pointerDown(button, { button: 0 })
  await wait(HOLD_MS)
  fireEvent.pointerUp(button)
  fireEvent.click(button)
  await wait(HOLD_MS)
  expect(onHold).toHaveBeenCalledTimes(1)
})

it("does nothing on a short press except say what to do", async () => {
  const { onHold, button } = setup()
  fireEvent.pointerDown(button, { button: 0 })
  await wait(HOLD_MS / 2)
  fireEvent.pointerUp(button)
  fireEvent.click(button)
  await wait(HOLD_MS)
  expect(onHold).not.toHaveBeenCalled()
  expect(screen.getByRole("status").textContent).toBe("Press and hold")
})

it.each(["Enter", " "])("works by holding the %j key", async (key) => {
  const { onHold, button } = setup()
  fireEvent.keyDown(button, { key })
  fireEvent.keyUp(button, { key })
  await wait(HOLD_MS)
  expect(onHold).not.toHaveBeenCalled()
  fireEvent.keyDown(button, { key })
  fireEvent.keyDown(button, { key, repeat: true })
  await wait(HOLD_MS)
  expect(onHold).toHaveBeenCalledTimes(1)
})

it("acts on a click with no press, as screen readers send", async () => {
  const { onHold, button } = setup()
  fireEvent.click(button)
  await wait(0)
  expect(onHold).toHaveBeenCalledTimes(1)
})

it("says so when it fails, and can be tried again", async () => {
  const { onHold, button } = setup(vi.fn(async () => { throw new Error("nope") }))
  fireEvent.click(button)
  await wait(0)
  expect(screen.getByRole("status").textContent).not.toBe("")
  fireEvent.click(button)
  await wait(0)
  expect(onHold).toHaveBeenCalledTimes(2)
})
