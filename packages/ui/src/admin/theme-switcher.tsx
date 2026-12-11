"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { THEME_STORAGE_KEY } from "@foundry/themes"
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { cn } from "../cn"
import { localStore } from "../safe-storage"
import { ToggleGroup, ToggleGroupItem } from "../toggle-group"
import { resolveTheme, type ThemePref } from "./theme"

const noSubscribe = () => () => {}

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
  defaultValue = "dark",
  onChange,
  themeKey = THEME_STORAGE_KEY,
  className,
}: ThemeSwitcherProps) {
  // The server snapshot keeps hydration matching; a client-only mount reads storage on the first render.
  const stored = useSyncExternalStore(noSubscribe, () => localStore.get(themeKey), () => null)
  const [picked, setPicked] = useState<ThemePref | null>(null)
  const theme = controlledValue ?? picked ?? (isPref(stored) ? stored : defaultValue)

  // The boot script already themed the page, so mounting applies nothing.
  const lastControlled = useRef(controlledValue)
  useEffect(() => {
    if (lastControlled.current === controlledValue) return
    lastControlled.current = controlledValue
    if (controlledValue) applyTheme(controlledValue)
  }, [controlledValue])

  useEffect(() => {
    if (theme !== "system") return
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const follow = () => applyTheme("system")
    mq.addEventListener("change", follow)
    return () => mq.removeEventListener("change", follow)
  }, [theme])

  function handleValueChange(next: string) {
    if (!isPref(next)) return
    setPicked(next)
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
