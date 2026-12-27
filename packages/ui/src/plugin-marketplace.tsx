"use client"

import type { PluginCategory, PluginIcon, PluginLogo, PluginMeta, PluginStatus, PluginTone } from "@foundry/commons/plugin"
import { EllipsisIcon, PlusIcon, SearchXIcon } from "lucide-react"
import { type ReactNode, useState, useTransition } from "react"
import { EmptyState } from "./admin/empty-state"
import { SearchInput } from "./admin/search-input"
import { Badge } from "./badge"
import { Button } from "./button"
import { Card, CardContent, CardFooter, CardHeader } from "./card"
import { cn } from "./cn"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu"
import { Link, useRouter } from "./navigation"
import { Skeleton } from "./skeleton"
import { showError, toast } from "./toast"
import { ToggleGroup, ToggleGroupItem } from "./toggle-group"

// Categorical identity only, so the colours stay the same in every app; each has its dark pair.
const TONES: Record<PluginTone, string> = {
  gray: "bg-zinc-500 dark:bg-zinc-600",
  red: "bg-red-500 dark:bg-red-600",
  orange: "bg-orange-500 dark:bg-orange-600",
  amber: "bg-amber-500 dark:bg-amber-600",
  green: "bg-green-600 dark:bg-green-700",
  emerald: "bg-emerald-600 dark:bg-emerald-700",
  teal: "bg-teal-600 dark:bg-teal-700",
  sky: "bg-sky-500 dark:bg-sky-600",
  blue: "bg-blue-600 dark:bg-blue-700",
  indigo: "bg-indigo-500 dark:bg-indigo-600",
  pink: "bg-pink-500 dark:bg-pink-600",
}

/** The plugin's own brand mark on its brand colour, else its icon on a tone. */
export function PluginTile({ icon: Icon, tone = "gray", logo }: { icon: PluginIcon; tone?: PluginTone; logo?: PluginLogo }) {
  return (
    <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-xl text-white", !logo && TONES[tone])} style={logo ? { backgroundColor: `#${logo.hex}` } : undefined}>
      {logo ? (
        <svg viewBox="0 0 24 24" className="size-6" fill="currentColor">
          <path d={logo.path} />
        </svg>
      ) : (
        <Icon className="size-6" />
      )}
    </span>
  )
}

/** Plugins report free-text labels; anything that names a gap is a warning. */
export function pluginStatusVariant(label: string): "success" | "warning" {
  return /missing|not |error|disconnected/i.test(label) ? "warning" : "success"
}

/** `note` replaces the message after a removal that lost something, so the message offers no Undo. */
export type SetPluginInstalled = (id: string, installed: boolean) => Promise<{ error?: string; note?: string } | void>

// The order of the filter, the same in every app.
const CATEGORIES: readonly PluginCategory[] = ["Payments", "Marketing", "Operations"]
const categoryOf = (m: PluginMeta) => m.category ?? "Operations"

/**
 * The plugins an app offers, as store cards. The app passes only the plugins it is wired for.
 * With `setInstalled` a card installs and removes in place. Without it, or for a plugin listed in `ownPage`, the plugin is
 * switched on from its own page, so its card links there instead: use it when removing needs a confirm, or for a simple on and off.
 */
export function PluginMarketplace({
  plugins,
  statuses,
  setInstalled,
  ownPage = [],
}: {
  plugins: readonly PluginMeta[]
  statuses: Record<string, PluginStatus>
  setInstalled?: SetPluginInstalled
  ownPage?: readonly string[]
}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const isInstalled = (m: PluginMeta) => Boolean(statuses[m.id]?.installed)

  const categories = CATEGORIES.filter((c) => plugins.some((m) => categoryOf(m) === c))
  const q = query.trim().toLowerCase()
  const matches = plugins.filter(
    (m) =>
      (!q || `${m.label} ${m.description} ${categoryOf(m)}`.toLowerCase().includes(q)) &&
      (filter === "all" || (filter === "installed" ? isInstalled(m) : categoryOf(m) === filter)),
  )
  // Unfiltered, the page reads like a store: what you have, then what you can add.
  const browsing = filter === "all" && !q
  const shelves = browsing
    ? [
        { title: "Installed", items: matches.filter(isInstalled) },
        { title: "Available", items: matches.filter((m) => !isInstalled(m)) },
      ].filter((s) => s.items.length)
    : [{ title: null, items: matches }]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="sm:w-72">
          <SearchInput value={query} onValueChange={setQuery} placeholder="Search plugins" />
        </div>
        {/* Scrolls on a phone once an app has many categories. */}
        <div className="-m-1 max-w-full overflow-x-auto p-1">
          <ToggleGroup type="single" variant="outline" size="sm" value={filter} onValueChange={(v) => v && setFilter(v)} aria-label="Filter plugins">
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="installed">Installed</ToggleGroupItem>
            {categories.map((c) => (
              <ToggleGroupItem key={c} value={c}>
                {c}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>

      {matches.length === 0 ? (
        <EmptyState
          icon={SearchXIcon}
          title={filter === "installed" && !q ? "No plugins installed yet" : "No plugin matches that"}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("")
                setFilter("all")
              }}
            >
              Show all plugins
            </Button>
          }
        />
      ) : (
        shelves.map((s) => (
          <section key={s.title ?? "results"} aria-label={s.title ?? "Results"} className="flex flex-col gap-3">
            {s.title ? (
              <h2 className="text-sm font-semibold tracking-tight">
                {s.title} <span className="font-normal text-muted-foreground tabular-nums">{s.items.length}</span>
              </h2>
            ) : null}
            <Grid>
              {s.items.map((m) => (
                <PluginCard key={m.id} meta={m} status={statuses[m.id] ?? { installed: false }} setInstalled={ownPage.includes(m.id) ? undefined : setInstalled} />
              ))}
            </Grid>
          </section>
        ))
      )}
    </div>
  )
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
}

function PluginCard({ meta, status, setInstalled }: { meta: PluginMeta; status: PluginStatus; setInstalled?: SetPluginInstalled }) {
  const router = useRouter()
  const [pending, start] = useTransition()

  const change = (installed: boolean) =>
    start(async () => {
      try {
        const res = await setInstalled!(meta.id, installed)
        if (res?.error) return void showError(res.error)
        const next = installed
          ? meta.settingsHref && { label: "Set up", onAction: () => void router.push(meta.settingsHref!) }
          : !res?.note && { label: "Undo", onAction: () => change(true) }
        toast.success(res?.note ?? `${meta.label} ${installed ? "installed" : "removed"}`, next ? { action: next } : undefined)
        router.refresh()
      } catch {
        showError(`Could not ${installed ? "install" : "remove"} ${meta.label}. Try again.`)
      }
    })

  const label = status.statusLabel ?? "Installed"
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start gap-3">
          <PluginTile icon={meta.icon} tone={meta.tone} logo={meta.logo} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h3 className="text-sm font-semibold tracking-tight">{meta.label}</h3>
            <span className="text-xs text-muted-foreground">{categoryOf(meta)}</span>
          </div>
          {status.installed && setInstalled ? (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`More for ${meta.label}`} disabled={pending} />}>
                <EllipsisIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onSelect={() => change(false)}>
                  Remove plugin
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="line-clamp-2 text-sm text-muted-foreground">{meta.description}</p>
      </CardContent>
      <CardFooter className="justify-between gap-2">
        {status.installed ? <Badge variant={pluginStatusVariant(label)}>{label}</Badge> : <span />}
        {!status.installed && setInstalled ? (
          <Button size="sm" disabled={pending} onClick={() => change(true)}>
            <PlusIcon data-icon="inline-start" />
            {pending ? "Installing..." : "Install"}
          </Button>
        ) : meta.settingsHref ? (
          <Button size="sm" variant={status.installed ? "outline" : "default"} render={<Link href={meta.settingsHref} aria-label={`${status.installed ? "Open" : "Set up"} ${meta.label}`} />}>
            {status.installed ? "Open" : "Set up"}
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  )
}

export function PluginMarketplaceSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-9 sm:w-72" />
        <Skeleton className="h-8 w-64" />
      </div>
      <Grid>
        {Array.from({ length: cards }, (_, i) => (
          <Card key={i} className="h-full">
            <CardHeader>
              <div className="flex items-start gap-3">
                <Skeleton className="size-12 rounded-xl" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-2/3" />
            </CardContent>
            <CardFooter className="justify-between gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-8 w-20" />
            </CardFooter>
          </Card>
        ))}
      </Grid>
    </div>
  )
}
