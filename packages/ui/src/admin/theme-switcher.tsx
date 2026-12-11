"use client"

import { useEffect, useState } from "react"
import { THEME_STORAGE_KEY } from "@foundry/themes"
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { cn } from "../cn"
import { localStore } from "../safe-storage"
import { ToggleGroup, ToggleGroupItem } from "../toggle-group"
import { resolveTheme, type ThemePref } from "./theme"

const isPref = (v: string | null): v is ThemePref =>
  v === "light" || v === "system" || v === "dark"

function prefersDark(): boolean {
  return typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
}

function applyTheme(pref: ThemePref) {
  const resolved = resolveTheme(pref, prefersDark())
  document.documentElement.classList.toggle("dark", resolved === "dark")
  document.documentElement.setAttribute("data-theme", resolved)
}

export type ThemeSwitcherProps = {
  small?: boolean
  disabled?: boolean
  value?: ThemePref
  defaultValue?: ThemePref
  onChange?: (theme: ThemePref) => void
  themeKey?: string
  className?: string
}

export function ThemeSwitcher({
  small = false,
  disabled = false,
  value: controlledValue,
  defaultValue = "system",
  onChange,
  themeKey = THEME_STORAGE_KEY,
  className,
}: ThemeSwitcherProps) {
  const [innerValue, setInnerValue] = useState<ThemePref>(defaultValue)
  const theme = controlledValue ?? innerValue

  useEffect(() => {
    if (controlledValue !== undefined) return
    const stored = localStore.get(themeKey)
    if (isPref(stored)) setInnerValue(stored)
  }, [controlledValue, themeKey])

  useEffect(() => {
    applyTheme(theme)
    if (theme !== "system") return
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const follow = () => applyTheme("system")
    mq.addEventListener("change", follow)
    return () => mq.removeEventListener("change", follow)
  }, [theme])

  function handleValueChange(next: string) {
    if (!isPref(next)) return
    if (controlledValue === undefined) setInnerValue(next)
    localStore.set(themeKey, next)
    applyTheme(next)
    onChange?.(next)
  }

  return (
    <ToggleGroup
      data-slot="theme-switcher"
      type="single"
      variant="outline"
      size={small ? "sm" : "default"}
      disabled={disabled}
      aria-label="Theme"
      value={theme}
      onValueChange={handleValueChange}
      className={cn(className)}
    >
      <ToggleGroupItem value="light" aria-label="Switch to light theme">
        <SunIcon aria-hidden="true" />
      </ToggleGroupItem>
      <ToggleGroupItem value="system" aria-label="Switch to system theme">
        <MonitorIcon aria-hidden="true" />
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" aria-label="Switch to dark theme">
        <MoonIcon aria-hidden="true" />
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
