"use client"

import { Avatar, AvatarFallback } from "@foundry/ui/avatar"
import { Button } from "@foundry/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@foundry/ui/dropdown-menu"
import { initials } from "@foundry/ui/initials"
import { localStore } from "@foundry/ui/safe-storage"
import { Ellipsis } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { resolveTheme, type ThemePref } from "./theme"

const isPref = (v: string | null): v is ThemePref => v === "dark" || v === "light" || v === "system"

const apply = (pref: ThemePref) =>
  document.documentElement.classList.toggle("dark", resolveTheme(pref, matchMedia("(prefers-color-scheme: dark)").matches) === "dark")

/** The sidebar's foot: who is signed in, the theme, and sign out. `children` are the app's own menu items. */
export function UserMenu({
  email,
  name,
  themeKey,
  onSignOut,
  children,
}: {
  email: string
  name?: string
  /** The same key given to `themeBootScript`. */
  themeKey: string
  onSignOut: () => void
  children?: ReactNode
}) {
  const [pref, setPref] = useState<ThemePref>("dark")

  useEffect(() => {
    const stored = localStore.get(themeKey)
    setPref(isPref(stored) ? stored : "dark")
  }, [themeKey])

  useEffect(() => {
    if (pref !== "system") return
    const device = matchMedia("(prefers-color-scheme: dark)")
    const follow = () => apply("system")
    device.addEventListener("change", follow)
    return () => device.removeEventListener("change", follow)
  }, [pref])

  function choose(next: string) {
    if (!isPref(next)) return
    setPref(next)
    localStore.set(themeKey, next)
    apply(next)
  }

  return (
    <div className="flex items-center gap-2 px-2 py-1 group-data-[collapsible=icon]:px-0">
      <Avatar size="sm" className="group-data-[collapsible=icon]:hidden">
        <AvatarFallback>{initials(name || email)}</AvatarFallback>
      </Avatar>
      <span title={email} className="min-w-0 flex-1 truncate text-sm text-sidebar-foreground group-data-[collapsible=icon]:hidden">
        {email}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="User menu" />}>
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="min-w-44 transition-none">
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={pref} onValueChange={choose}>
            <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          {children}
          <DropdownMenuItem onClick={onSignOut}>Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
