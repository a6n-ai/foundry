"use client"

import { ExternalLinkIcon } from "lucide-react"
import { useId, useState, type ReactNode } from "react"

import { cn } from "../cn"
import { showError } from "../toast"
import { Badge, type BadgeVariant } from "./badge"
import { Button } from "./button"
import { userErrorText } from "./error-text"
import { Input } from "./input"

/** A payment the customer says they made: what they sent, and Approve or Reject with a reason. */
export function PaymentClaimCard({
  amount,
  status,
  rows = [],
  proof,
  noProof,
  onApprove,
  onReject,
  children,
  className,
}: {
  amount: string
  status?: { label: string; variant?: BadgeVariant }
  rows?: [label: string, value: ReactNode][]
  proof?: { src: string; href?: string; name?: string }
  /** Said in place of the screenshot when there is none. */
  noProof?: string
  onApprove?: () => Promise<void>
  onReject?: (reason: string) => Promise<void>
  children?: ReactNode
  className?: string
}) {
  const [pending, setPending] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState("")
  const reasonId = useId()
  const run = async (action: () => Promise<void>) => {
    setPending(true)
    try {
      await action()
      setRejecting(false)
    } catch (err) {
      showError(userErrorText(err))
    } finally {
      setPending(false)
    }
  }
  return (
    <div data-slot="payment-claim-card" className={cn("grid gap-3 rounded-(--ui-radius-card) border bg-card p-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-base font-medium tabular-nums">{amount}</span>
        {status ? <Badge variant={status.variant}>{status.label}</Badge> : null}
      </div>
      {rows.length ? (
        <dl className="grid gap-1 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 text-right wrap-break-word">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {proof ? (
        <a href={proof.href ?? proof.src} target="_blank" rel="noreferrer" className="grid justify-items-start gap-1 border-t pt-3">
          <img src={proof.src} alt={proof.name ?? "Payment screenshot"} className="max-h-64 w-auto max-w-full rounded-(--ui-radius-control) border object-contain" />
          <span className="inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline">
            <ExternalLinkIcon aria-hidden="true" className="size-3" />
            Open full size
          </span>
        </a>
      ) : noProof ? (
        <p className="border-t pt-3 text-sm text-muted-foreground">{noProof}</p>
      ) : null}
      {children}
      {rejecting && onReject ? (
        <div className="flex flex-wrap items-end gap-2 border-t pt-3">
          <div className="grid min-w-48 flex-1 gap-1.5">
            <label htmlFor={reasonId} className="text-xs text-muted-foreground">
              Reason
            </label>
            <Input id={reasonId} size="small" value={reason} disabled={pending} placeholder="Wrong amount, no matching transfer" onChange={(e) => setReason(e.target.value)} />
          </div>
          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setRejecting(false)}>
            Cancel
          </Button>
          <Button type="button" size="sm" variant="error" disabled={pending || !reason.trim()} onClick={() => void run(() => onReject(reason.trim()))}>
            Confirm reject
          </Button>
        </div>
      ) : onApprove || onReject ? (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          {onApprove ? (
            <Button type="button" size="sm" disabled={pending} onClick={() => void run(onApprove)}>
              Approve
            </Button>
          ) : null}
          {onReject ? (
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setRejecting(true)}>
              Reject…
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
