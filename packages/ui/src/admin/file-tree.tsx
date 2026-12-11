"use client"

import { ChevronDownIcon, ChevronRightIcon, FileCodeIcon, FileIcon, FolderIcon, FolderOpenIcon, LayersIcon, ZapIcon } from "lucide-react"
import { cloneElement, type ComponentProps, isValidElement, type KeyboardEvent, type ReactElement, type ReactNode, useRef, useState } from "react"

import { cn } from "../cn"

export interface TreeProps extends ComponentProps<"ul"> {
  children?: ReactNode
}

export interface FolderProps {
  name: string
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children?: ReactNode
  className?: string
}

export interface FileProps {
  name: string
  type?: string
  href?: string
  render?: ReactElement<Record<string, unknown>>
  onClick?: () => void
  active?: boolean
  className?: string
}

export function Tree({ children, className, "aria-label": ariaLabel = "File tree", onKeyDown, ...props }: TreeProps) {
  const treeRef = useRef<HTMLUListElement>(null)

  function handleKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    onKeyDown?.(e)
    const root = treeRef.current
    if (!root) return

    const triggers = Array.from(root.querySelectorAll<HTMLElement>("[data-tree-item-trigger='true']"))
    const current = document.activeElement as HTMLElement | null
    const index = current ? triggers.indexOf(current) : -1
    if (index === -1) return

    if (e.key === "ArrowDown") {
      e.preventDefault()
      triggers[(index + 1) % triggers.length]?.focus()
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      triggers[(index - 1 + triggers.length) % triggers.length]?.focus()
    } else if (e.key === "Home") {
      e.preventDefault()
      triggers[0]?.focus()
    } else if (e.key === "End") {
      e.preventDefault()
      triggers[triggers.length - 1]?.focus()
    } else if (e.key === "ArrowRight") {
      const item = current?.closest("[role='treeitem']")
      const expanded = item?.getAttribute("aria-expanded")
      if (expanded === "false") {
        e.preventDefault()
        current?.click()
      } else if (expanded === "true") {
        e.preventDefault()
        triggers[index + 1]?.focus()
      }
    } else if (e.key === "ArrowLeft") {
      const item = current?.closest("[role='treeitem']")
      const expanded = item?.getAttribute("aria-expanded")
      if (expanded === "true") {
        e.preventDefault()
        current?.click()
      } else {
        const parentItem = item?.parentElement?.closest("[role='treeitem']")
        const parentTrigger = parentItem?.querySelector<HTMLElement>(":scope > [data-tree-item-trigger='true']")
        if (parentTrigger) {
          e.preventDefault()
          parentTrigger.focus()
        }
      }
    }
  }

  return (
    <ul
      ref={treeRef}
      data-slot="file-tree"
      role="tree"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn("grid min-w-0 gap-0.5 rounded-(--ui-radius-card) border border-border bg-card p-2 text-sm text-foreground select-none", className)}
      {...props}
    >
      {children}
    </ul>
  )
}

export function Folder({ name, defaultOpen = false, open: controlledOpen, onOpenChange, children, className }: FolderProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isOpen = controlledOpen ?? uncontrolledOpen

  function toggle() {
    const next = !isOpen
    if (controlledOpen === undefined) {
      setUncontrolledOpen(next)
    }
    onOpenChange?.(next)
  }

  return (
    <li data-slot="file-tree-folder" role="treeitem" aria-expanded={isOpen} className={cn("min-w-0", className)}>
      <button
        type="button"
        data-tree-item-trigger="true"
        onClick={toggle}
        className="flex w-full min-w-0 items-center gap-1.5 rounded-(--ui-radius-control) px-2 py-1 text-left text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50"
      >
        {isOpen ? (
          <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        {isOpen ? (
          <FolderOpenIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <FolderIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="min-w-0 truncate font-medium">{name}</span>
      </button>
      {isOpen && children ? (
        <ul role="group" className="ml-3 grid gap-0.5 border-l border-border pl-2.5">
          {children}
        </ul>
      ) : null}
    </li>
  )
}

function FileTypeIcon({ type }: { type?: string }) {
  switch (type) {
    case "edge-function":
      return <ZapIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    case "lambda":
      return <FileCodeIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    case "middleware":
      return <LayersIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    default:
      return <FileIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
  }
}

export function File({ name, type, href, render, onClick, active = false, className }: FileProps) {
  const rowClass = cn(
    "flex w-full min-w-0 items-center gap-1.5 rounded-(--ui-radius-control) px-2 py-1 text-left text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50",
    active && "bg-muted font-medium",
    className
  )

  const content = (
    <>
      <span className="size-3.5 shrink-0" aria-hidden="true" />
      <FileTypeIcon type={type} />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {type ? (
        <span className="ml-auto shrink-0 rounded-(--ui-radius-badge) bg-muted px-1.5 py-0.5 text-caption-2 text-muted-foreground">
          {type}
        </span>
      ) : null}
    </>
  )

  let trigger: ReactNode
  if (render && isValidElement(render)) {
    const existingOnClick = typeof render.props.onClick === "function" ? (render.props.onClick as () => void) : undefined
    trigger = cloneElement(render, {
      "data-tree-item-trigger": "true",
      className: cn(rowClass, typeof render.props.className === "string" ? render.props.className : undefined),
      onClick: onClick ?? existingOnClick,
      children: content,
    })
  } else if (href !== undefined) {
    trigger = (
      <a href={href} data-tree-item-trigger="true" onClick={onClick} className={rowClass}>
        {content}
      </a>
    )
  } else if (onClick) {
    trigger = (
      <button type="button" data-tree-item-trigger="true" onClick={onClick} className={rowClass}>
        {content}
      </button>
    )
  } else {
    trigger = (
      <div tabIndex={0} data-tree-item-trigger="true" className={rowClass}>
        {content}
      </div>
    )
  }

  return (
    <li data-slot="file-tree-file" role="treeitem" aria-selected={active || undefined} className="min-w-0">
      {trigger}
    </li>
  )
}
