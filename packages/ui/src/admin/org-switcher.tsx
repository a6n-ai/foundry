"use client"

import { Avatar, AvatarFallback } from "../avatar"
import { Badge } from "../badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../dropdown-menu"
import { initials } from "../initials"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "../sidebar"
import { Check, ChevronsUpDown } from "lucide-react"
import type { ReactNode } from "react"

/** The sidebar's head: the organization in view and the others the person belongs to. */
export function OrgSwitcher({
  activeId,
  organizations,
  role,
  onSelect,
  children,
}: {
  activeId?: string
  organizations: { id: string; name: string }[]
  role?: string
  onSelect: (id: string) => void
  /** The app's own items, under the list. */
  children?: ReactNode
}) {
  const name = organizations.find((o) => o.id === activeId)?.name
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" aria-label="Switch organization" />}>
            <Avatar size="sm" className="rounded-md after:rounded-md">
              <AvatarFallback className="rounded-md bg-primary text-primary-foreground">{initials(name)}</AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 leading-none">
              <span className="w-full truncate font-medium">{name ?? "Choose an organization"}</span>
              {role ? (
                <Badge variant="neutral" size="sm">
                  {role}
                </Badge>
              ) : null}
            </span>
            <ChevronsUpDown className="ml-auto text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-56 transition-none">
            {organizations.map((o) => (
              <DropdownMenuItem key={o.id} onClick={() => (o.id === activeId ? undefined : onSelect(o.id))}>
                <span className="truncate">{o.name}</span>
                {o.id === activeId ? <Check className="ml-auto" /> : null}
              </DropdownMenuItem>
            ))}
            {children ? <DropdownMenuSeparator /> : null}
            {children}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
