import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

export type NavItem = {
  label: string
  to: string
  icon?: LucideIcon
  badge?: ReactNode
  exact?: boolean
  /** A section's own pages. With two or more, the sidebar drills into them. */
  children?: Omit<NavItem, "children">[]
}
export type NavGroup = { label?: string; items: NavItem[] }

const matches = (item: NavItem, pathname: string) =>
  pathname === item.to || (!item.exact && item.to !== "/" && pathname.startsWith(`${item.to}/`))

const longest = <T extends NavItem>(items: T[], pathname: string): T | undefined =>
  items.filter((i) => matches(i, pathname)).sort((a, b) => b.to.length - a.to.length)[0]

export function activeItem(groups: NavGroup[], pathname: string): NavItem | undefined {
  const items = groups.flatMap((g) => g.items)
  return longest(
    items.filter((i) => !i.children),
    pathname,
  ) ?? items.find((i) => i.children && activeChild(i, pathname))
}

export const activeChild = (item: NavItem, pathname: string) => longest(item.children ?? [], pathname)
