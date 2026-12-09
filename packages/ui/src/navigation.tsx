"use client"

import { createContext, useContext, type AnchorHTMLAttributes, type ComponentType, type ReactNode, type Ref } from "react"

export type NavigateOptions = { scroll?: boolean }

export interface AppRouter {
  /** May return a Promise; useListNav keeps its transition pending until it settles. */
  push(href: string, options?: NavigateOptions): void | Promise<void>
  replace(href: string, options?: NavigateOptions): void | Promise<void>
  back(): void
  /** Re-run the current page's data (Next: router.refresh; TanStack: router.invalidate). */
  refresh(): void
}

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  /** Path with optional "?query" and "#hash", or an absolute URL. */
  href: string
  prefetch?: boolean | null
  replace?: boolean
  scroll?: boolean
  ref?: Ref<HTMLAnchorElement>
}

export interface NavigationAdapter {
  Link: ComponentType<LinkProps>
  useRouter(): AppRouter
  usePathname(): string
  /** Read-only: callers copy before mutating (Next returns ReadonlyURLSearchParams). */
  useSearchParams(): URLSearchParams
}

// Packages ship raw source, so one app can resolve several copies of @foundry/ui. A module-level createContext would
// give each copy its own context and a provider from one copy would be invisible to the others.
const KEY = Symbol.for("@foundry/ui/navigation")
const g = globalThis as { [KEY]?: ReturnType<typeof createContext<NavigationAdapter | null>> }
const NavigationContext = (g[KEY] ??= createContext<NavigationAdapter | null>(null))

/** `adapter` must be a module-level constant: its hooks run inside the wrappers below, so a new object per render
 *  could change the hook order. */
export function NavigationProvider({ adapter, children }: { adapter: NavigationAdapter; children: ReactNode }) {
  return <NavigationContext.Provider value={adapter}>{children}</NavigationContext.Provider>
}

/** Throws "NavigationProvider is missing" outside a provider. */
export function useNavigationAdapter(): NavigationAdapter {
  const adapter = useContext(NavigationContext)
  if (!adapter) throw new Error("NavigationProvider is missing")
  return adapter
}

export function useRouter(): AppRouter {
  return useNavigationAdapter().useRouter()
}

export function usePathname(): string {
  return useNavigationAdapter().usePathname()
}

export function useSearchParams(): URLSearchParams {
  return useNavigationAdapter().useSearchParams()
}

export function Link(props: LinkProps): ReactNode {
  const { Link: AdapterLink } = useNavigationAdapter()
  return <AdapterLink {...props} />
}
