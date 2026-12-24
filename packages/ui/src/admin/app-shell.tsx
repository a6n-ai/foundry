"use client"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "../sidebar"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { createContext, Fragment, useContext, useEffect, useRef, type ReactNode, type RefObject } from "react"
import { activeChild, activeItem, type NavGroup, type NavItem } from "./nav"
import { ConsoleLink, useConsoleRouter } from "./router"

type ShellValue = { appName: string; scope?: string }

const ShellContext = createContext<ShellValue | null>(null)

export function useConsoleShell(): ShellValue {
  const shell = useContext(ShellContext)
  if (!shell) throw new Error("AppShell is missing")
  return shell
}

// Going back to the menu changes the page behind the drawer, but the reader is still choosing, so the drawer stays open.
function CloseOnNavigate({ keepOpenAt }: { keepOpenAt: RefObject<string | null> }) {
  const { usePathname } = useConsoleRouter()
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  useEffect(() => {
    const keep = keepOpenAt.current === pathname
    keepOpenAt.current = null
    if (!keep) setOpenMobile(false)
  }, [pathname, setOpenMobile, keepOpenAt])
  return null
}

function Item({ item, current, to = item.to, drills }: { item: NavItem; current: boolean; to?: string; drills?: boolean }) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={current} tooltip={item.label} render={<ConsoleLink to={to} aria-current={current ? "page" : undefined} />}>
        {item.icon ? <item.icon /> : null}
        <span>{item.label}</span>
        {drills ? <ChevronRight aria-hidden className="ml-auto text-muted-foreground group-data-[collapsible=icon]:hidden" /> : null}
      </SidebarMenuButton>
      {item.badge != null ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
    </SidebarMenuItem>
  )
}

function Section({ section, back, onBack }: { section: NavItem; back: string; onBack: () => void }) {
  const pathname = useConsoleRouter().usePathname()
  const active = activeChild(section, pathname)
  return (
    <nav aria-label="Primary">
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Back to menu" render={<ConsoleLink to={back} aria-label={`${section.label}, back to menu`} onClick={onBack} />}>
                <ChevronLeft />
                <span className="truncate font-medium">{section.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarSeparator className="mx-0 my-2 w-full" />
          <SidebarMenu>
            {section.children?.map((child) => (
              <Item key={child.to} item={child} current={child === active} />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </nav>
  )
}

function Groups({ nav }: { nav: NavGroup[] }) {
  const pathname = useConsoleRouter().usePathname()
  const active = activeItem(nav, pathname)
  return (
    <nav aria-label="Primary">
      {nav.map((group, i) => (
        <Fragment key={group.label ?? i}>
          {i > 0 ? <SidebarSeparator /> : null}
          <SidebarGroup>
            {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <Item key={item.to} item={item} current={item === active} to={item.children?.[0]?.to} drills={(item.children?.length ?? 0) > 1} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </Fragment>
      ))}
    </nav>
  )
}

export function AppShell({
  appName,
  brand,
  nav,
  userMenu,
  children,
  variant = "sidebar",
  scope,
}: {
  appName: string
  brand: ReactNode
  nav: NavGroup[]
  userMenu: ReactNode
  children: ReactNode
  variant?: "sidebar" | "inset"
  /** The workspace in view: the first breadcrumb on every page. */
  scope?: string
}) {
  const pathname = useConsoleRouter().usePathname()
  const current = activeItem(nav, pathname)
  const section = (current?.children?.length ?? 0) > 1 ? current : undefined
  const back = nav[0]?.items[0]
  const keepOpenAt = useRef<string | null>(null)
  return (
    <ShellContext.Provider value={{ appName, scope }}>
      <a
        href="#console-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:shadow-md"
      >
        Skip to content
      </a>
      <SidebarProvider>
        <CloseOnNavigate keepOpenAt={keepOpenAt} />
        <Sidebar collapsible="icon" variant={variant}>
          <SidebarHeader>{brand}</SidebarHeader>
          <SidebarContent className="overflow-x-hidden">
            {section && back ? (
              <Section section={section} back={back.children?.[0]?.to ?? back.to} onBack={() => (keepOpenAt.current = back.to)} />
            ) : (
              <Groups nav={nav} />
            )}
          </SidebarContent>
          <SidebarFooter>{userMenu}</SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset id="console-main" tabIndex={-1} className="focus:outline-none">
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,72rem)_minmax(0,1fr)] [&>:not(header)]:col-start-2 [&>:not(header)]:min-w-0 [&>header]:col-span-full">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ShellContext.Provider>
  )
}
