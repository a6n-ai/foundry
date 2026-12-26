import { Button } from "@foundry/ui/admin/button"
import { userErrorText } from "@foundry/ui/admin/error-text"
import { type KeyboardEvent, useEffect, useRef, useState } from "react"

export const HOLD_MS = 800

/** A button that acts only after it is held down, by pointer or by Enter or Space. Letting go early explains it. */
export function HoldButton({ label, hint, onHold }: { label: string; hint: string; onHold: () => Promise<void> }) {
  const [state, setState] = useState<"idle" | "holding" | "working">("idle")
  const [note, setNote] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pressed = useRef(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  const run = async () => {
    timer.current = null
    setState("working")
    setNote(null)
    try {
      await onHold()
    } catch (error) {
      if (mounted.current) setNote(userErrorText(error))
    }
    if (mounted.current) setState("idle")
  }
  const start = () => {
    if (state !== "idle" || timer.current) return
    pressed.current = true
    setNote(null)
    setState("holding")
    timer.current = setTimeout(() => void run(), HOLD_MS)
  }
  const stop = (explain: boolean) => {
    if (!timer.current) return
    clearTimeout(timer.current)
    timer.current = null
    setState("idle")
    if (explain) setNote(hint)
  }
  const isPress = (event: KeyboardEvent) => event.key === "Enter" || event.key === " "

  return (
    <div className="fe-hold">
      <Button
        variant="secondary"
        className="fe-hold-button"
        data-holding={state === "holding" || undefined}
        aria-busy={state === "working"}
        style={{ "--fe-hold": `${HOLD_MS}ms` } as React.CSSProperties}
        onPointerDown={(event) => event.button === 0 && start()}
        onPointerUp={() => stop(true)}
        onPointerLeave={() => stop(false)}
        onPointerCancel={() => stop(false)}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (!isPress(event)) return
          event.preventDefault()
          if (!event.repeat) start()
        }}
        onKeyUp={(event) => {
          if (!isPress(event)) return
          event.preventDefault()
          stop(true)
          pressed.current = false
        }}
        onBlur={() => stop(false)}
        onClick={() => {
          // Screen readers and voice control send a click with no press before it, and cannot hold.
          if (!pressed.current && state === "idle") void run()
          pressed.current = false
        }}
      >
        <span className="relative">{label}</span>
      </Button>
      <p role="status" className="fe-hold-note" hidden={!note}>{note}</p>
    </div>
  )
}
