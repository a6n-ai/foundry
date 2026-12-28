"use client"

import { CheckIcon, Undo2Icon } from "lucide-react"
import { useState, type ReactNode } from "react"

import { cn } from "../cn"
import { showError } from "../toast"
import { Badge, type BadgeVariant } from "./badge"
import { Button } from "./button"
import { ConfirmDialog } from "./confirm-dialog"
import { userErrorText } from "./error-text"

export type DeliveryState = "upcoming" | "preparing" | "awaiting" | "delivered" | "on-hold" | "not-delivered" | "paused"

const VIEW: Record<DeliveryState, { label: string; variant: BadgeVariant; line: string }> = {
  upcoming: { label: "Upcoming", variant: "gray", line: "Nothing to confirm yet." },
  preparing: { label: "Being prepared", variant: "purple", line: "The cut-off has passed, so the kitchen is preparing it." },
  awaiting: { label: "Awaiting confirmation", variant: "purple", line: "Nobody has confirmed this delivery yet." },
  delivered: { label: "Delivered", variant: "green", line: "This delivery went out and arrived." },
  "on-hold": { label: "On hold", variant: "amber", line: "Held by staff: it does not go out on this day." },
  "not-delivered": { label: "Not delivered", variant: "red", line: "It could not be delivered." },
  paused: { label: "Paused", variant: "amber", line: "Paused for this day." },
}

type Action = () => Promise<void>

/**
 * One delivery day's state in plain words, with only the buttons that apply to it. A button is drawn
 * only when its handler is passed, so a viewer without the permission sees the state alone.
 */
export function DeliveryStatusCard({
  state,
  label,
  line,
  onDelivered,
  onNotDelivered,
  onUndo,
  onHold,
  detail,
  children,
  className,
}: {
  state: DeliveryState
  label?: string
  line?: string
  onDelivered?: Action
  onNotDelivered?: Action
  onUndo?: Action
  onHold?: Action
  /** More under the line: a holiday, where the meal went. */
  detail?: ReactNode
  /** The day's own actions (edit meal, move, pause), so everything for the day sits in one box. */
  children?: ReactNode
  className?: string
}) {
  const [pending, setPending] = useState(false)
  const run = async (action: Action) => {
    setPending(true)
    try {
      await action()
    } catch (err) {
      showError(userErrorText(err))
    } finally {
      setPending(false)
    }
  }
  const view = VIEW[state]
  const undo = onUndo && (state === "delivered" || state === "not-delivered")
  const hold = onHold && state === "preparing"
  const confirm = state === "awaiting" && (onDelivered || onNotDelivered)
  return (
    <section aria-label="Delivery status" className={cn("grid justify-items-start gap-2 rounded-(--ui-radius-card) border bg-muted/40 p-3", className)}>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Status</span>
        <Badge variant={view.variant}>{label ?? view.label}</Badge>
      </div>
      <p className="text-sm">{line ?? view.line}</p>
      {detail}
      {confirm ? (
        <div className="flex flex-wrap gap-2">
          {onDelivered ? (
            <Button type="button" size="sm" disabled={pending} onClick={() => void run(onDelivered)}>
              <CheckIcon aria-hidden="true" />
              Mark delivered
            </Button>
          ) : null}
          {onNotDelivered ? (
            <ConfirmDialog
              trigger="Mark not delivered…"
              title="Mark this delivery as not delivered?"
              description="The meal counts as missed for this day."
              confirmLabel="Mark not delivered"
              onConfirm={onNotDelivered}
            />
          ) : null}
        </div>
      ) : null}
      {hold ? (
        <ConfirmDialog
          trigger="Put on hold…"
          title="Put this delivery on hold?"
          description="The kitchen may already have prepared it. Tell the kitchen and the driver."
          confirmLabel="Put on hold"
          onConfirm={onHold}
        />
      ) : null}
      {undo ? (
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => void run(onUndo)}>
          <Undo2Icon aria-hidden="true" />
          Undo
        </Button>
      ) : null}
      {children ? <div className="w-full border-t pt-3 empty:hidden">{children}</div> : null}
    </section>
  )
}
