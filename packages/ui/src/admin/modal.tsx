"use client"

import * as React from "react"
import { cn } from "../cn"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../dialog"
import { Button, type ButtonProps } from "./button"

const ModalStickyContext = React.createContext(false)

export type ModalProps = {
  active?: boolean
  open?: boolean
  onClickOutside?: () => void
  onOpenChange?: (open: boolean) => void
  sticky?: boolean
  initialFocusRef?: React.RefObject<HTMLElement | null>
  showCloseButton?: boolean
  className?: string
  children?: React.ReactNode
}

export function Modal({
  active,
  open,
  onClickOutside,
  onOpenChange,
  sticky = false,
  initialFocusRef,
  showCloseButton = false,
  className,
  children,
}: ModalProps) {
  const isOpen = active ?? open ?? false

  return (
    <ModalStickyContext.Provider value={sticky}>
      <Dialog
        open={isOpen}
        onOpenChange={(next) => {
          onOpenChange?.(next)
          if (!next) onClickOutside?.()
        }}
      >
        <DialogContent
          showCloseButton={showCloseButton}
          initialFocus={initialFocusRef ? () => initialFocusRef.current : undefined}
          className={cn(
            "p-0 gap-0 sm:max-w-lg",
            sticky && "max-h-[85dvh] flex flex-col overflow-hidden",
            className
          )}
        >
          {children}
        </DialogContent>
      </Dialog>
    </ModalStickyContext.Provider>
  )
}

export function ModalBody({ className, ...props }: React.ComponentProps<"div">) {
  const sticky = React.useContext(ModalStickyContext)
  return (
    <div
      data-slot="modal-body"
      className={cn(
        "flex flex-col gap-4 p-6",
        sticky && "min-h-0 flex-1 overflow-y-auto",
        className
      )}
      {...props}
    />
  )
}

export function ModalHeader({ className, ...props }: React.ComponentProps<typeof DialogHeader>) {
  return <DialogHeader className={cn("gap-1.5", className)} {...props} />
}

export function ModalTitle({ className, ...props }: React.ComponentProps<typeof DialogTitle>) {
  return (
    <DialogTitle
      className={cn(
        "text-(length:--ui-modal-heading-size) font-(weight:--ui-modal-heading-weight) text-foreground",
        className
      )}
      {...props}
    />
  )
}

export function ModalSubtitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogDescription>) {
  return <DialogDescription className={className} {...props} />
}

export type ModalInsetProps = React.ComponentProps<"div"> & {
  last?: boolean
}

export function ModalInset({ last = false, className, ...props }: ModalInsetProps) {
  return (
    <div
      data-slot="modal-inset"
      className={cn(
        "-mx-6 border-y border-border bg-muted/40 p-6",
        last && "-mb-6 border-b-0",
        className
      )}
      {...props}
    />
  )
}

export function ModalActions({ className, ...props }: React.ComponentProps<typeof DialogFooter>) {
  return (
    <DialogFooter
      className={cn("m-0 rounded-b-(--ui-radius-modal) px-6 py-4 sm:justify-between", className)}
      {...props}
    />
  )
}

export type ModalActionProps = ButtonProps

export function ModalAction(props: ModalActionProps) {
  return <Button {...props} />
}
