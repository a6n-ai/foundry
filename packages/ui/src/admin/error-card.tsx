import { CircleAlertIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../card"
import { cn } from "../cn"

export interface ErrorCardProps extends Omit<ComponentProps<"div">, "title"> {
  title: ReactNode
  message?: ReactNode
  action?: ReactNode
}

export function ErrorCard({ title, message, action, children, className, role = "alert", ...props }: ErrorCardProps) {
  return (
    <Card
      data-slot="error-card"
      role={role}
      className={cn("min-w-0 ring-destructive/40", className)}
      {...props}
    >
      <CardHeader className="min-w-0">
        <div className="flex min-w-0 items-start gap-2.5">
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
          <div className="grid min-w-0 flex-1 gap-1">
            <CardTitle className="min-w-0 wrap-break-word text-foreground">
              <span className="sr-only">Error: </span>
              {title}
            </CardTitle>
            {message ? <CardDescription className="min-w-0 wrap-break-word">{message}</CardDescription> : null}
          </div>
        </div>
      </CardHeader>
      {children ? <CardContent className="min-w-0 wrap-break-word">{children}</CardContent> : null}
      {action ? <CardFooter className="justify-end gap-2">{action}</CardFooter> : null}
    </Card>
  )
}
