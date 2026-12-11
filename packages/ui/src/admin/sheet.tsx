"use client"

import * as React from "react"
import { cn } from "../cn"
import {
  Sheet as BaseSheet,
  SheetClose as BaseSheetClose,
  SheetContent as BaseSheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger as BaseSheetTrigger,
} from "../sheet"

type SheetSide = "top" | "right" | "bottom" | "left"

export type SheetProps = React.ComponentProps<typeof BaseSheet>

// The primitive reads `side` only when created, so take SheetContent's from the element tree before mount.
// shortcut: a SheetContent inside a custom component is not seen; pass `side` to Sheet there.
function findContentSide(children: React.ReactNode): SheetSide | undefined {
  for (const child of React.Children.toArray(children)) {
    if (!React.isValidElement<{ side?: SheetSide; children?: React.ReactNode }>(child)) continue
    const side = child.type === SheetContent ? child.props.side : findContentSide(child.props.children)
    if (side) return side
  }
  return undefined
}

// Non-modal by default, as the Geist docs say, so toasts stay reachable.
export function Sheet({ side, modal = false, children, ...props }: SheetProps) {
  return (
    <BaseSheet side={side ?? findContentSide(children)} modal={modal} {...props}>
      {children}
    </BaseSheet>
  )
}

export type SheetTriggerProps = React.ComponentProps<typeof BaseSheetTrigger> & {
  asChild?: boolean
}

export function SheetTrigger({ asChild, children, render, ...props }: SheetTriggerProps) {
  if (asChild && React.isValidElement(children)) {
    return <BaseSheetTrigger render={children} {...props} />
  }
  return (
    <BaseSheetTrigger render={render} {...props}>
      {children}
    </BaseSheetTrigger>
  )
}

export type SheetCloseProps = React.ComponentProps<typeof BaseSheetClose> & {
  asChild?: boolean
}

export function SheetClose({ asChild, children, render, ...props }: SheetCloseProps) {
  if (asChild && React.isValidElement(children)) {
    return <BaseSheetClose render={children} {...props} />
  }
  return (
    <BaseSheetClose render={render} {...props}>
      {children}
    </BaseSheetClose>
  )
}

export type SheetContentProps = React.ComponentProps<typeof BaseSheetContent> & {
  side?: SheetSide
  variant?: "inset" | "edge"
}

export function SheetContent({
  side: _side,
  variant = "inset",
  showCloseButton = false,
  className,
  ...props
}: SheetContentProps) {
  return (
    <BaseSheetContent
      data-variant={variant}
      showCloseButton={showCloseButton}
      className={cn(
        "shadow-none border border-border",
        variant === "inset"
          ? "m-3 h-[calc(100%-1.5rem)] rounded-(--ui-radius-popup) data-[side=left]:sm:max-w-[512px] data-[side=right]:sm:max-w-[512px]"
          : "m-0 rounded-none",
        className
      )}
      {...props}
    />
  )
}

export function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col-reverse gap-2 p-4 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  )
}

export { SheetHeader, SheetTitle, SheetDescription }
