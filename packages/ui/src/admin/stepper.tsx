import type { ComponentProps, ComponentType, ReactNode } from "react"
import { Check } from "lucide-react"

import { cn } from "../cn"

export type Step = {
  label: string
  detail?: ReactNode
  /** Shown until the step completes; a completed step shows a check. */
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>
}

export type StepperProps = Omit<ComponentProps<"ol">, "children" | "type"> & {
  steps: Step[]
  /** Index of the step in progress. `steps.length` or more marks them all complete. */
  current: number
  type?: "default" | "success"
}

const fill = {
  default: "border-foreground bg-foreground text-background",
  success: "border-(--success,var(--foreground)) bg-(--success,var(--foreground)) text-background",
}
const line = { default: "bg-foreground", success: "bg-(--success,var(--foreground))" }

export function Stepper({ steps, current, type = "default", className, ...props }: StepperProps) {
  return (
    <ol data-slot="stepper" className={cn("flex w-full items-start", className)} {...props}>
      {steps.map(({ label, detail, icon: Icon }, i) => {
        const state = i < current ? "completed" : i === current ? "active" : "upcoming"
        const done = state === "completed"
        return (
          <li key={label} data-state={state} aria-current={state === "active" ? "step" : undefined} className="min-w-0 flex-1">
            <div className="flex items-center">
              <span
                aria-hidden
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                  done && fill[type],
                  state === "active" && "border-foreground text-foreground",
                  state === "upcoming" && "border-border text-muted-foreground",
                )}
              >
                {done ? <Check className="size-4" /> : Icon ? <Icon className="size-4" /> : i + 1}
              </span>
              {i < steps.length - 1 && <span aria-hidden className={cn("mx-2 h-px flex-1", done ? line[type] : "bg-border")} />}
            </div>
            <div className="pt-2 pe-2">
              <p className={cn("text-sm font-medium", state === "upcoming" && "text-muted-foreground")}>
                {label}
                {done && <span className="sr-only"> Completed</span>}
              </p>
              {detail ? <p className="text-muted-foreground text-xs">{detail}</p> : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
