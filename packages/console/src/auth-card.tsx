"use client"

import { Button } from "@foundry/ui/button"
import { cn } from "@foundry/ui/cn"
import { Input } from "@foundry/ui/input"
import { useId, type ComponentProps, type ReactNode } from "react"

const authControl = "h-11 w-full text-base"

/** For the app's own router link under a form. */
export const authLink = "text-center text-sm text-muted-foreground hover:text-foreground"

export function AuthText({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-center text-base text-muted-foreground", className)} {...props} />
}

export function AuthButton({ className, ...props }: ComponentProps<typeof Button>) {
  return <Button size="lg" className={cn(authControl, className)} {...props} />
}

export function AuthForm({ className, ...props }: ComponentProps<"form">) {
  return <form className={cn("flex flex-col gap-3", className)} {...props} />
}

// The label is for screen readers; the placeholder is the visible hint.
export function AuthField({ label, className, ...props }: ComponentProps<typeof Input> & { label: string }) {
  const id = useId()
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Input id={id} placeholder={label} className={cn(authControl, "px-3", className)} {...props} />
    </>
  )
}

/** A signed-out page: the product's mark in a top bar, one centred column under it. */
export function AuthCard({
  brand,
  actions,
  title,
  children,
  footer,
}: {
  brand: ReactNode
  actions?: ReactNode
  title?: string
  children?: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
          {brand}
          {actions}
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
        <div className="flex w-full max-w-[360px] flex-col gap-6 text-foreground">
          {title ? <h1 className="text-balance text-center text-title-1 font-semibold tracking-tight">{title}</h1> : null}
          {children}
        </div>
        {footer ? <p className="text-center text-sm text-muted-foreground">{footer}</p> : null}
      </main>
    </div>
  )
}
