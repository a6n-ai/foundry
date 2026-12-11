import type { LucideIcon } from "lucide-react"
import { isValidElement, type ReactElement, type ReactNode } from "react"

export function EmptyStateIcon({ icon }: { icon: ReactNode }) {
  return (
    <div aria-hidden="true" className="flex size-14 items-center justify-center rounded-(--ui-radius-card) border bg-muted text-muted-foreground">
      {icon}
    </div>
  )
}

// One shape everywhere: an icon, a title, a line and, when there is something to do, the action.
export function EmptyState({
  icon,
  title,
  description,
  action,
  children,
}: {
  icon: LucideIcon | ReactElement
  title: string
  description?: ReactNode
  action?: ReactNode
  children?: ReactNode
}) {
  const Icon = isValidElement(icon) ? null : icon
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
      {Icon ? <Icon className="size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" /> : (icon as ReactElement)}
      <div className="space-y-1.5">
        <p className="text-base font-medium">{title}</p>
        {description ? <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
      {children ? <div className="flex flex-wrap items-center justify-center gap-3">{children}</div> : null}
    </div>
  )
}
