"use client"

import { Badge } from "../../../badge"
import { Button } from "../../../button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../../../dropdown-menu"
import { ListFilterIcon, XIcon } from "lucide-react"
import { chipsFrom, type Facet, withoutKey } from "../../filters"
import type { MemberRow } from "../types"
import { roleLabel } from "./role-select"

export type MemberStatus = "active" | "invited" | "removed"

export const memberStatus = (m: Pick<MemberRow, "status" | "passwordSet">): MemberStatus =>
  m.status !== "active" ? "removed" : m.passwordSet ? "active" : "invited"

export const STATUS_FACET: Facet = {
  key: "status",
  label: "Status",
  options: [{ value: "active", label: "Active" }, { value: "invited", label: "Invited" }, { value: "removed", label: "Removed" }],
}

/** Role options follow the organisation's roles (built-in and custom). */
export const memberFacets = (roles: string[]): Facet[] => [
  { key: "role", label: "Role", options: roles.map((r) => ({ value: r, label: roleLabel(r) })) },
  STATUS_FACET,
]

export type MemberSearch = { q?: string; role?: string; status?: string }

export function filterMembers<T extends Pick<MemberRow, "name" | "email" | "role" | "status" | "passwordSet">>(members: T[], f: MemberSearch): T[] {
  const needle = f.q?.trim().toLowerCase()
  return members.filter(
    (m) =>
      (!f.role || m.role === f.role) &&
      (!f.status || memberStatus(m) === f.status) &&
      (!needle || m.name.toLowerCase().includes(needle) || m.email.toLowerCase().includes(needle)),
  )
}

export type Suggestion = { key: string; label: string; value: string; valueLabel: string }

// One suggestion per facet that is not filtered yet: the preferred option when it exists, else the first.
export function suggestionsFor(facets: Facet[], search: Record<string, unknown>, prefer: Record<string, string> = {}): Suggestion[] {
  return facets.flatMap((f) => {
    if (typeof search[f.key] === "string" && search[f.key]) return []
    const option = f.options.find((o) => o.value === prefer[f.key]) ?? f.options[0]
    return option ? [{ key: f.key, label: f.label, value: option.value, valueLabel: option.label }] : []
  })
}

type Search = Record<string, unknown>

// Vercel's filter row: Add Filter, the filters in force, then dashed suggestions that become filters when clicked.
export function FilterBar({
  facets,
  value,
  onChange: emit,
  prefer,
  reset = ["page"],
}: {
  facets: Facet[]
  value: Search
  onChange: (next: Search) => void
  prefer?: Record<string, string>
  reset?: string[]
}) {
  const onChange = (next: Search) => {
    const out = { ...next }
    for (const k of reset) delete out[k]
    emit(out)
  }
  const chips = chipsFrom(value, facets)
  const suggestions = suggestionsFor(facets, value, prefer)
  const apply = (s: Suggestion) => onChange({ ...value, [s.key]: s.value })
  return (
    <div className="flex flex-wrap items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          <ListFilterIcon />
          Add Filter
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          {facets.map((f) => (
            <DropdownMenuGroup key={f.key}>
              <DropdownMenuLabel>{f.label}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={typeof value[f.key] === "string" ? (value[f.key] as string) : ""}
                onValueChange={(v) => onChange(v ? { ...value, [f.key]: String(v) } : withoutKey(value, f.key))}
              >
                <DropdownMenuRadioItem value="">Any</DropdownMenuRadioItem>
                {f.options.map((o) => (
                  <DropdownMenuRadioItem key={o.value} value={o.value}>
                    {o.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {chips.map((c) => (
        <Badge key={c.key} variant="outline" className="gap-1 pr-1">
          {c.label}: {c.valueLabel}
          <button type="button" aria-label={`Remove ${c.label} filter`} className="rounded-full p-0.5 hover:bg-muted" onClick={() => onChange(withoutKey(value, c.key))}>
            <XIcon className="size-3" />
          </button>
        </Badge>
      ))}
      {suggestions.map((s) => (
        <button
          key={s.key}
          type="button"
          onClick={() => apply(s)}
          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-dashed px-3 text-xs text-muted-foreground outline-none hover:border-solid hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {s.label}
          <span className="text-foreground">{s.valueLabel}</span>
        </button>
      ))}
      {chips.length > 0 ? (
        <Button variant="ghost" onClick={() => onChange(chips.reduce((s, c) => withoutKey(s, c.key), value))}>
          Clear
        </Button>
      ) : null}
    </div>
  )
}
