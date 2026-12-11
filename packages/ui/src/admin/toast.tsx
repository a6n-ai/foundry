"use client"

import * as React from "react"
import { Toaster, toast } from "../toast"

export type ToastMessageOptions = {
  id?: string
  text: React.ReactNode
  preserve?: boolean
  action?: string
  onAction?: () => void
  onUndoAction?: () => void
}

type ToastInput = React.ReactNode | ToastMessageOptions

function isMessageOptions(input: ToastInput): input is ToastMessageOptions {
  return typeof input === "object" && input !== null && !React.isValidElement(input) && "text" in input
}

function toToastParams(input: ToastInput): {
  title: React.ReactNode
  options: {
    id?: string
    duration?: number
    action?: { label: string; onAction: () => void }
  }
} {
  if (!isMessageOptions(input)) {
    return { title: input, options: {} }
  }
  const actionObj = input.action
    ? { label: input.action, onAction: input.onAction ?? (() => {}) }
    : input.onUndoAction
      ? { label: "Undo", onAction: input.onUndoAction }
      : undefined

  return {
    title: input.text,
    options: {
      id: input.id,
      duration: input.preserve ? Infinity : undefined,
      action: actionObj,
    },
  }
}

export function useToasts() {
  return React.useMemo(
    () => ({
      message(input: ToastInput) {
        const { title, options } = toToastParams(input)
        return toast(title, options)
      },
      success(input: ToastInput) {
        const { title, options } = toToastParams(input)
        return toast.success(title, options)
      },
      warning(input: ToastInput) {
        const { title, options } = toToastParams(input)
        return toast.warning(title, options)
      },
      error(input: ToastInput) {
        const { title, options } = toToastParams(input)
        return toast.error(title, options)
      },
      info(input: ToastInput) {
        const { title, options } = toToastParams(input)
        return toast.info(title, options)
      },
      dismiss(id?: string) {
        return toast.dismiss(id)
      },
    }),
    []
  )
}

export { Toaster, toast }
