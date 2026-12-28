# @foundry/ui/admin

Framework-neutral console UI: signed-out auth pages, app shell, organization switcher, user menu with theme choice, page header, tabs, resource table, toolbar, filters, pager, dialogs and feedback states. Built on the `@foundry/ui` primitives. It imports no router (`next/*`, `@tanstack/*` are banned by `boundary.test.ts`); routing goes through an adapter the app injects.

## Theme

Dark is the default. Put `<InlineScript html={themeBootScript(key)} />` in the head, add `suppressHydrationWarning` on `<html>`, and pass the same `key` to `UserMenu`.

## Record pages

- `ActivityTimeline`: a record's history, newest first, with type filters and optional day groups.
- `FollowUpPicker` (tomorrow, 3 days, 1 week or a date), `ReasonDialog` (a reason and a note), `StatusTiles` (grouped status choice).
- `WorkQueue` (the next records to act on), `DeliveryCalendar` and `DeliveryStatusCard` (a plan's days and one day's state), `PaymentClaimCard` (approve or reject a claimed payment).
- `StatCards`: a framed row of figures (label, value, hint, optional icon and tone).
- `Panel` with `title` (and `action`): a headed card.
- `DescriptionList layout="rows"` with `Description action`: a record's details, each with its Edit control.
- `PageTitle`: the title row without `AppShell`, for an app that keeps its own shell. `SearchTabs replace` switches tabs without a history entry.

## Adapter contract

```ts
interface ConsoleRouter {
  Link: ComponentType<ConsoleLinkProps>   // { to, search?, replace?, ...anchor props }
  useSearch(): ConsoleSearch              // current URL search as an object
  usePathname(): string
  useNavigate(): ConsoleNavigate          // ({ to?, search: obj | (prev) => obj, replace? }) => void
}
```

The adapter `Link` must forward `ref` and every anchor prop and event handler (`onClick`, `onKeyDown`, `aria-*`, `data-*`) unchanged: menus, tooltips and `Button render` clone it, and a dropped ref or handler breaks keyboard navigation silently.

Wrap the app once in `<ConsoleRouterProvider router={router}>`. URL filter state (`useUrlFilter`, `Pager`, `SearchTabs`) reads and writes only through this adapter.

## Tailwind

Consumers need the package in their CSS sources:

```css
@source "../node_modules/@foundry/ui/src";
```

## TanStack adapter

The app supplies `Link`, `useNavigate`, `useRouterState` and `useSearch` from its own TanStack Router setup:

```tsx
import type { ConsoleRouter } from "@foundry/ui/admin/router"

export const router: ConsoleRouter = {
  Link: ({ to, search, replace, ...rest }) => <Link to={to as never} search={search as never} replace={replace} {...rest} />,
  useSearch: () => useSearch({ strict: false }) as Record<string, unknown>,
  usePathname: () => useRouterState({ select: (s) => s.location.pathname }),
  useNavigate: () => {
    const navigate = useNavigate()
    return ({ to, search, replace }) => void navigate({ to: to ?? ".", search: search as never, replace })
  },
}
```

## Tests

`@foundry/ui/admin/testing` exports `createMemoryConsoleRouter({ pathname?, search? })`; its `calls` array records every navigate.
