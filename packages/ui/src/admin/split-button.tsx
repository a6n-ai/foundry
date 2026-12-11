"use client"

import type { ComponentProps, ReactNode } from "react"
import { ChevronDownIcon } from "lucide-react"
import { Button } from "../button"
import { ButtonGroup } from "../button-group"
import { cn } from "../cn"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../dropdown-menu"

export type SplitButtonSize = "small" | "medium" | "large" | "sm" | "default" | "lg"
export type SplitButtonVariant = "default" | "secondary" | "outline"
export type SplitButtonAlignment = "bottom-start" | "bottom-end" | "top-start" | "top-end"

const sizeMap: Record<SplitButtonSize, "sm" | "default" | "lg"> = {
  small: "sm",
  sm: "sm",
  medium: "default",
  default: "default",
  large: "lg",
  lg: "lg",
}

const iconSizeMap: Record<"sm" | "default" | "lg", "icon-sm" | "icon" | "icon-lg"> = {
  sm: "icon-sm",
  default: "icon",
  lg: "icon-lg",
}

const alignmentMap: Record<
  SplitButtonAlignment,
  { side: "top" | "bottom"; align: "start" | "end" }
> = {
  "bottom-start": { side: "bottom", align: "start" },
  "bottom-end": { side: "bottom", align: "end" },
  "top-start": { side: "top", align: "start" },
  "top-end": { side: "top", align: "end" },
}

export type SplitButtonProps = {
  children: ReactNode
  buttonProps?: Omit<ComponentProps<typeof Button>, "size" | "variant"> & {
    size?: SplitButtonSize
    variant?: SplitButtonVariant
  }
  menuButtonLabel: string
  menuItems: ReactNode
  menuAlignment?: SplitButtonAlignment
  menuProps?: Omit<ComponentProps<typeof DropdownMenuContent>, "children"> & {
    width?: number | string
  }
  disabled?: boolean
  className?: string
}

export function SplitButton({
  children,
  buttonProps,
  menuButtonLabel,
  menuItems,
  menuAlignment = "bottom-start",
  menuProps,
  disabled,
  className,
}: SplitButtonProps) {
  const {
    size: rawSize = "default",
    variant = "default",
    disabled: primaryDisabled,
    ...restButtonProps
  } = buttonProps ?? {}
  const buttonSize = sizeMap[rawSize]
  const triggerSize = iconSizeMap[buttonSize]
  const isDisabled = disabled ?? primaryDisabled
  const placement = alignmentMap[menuAlignment]
  const { width, style: menuStyle, className: menuClassName, ...restMenuProps } = menuProps ?? {}

  return (
    <ButtonGroup data-slot="split-button" className={className}>
      <Button
        type="button"
        variant={variant}
        size={buttonSize}
        disabled={isDisabled}
        {...restButtonProps}
      >
        {children}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={isDisabled}
          render={
            <Button
              type="button"
              variant={variant}
              size={triggerSize}
              disabled={isDisabled}
              aria-label={menuButtonLabel}
            />
          }
        >
          <ChevronDownIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={placement.side}
          align={placement.align}
          style={width !== undefined ? { width, ...menuStyle } : menuStyle}
          className={cn(menuClassName)}
          {...restMenuProps}
        >
          {menuItems}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  )
}

export type SplitButtonMenuItemProps = {
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
  onSelect?: () => void
  menuItemProps?: ComponentProps<typeof DropdownMenuItem>
}

export function SplitButtonMenuItem({
  title,
  description,
  icon,
  disabled,
  onSelect,
  menuItemProps,
}: SplitButtonMenuItemProps) {
  const { className, disabled: itemDisabled, onClick: itemOnClick, ...rest } = menuItemProps ?? {}
  return (
    <DropdownMenuItem
      disabled={disabled ?? itemDisabled}
      onClick={(e) => {
        itemOnClick?.(e)
        onSelect?.()
      }}
      className={cn("h-auto flex-col items-start gap-0.5 py-2", className)}
      {...rest}
    >
      <div className="flex w-full min-w-0 items-center gap-2 font-medium">
        {icon ? <span aria-hidden="true" className="shrink-0">{icon}</span> : null}
        <span className="min-w-0 truncate">{title}</span>
      </div>
      {description ? (
        <span className="w-full text-xs text-muted-foreground">{description}</span>
      ) : null}
    </DropdownMenuItem>
  )
}
