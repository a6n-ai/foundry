"use client"

import * as React from "react"
import { ChevronDownIcon, LockIcon } from "lucide-react"
import { cn } from "../cn"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu"
import { Button, type ButtonProps } from "./button"

export type MenuPosition =
  | "bottom-start"
  | "bottom-end"
  | "top-start"
  | "top-end"
  | "left-start"
  | "left-end"
  | "right-start"
  | "right-end"

type MenuContextValue = {
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
}

const MenuContext = React.createContext<MenuContextValue>({})

function parsePosition(position?: MenuPosition): MenuContextValue {
  if (!position) return {}
  const [side, align] = position.split("-") as [
    "top" | "bottom" | "left" | "right",
    "start" | "end",
  ]
  return { side, align }
}

export type MenuContainerProps = React.ComponentProps<typeof DropdownMenu> & {
  position?: MenuPosition
}

export function MenuContainer({ position, children, ...props }: MenuContainerProps) {
  const ctx = React.useMemo(() => parsePosition(position), [position])
  return (
    <MenuContext.Provider value={ctx}>
      <DropdownMenu {...props}>{children}</DropdownMenu>
    </MenuContext.Provider>
  )
}

export type MenuButtonProps = Omit<ButtonProps, "type"> & {
  type?: ButtonProps["type"] | "unstyled"
  showChevron?: boolean
}

export function MenuButton({
  type,
  showChevron = false,
  className,
  children,
  ...props
}: MenuButtonProps) {
  if (type === "unstyled") {
    return (
      <DropdownMenuTrigger
        className={cn(
          "inline-flex cursor-pointer items-center rounded-(--ui-radius-control) transition-none outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50",
          className
        )}
        {...(props as React.ComponentProps<typeof DropdownMenuTrigger>)}
      >
        {children}
      </DropdownMenuTrigger>
    )
  }

  return (
    <DropdownMenuTrigger
      render={
        <Button
          type={type}
          suffix={showChevron ? <ChevronDownIcon className="size-3.5" /> : props.suffix}
          className={className}
          {...props}
        />
      }
    >
      {children}
    </DropdownMenuTrigger>
  )
}

export type MenuProps = React.ComponentProps<typeof DropdownMenuContent> & {
  width?: number | string
}

export function Menu({ width, side, align, style, className, ...props }: MenuProps) {
  const ctx = React.useContext(MenuContext)
  return (
    <DropdownMenuContent
      side={side ?? ctx.side}
      align={align ?? ctx.align}
      style={width !== undefined ? { width, ...style } : style}
      className={cn("transition-none", className)}
      {...props}
    />
  )
}

export type MenuItemProps = Omit<React.ComponentProps<typeof DropdownMenuItem>, "prefix" | "children"> & {
  children?: React.ReactNode
  type?: "default" | "error"
  href?: string
  prefix?: React.ReactNode
  suffix?: React.ReactNode
}

export function MenuItem({
  type,
  variant,
  href,
  render,
  prefix,
  suffix,
  className,
  children,
  ...props
}: MenuItemProps) {
  const resolvedVariant = variant ?? (type === "error" ? "destructive" : "default")
  const resolvedRender = render ?? (href ? <a href={href} /> : undefined)

  return (
    <DropdownMenuItem
      variant={resolvedVariant}
      render={resolvedRender}
      className={cn("min-w-0 transition-none", className)}
      {...props}
    >
      {prefix ? (
        <span className="inline-flex shrink-0 items-center text-muted-foreground" aria-hidden="true">
          {prefix}
        </span>
      ) : null}
      {children !== undefined ? (
        <span className="min-w-0 flex-1 truncate">{children}</span>
      ) : null}
      {suffix ? (
        <span className="ml-auto inline-flex shrink-0 items-center text-muted-foreground" aria-hidden="true">
          {suffix}
        </span>
      ) : null}
    </DropdownMenuItem>
  )
}

export type MenuItemLockedProps = MenuItemProps

export function MenuItemLocked({ suffix, ...props }: MenuItemLockedProps) {
  return (
    <MenuItem
      disabled
      suffix={suffix ?? <LockIcon className="size-3.5 text-muted-foreground" />}
      {...props}
    />
  )
}

export type MenuLinkProps = Omit<MenuItemProps, "href"> & {
  href?: string
}

export function MenuLink({ href = "#", render, ...props }: MenuLinkProps) {
  return <MenuItem href={render ? undefined : href} render={render} {...props} />
}

export function MenuDivider(props: React.ComponentProps<typeof DropdownMenuSeparator>) {
  return <DropdownMenuSeparator {...props} />
}

export type MenuSectionProps = Omit<React.ComponentProps<typeof DropdownMenuGroup>, "children" | "title"> & {
  children?: React.ReactNode
  title?: React.ReactNode
}

export function MenuSection({ title, children, ...props }: MenuSectionProps) {
  return (
    <DropdownMenuGroup {...props}>
      {title ? <DropdownMenuLabel>{title}</DropdownMenuLabel> : null}
      {children}
    </DropdownMenuGroup>
  )
}
