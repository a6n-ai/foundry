"use client"

import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react"
import { Children, createContext, isValidElement, useContext, type ComponentProps, type ReactNode } from "react"

import { Button } from "../button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../card"
import { cn } from "../cn"

type Type = "error" | "warning"

const TYPES = {
  error: { Icon: CircleAlertIcon, word: "Error", ring: "[--ui-card-ring:var(--destructive)]", icon: "text-destructive" },
  warning: { Icon: TriangleAlertIcon, word: "Warning", ring: "[--ui-card-ring:var(--warning,var(--foreground))]", icon: "text-(--warning,var(--foreground))" },
}

const TypeContext = createContext<Type | undefined>(undefined)

export function Fieldset({ type, className, ...props }: ComponentProps<"div"> & { type?: Type }) {
  return (
    <TypeContext.Provider value={type}>
      <Card className={cn(type && TYPES[type].ring, className)} {...props} />
    </TypeContext.Provider>
  )
}

export function FieldsetTitle({ children, className }: { children: ReactNode; className?: string }) {
  const type = useContext(TypeContext)
  const state = type ? TYPES[type] : null
  return (
    <CardTitle data-slot="fieldset-title" className={className}>
      <h3 className="wrap-break-word">
        {state ? (
          <>
            <state.Icon className={cn("mr-1.5 inline size-4 align-text-bottom", state.icon)} aria-hidden="true" />
            <span className="sr-only">{state.word}: </span>
          </>
        ) : null}
        {children}
      </h3>
    </CardTitle>
  )
}

export function FieldsetSubtitle(props: ComponentProps<typeof CardDescription>) {
  return <CardDescription data-slot="fieldset-subtitle" {...props} />
}

// Title and subtitle form the header; anything else is the body under its hairline.
// shortcut: matched by element type, so a server component caller gets everything in the body; add slot parts if one needs this.
export function FieldsetContent({ children, className, ...props }: ComponentProps<"fieldset">) {
  const items = Children.toArray(children)
  const isHeading = (child: ReactNode) => isValidElement(child) && (child.type === FieldsetTitle || child.type === FieldsetSubtitle)
  const head = items.filter(isHeading)
  const body = items.filter((child) => !isHeading(child))
  return (
    <fieldset
      data-slot="fieldset-content"
      className={cn("flex min-w-0 flex-col gap-(--card-spacing) not-first:border-t not-first:pt-(--card-spacing) disabled:opacity-60", className)}
      {...props}
    >
      {head.length ? <CardHeader divided={body.length > 0}>{head}</CardHeader> : null}
      {body.length ? <CardContent>{body}</CardContent> : null}
    </fieldset>
  )
}

export function FieldsetFooter({ highlight = false, className, ...props }: ComponentProps<"div"> & { highlight?: boolean }) {
  return <CardFooter className={cn("flex-wrap justify-between gap-3", highlight && "bg-muted font-medium", className)} {...props} />
}

export function FieldsetFooterStatus({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="fieldset-footer-status" className={cn("min-w-0 text-sm text-muted-foreground", className)} {...props} />
}

export function FieldsetFooterActions({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="fieldset-footer-actions" className={cn("ml-auto flex flex-wrap justify-end gap-2", className)} {...props} />
}

export function FieldsetFooterAction({ variant, ...props }: ComponentProps<typeof Button>) {
  return <Button type="button" variant={variant === "secondary" ? "outline" : variant} {...props} />
}
