"use client"

import * as React from "react"
import { cn } from "../cn"
import {
  Drawer as BaseDrawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../drawer"

export type DrawerProps = Omit<React.ComponentProps<typeof BaseDrawer>, "open" | "onOpenChange"> & {
  show?: boolean
  open?: boolean
  onDismiss?: () => void
  onOpenChange?: (open: boolean) => void
  height?: number | string
  className?: string
  "aria-label"?: string
}

export function Drawer({
  show,
  open,
  onDismiss,
  onOpenChange,
  height,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: DrawerProps) {
  const isOpen = show ?? open
  const items = React.Children.toArray(children)
  const isComposable = items.some(
    (child) =>
      React.isValidElement(child) &&
      (child.type === DrawerContent || child.type === DrawerTrigger)
  )

  return (
    <BaseDrawer
      open={isOpen}
      onOpenChange={(next, details) => {
        onOpenChange?.(next)
        if (!next) onDismiss?.()
        void details
      }}
      {...props}
    >
      {isComposable ? (
        children
      ) : (
        <DrawerContent
          aria-label={ariaLabel ?? "Drawer"}
          style={height !== undefined ? { height } : undefined}
          className={cn("transition-none", className)}
        >
          {children}
        </DrawerContent>
      )}
    </BaseDrawer>
  )
}

export {
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
}
