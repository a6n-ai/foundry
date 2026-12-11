"use client"

import type { ReactNode } from "react"
import { MoreHorizontalIcon } from "lucide-react"
import { Button } from "../button"
import { cn } from "../cn"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../dropdown-menu"

export type DotsMenuProps = {
  children: ReactNode
  iconSize?: number
  disabled?: boolean
  label?: string
  "aria-label"?: string
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  className?: string
  contentClassName?: string
}

export function DotsMenu({
  children,
  iconSize = 16,
  disabled = false,
  label = "More options",
  "aria-label": ariaLabel,
  align = "end",
  side = "bottom",
  className,
  contentClassName,
}: DotsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        render={
          <Button
            type="button"
            data-slot="dots-menu"
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label={ariaLabel ?? label}
            className={cn(className)}
          />
        }
      >
        <MoreHorizontalIcon
          aria-hidden="true"
          style={{ width: iconSize, height: iconSize }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className={contentClassName}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export {
  DropdownMenuCheckboxItem as MenuCheckboxItem,
  DropdownMenuGroup as MenuGroup,
  DropdownMenuItem as MenuItem,
  DropdownMenuLabel as MenuLabel,
  DropdownMenuRadioGroup as MenuRadioGroup,
  DropdownMenuRadioItem as MenuRadioItem,
  DropdownMenuSeparator as MenuSeparator,
  DropdownMenuSub as MenuSub,
  DropdownMenuSubContent as MenuSubContent,
  DropdownMenuSubTrigger as MenuSubTrigger,
}
