"use client"

import * as React from "react"
import { cn } from "../cn"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../command"
import { Kbd } from "./keyboard-input"

type CommandMenuContextValue = {
  close: () => void
}

const CommandMenuContext = React.createContext<CommandMenuContextValue | null>(null)

export type CommandMenuProps = {
  open: boolean
  setOpen?: (open: boolean) => void
  onOpenChange?: (open: boolean) => void
  title?: string
  description?: string
  shortcut?: boolean
  className?: string
  children?: React.ReactNode
}

export function CommandMenu({
  open,
  setOpen,
  onOpenChange,
  title = "Command Menu",
  description = "Search commands and actions",
  shortcut = true,
  className,
  children,
}: CommandMenuProps) {
  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      setOpen?.(next)
      onOpenChange?.(next)
    },
    [setOpen, onOpenChange]
  )

  React.useEffect(() => {
    if (!shortcut) return
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        handleOpenChange(!open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [shortcut, open, handleOpenChange])

  const ctx = React.useMemo(
    () => ({ close: () => handleOpenChange(false) }),
    [handleOpenChange]
  )

  return (
    <CommandMenuContext.Provider value={ctx}>
      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        title={title}
        description={description}
        className={className}
      >
        <Command>{children}</Command>
      </CommandDialog>
    </CommandMenuContext.Provider>
  )
}

export type CommandMenuInputProps = React.ComponentProps<typeof CommandInput>

export function CommandMenuInput({ className, ...props }: CommandMenuInputProps) {
  return <CommandInput className={cn("min-w-0", className)} {...props} />
}

export type CommandMenuListProps = React.ComponentProps<typeof CommandList>

export function CommandMenuList({ className, ...props }: CommandMenuListProps) {
  return <CommandList className={cn("min-w-0", className)} {...props} />
}

export type CommandMenuGroupProps = React.ComponentProps<typeof CommandGroup>

export function CommandMenuGroup({ className, ...props }: CommandMenuGroupProps) {
  return <CommandGroup className={cn("min-w-0", className)} {...props} />
}

export type CommandMenuItemProps = Omit<React.ComponentProps<typeof CommandItem>, "prefix"> & {
  callback?: () => void
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  keybind?: string
}

export function CommandMenuItem({
  callback,
  onSelect,
  prefix,
  suffix,
  keybind,
  className,
  children,
  ...props
}: CommandMenuItemProps) {
  const ctx = React.useContext(CommandMenuContext)

  return (
    <CommandItem
      onSelect={(val) => {
        callback?.()
        onSelect?.(val)
        ctx?.close()
      }}
      className={cn("min-w-0 transition-none", className)}
      {...props}
    >
      {prefix ? (
        <span className="inline-flex shrink-0 items-center text-muted-foreground" aria-hidden="true">
          {prefix}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {suffix ? (
        <span data-slot="command-shortcut" className="ml-auto inline-flex shrink-0 items-center text-xs text-muted-foreground">
          {suffix}
        </span>
      ) : keybind ? (
        <span data-slot="command-shortcut" className="ml-auto inline-flex shrink-0 items-center">
          <Kbd small>{keybind}</Kbd>
        </span>
      ) : null}
    </CommandItem>
  )
}

export function CommandMenuDivider(props: React.ComponentProps<typeof CommandSeparator>) {
  return <CommandSeparator {...props} />
}

export function CommandMenuEmpty(props: React.ComponentProps<typeof CommandEmpty>) {
  return <CommandEmpty {...props} />
}
