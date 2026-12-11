// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Video } from "./video"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("Video", () => {
  it("supports controls, loop, and eager vs lazy loading", () => {
    const { container, rerender } = render(<Video src="/demo.mp4" width={600} height={400} lazy={false} loop={false} controls={false} />)
    const video = container.querySelector("video")!
    expect(video).toHaveAttribute("src", "/demo.mp4")
    expect(video.loop).toBe(false)
    expect(video.controls).toBe(false)

    let triggerIntersect: ((entries: Partial<IntersectionObserverEntry>[]) => void) | undefined
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: (entries: Partial<IntersectionObserverEntry>[]) => void) {
          triggerIntersect = cb
        }
        observe() {}
        disconnect() {}
      }
    )

    rerender(<Video key="lazy" src="/lazy.mp4" width={600} height={400} lazy />)
    const lazyVideo = container.querySelector("video")!
    expect(lazyVideo).not.toHaveAttribute("src")
    act(() => {
      triggerIntersect?.([{ isIntersecting: true }])
    })
    expect(lazyVideo).toHaveAttribute("src", "/lazy.mp4")
  })
})
