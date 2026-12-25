# a6n.ai design language

Version 1.1, updated 2026-12-26. Owner: Iris. Source: foundry at commit `e865132`.

Every value here is copied from code, with the file named. If this page and the code disagree, the code is right: tell Iris. Text marked **Proposed** is a recommendation, not yet in code.

Paths are relative to foundry unless they start with another repo's name.

## 1. Start here

There are two kinds of screen. Decide which one you are building first.

| | Admin | Customer |
|---|---|---|
| Who uses it | Our team, and client staff running their business | The client's own customers, and public visitors |
| Look | One shared look across every product | The client's or product's own brand |
| Turn it on | Add the class `admin-ui` to the layout | Do not add `admin-ui` |
| Components | `@foundry/ui/admin/<name>` | `@foundry/ui/<name>` and `@foundry/design-system` |
| Colour | Black, white and grey, plus status colours | Brand palette set by the app |
| Font | Allo | Set with `--app-font` |

Do not use `@foundry/ui/admin/*` on customer screens.

`packages/console` is the old copy of the admin kit. Build nothing new on it. Import `@foundry/ui/admin/*`.

`@foundry/design-system` is used by Realm only, and most of that use is in the Tiffin Grab and Xplorers staff dashboards, not customer pages. Those dashboards carry `admin-ui`, so they get the admin shape. Relay uses `@foundry/ui/admin`. Caravan still uses `@foundry/console`.

## 2. Principles

1. **Content first, decoration last.** Admin is monochrome so that a colour always means something.
2. **One primary action per view.** It is the only button with the default variant, and it comes last.
3. **Never colour alone.** Every status colour has an icon or a word beside it.
4. **Safe by default.** In a confirm dialog, Cancel has the focus. The most dangerous actions ask the person to type the name.
5. **Say what happened and what to do next.** Never show raw server text.
6. **Fast and still.** Admin hover and press change at once, with no transition. Motion is for things that open, close or load.
7. **Works with a finger, a keyboard and reduced motion.** This is part of done, not a later pass.
8. **Share the shape, brand the colour.** Sizes, spacing behaviour and motion come from foundry. Customer apps change colour, font and radius through tokens, not by forking components.

## 3. Tokens

### 3.1 Where tokens live

| Token | Set in |
|---|---|
| Type scale, easing, component shape (`--ui-*`) | `packages/themes/src/tokens.css` |
| Font | `packages/themes/src/font.css` |
| Admin colour and base radius | `packages/themes/src/admin.css`, scoped to `.admin-ui` |
| Customer colour and base radius | Each app's own stylesheet |

```css
@import "tailwindcss";
@import "@foundry/themes/tokens.css";
@import "@foundry/themes/admin.css"; /* apps with admin screens */
@import "@foundry/themes/font.css";
```

### 3.2 Colour: the admin palette

These are the values in `packages/themes/src/admin.css`. Import that file; do not copy the values into an app.

| Token | Light | Dark |
|---|---|---|
| `--brand` | `#171717` | `#ededed` |
| `--brand-foreground` | `#ffffff` | `#0a0a0a` |
| `--background` | `#ffffff` | `#0a0a0a` |
| `--foreground` | `#171717` | `#ededed` |
| `--card` | `#ffffff` | `#111111` |
| `--card-foreground` | `#171717` | `#ededed` |
| `--popover` | `#ffffff` | `#111111` |
| `--popover-foreground` | `#171717` | `#ededed` |
| `--primary` | `#171717` | `#ededed` |
| `--primary-foreground` | `#ffffff` | `#0a0a0a` |
| `--primary-hover` | `color-mix(in oklch, var(--primary), var(--background) 15%)` | `color-mix(in oklch, var(--primary), var(--background) 15%)` |
| `--secondary` | `#f2f2f2` | `#1a1a1a` |
| `--secondary-foreground` | `#171717` | `#ededed` |
| `--muted` | `#f2f2f2` | `#1a1a1a` |
| `--muted-foreground` | `#666666` | `#a1a1a1` |
| `--accent` | `#f2f2f2` | `#1a1a1a` |
| `--accent-foreground` | `#171717` | `#ededed` |
| `--destructive` | `#d93036` | `#ff6166` |
| `--border` | `#ebebeb` | `#2e2e2e` |
| `--input` | `#ebebeb` | `#2e2e2e` |
| `--ring` | `#006bff` | `#52a8ff` |
| `--chart-1` | `#171717` | `#ededed` |
| `--chart-2` | `#666666` | `#a1a1a1` |
| `--chart-3` | `#a8a8a8` | `#6b6b6b` |
| `--chart-4` | `#d4d4d4` | `#3d3d3d` |
| `--chart-5` | `#006bff` | `#52a8ff` |
| `--sidebar` | `#fafafa` | `#0a0a0a` |
| `--sidebar-foreground` | `#171717` | `#ededed` |
| `--sidebar-primary` | `#171717` | `#ededed` |
| `--sidebar-primary-foreground` | `#ffffff` | `#0a0a0a` |
| `--sidebar-accent` | `#f2f2f2` | `#1a1a1a` |
| `--sidebar-accent-foreground` | `#171717` | `#ededed` |
| `--sidebar-border` | `#ebebeb` | `#2e2e2e` |
| `--sidebar-ring` | `#006bff` | `#52a8ff` |
| `--ok` | `#107d32` | `#3fb950` |
| `--warn` | `#a35200` | `#f5a524` |
| `--warn-hover` | `#8a4600` | `#f7b955` |
| `--bad` | `#d93036` | `#ff6166` |
| `--success` | `var(--ok)` | `var(--ok)` |
| `--success-foreground` | `#ffffff` | `#04200c` |
| `--warning` | `var(--warn)` | `var(--warn)` |
| `--warning-foreground` | `#ffffff` | `#2a1700` |
| `--info` | `#006bff` | `#52a8ff` |
| `--info-foreground` | `#ffffff` | `#00172e` |
| `--destructive-foreground` | `#ffffff` | `#2a0709` |
| `--accent-badge` | `#171717` | `#ededed` |
| `--accent-badge-hover` | `#2e2e2e` | `#d4d4d4` |
| `--accent-badge-foreground` | `#ffffff` | `#0a0a0a` |
| `--tag-blue` | `#006bff` | `#52a8ff` |
| `--tag-green` | `#107d32` | `#3fb950` |
| `--tag-orange` | `#c35f00` | `#f5a524` |
| `--tag-yellow` | `#a35200` | `#f5d90a` |
| `--tag-red` | `#d93036` | `#ff6166` |
| `--strong` | `#0a0a0a` | `#ffffff` |
| `--link` | `var(--info)` | `var(--info)` |
| `--page` | `#ffffff` | `#0a0a0a` |

How to use colour:

- Use the token name (`bg-muted`, `text-destructive`). Do not write a hex value or a Tailwind palette class such as `bg-red-500`.
- `destructive`, `success` and `warning` carry meaning. Do not use them for decoration.
- `ring` is for focus.
- In the admin badge, `info` is drawn as neutral grey. Do not rely on it looking blue.
- For a tinted status area, set the tone variable and let the component mix it. Do not choose your own tint.

Contrast, worked out from the values above (text needs 4.5:1):

| Text token | Light: on background | Light: on `muted` | Dark: on background | Dark: on `muted` |
|---|---|---|---|---|
| `foreground` | 17.93 | 16.01 | 16.91 | 14.87 |
| `muted-foreground` | 5.74 | 5.13 | 7.66 | 6.74 |
| `destructive` | 4.74 | 4.24 | 6.74 | 5.93 |
| `success` | 5.25 | 4.69 | 7.79 | 6.85 |
| `warning` | 5.58 | 4.98 | 9.70 | 8.53 |
| `info` | 4.62 | 4.13 | 7.92 | 6.96 |

In light mode, do not put small `destructive` or `info` text on a `muted` surface. Both fall under 4.5:1.

### 3.3 Colour: customer apps

Customer apps set the same token names to their own values. Examples from code: Tiffin Grab's light `--primary` is `#F06B1A` and Gharka's is `#182f25`. A customer app must set every token in the first palette table, for light and for dark if it offers dark.

### 3.4 Type

The scale is in `packages/themes/src/tokens.css`. Its own comment calls it "the only font sizes Realm apps use, 20 in all". Use the names as Tailwind classes, for example `text-footnote`.

| Class | Value | Size |
|---|---|---|
| `text-caption-2` | `0.6875rem` | 11px |
| `text-caption` | `0.75rem` | 12px |
| `text-footnote` | `0.8125rem` | 13px |
| `text-sm` | `0.875rem` | 14px |
| `text-subhead` | `0.9375rem` | 15px |
| `text-callout` | `1rem` | 16px |
| `text-body` | `1.0625rem` | 17px |
| `text-lg` | `1.125rem` | 18px |
| `text-title-3` | `1.25rem` | 20px |
| `text-title-2` | `1.375rem` | 22px |
| `text-2xl` | `1.5rem` | 24px |
| `text-title-1` | `1.75rem` | 28px |
| `text-large-title` | `2.125rem` | 34px |
| `text-lede` | `clamp(1rem, 0.85rem + 0.6vw, 1.375rem)` | 16-22px |
| `text-display-xs` | `clamp(1.25rem, 1rem + 1vw, 28px)` | 20-28px |
| `text-display-s` | `clamp(1.75rem, 1.45rem + 1vw, 40px)` | 28-40px |
| `text-display-m` | `clamp(2rem, 1.5rem + 2.2vw, 48px)` | 32-48px |
| `text-display-l` | `clamp(2.5rem, 1.6rem + 3.6vw, 64px)` | 40-64px |
| `text-display-xl` | `clamp(2.75rem, 1.5rem + 5.5vw, 96px)` | 44-96px |
| `text-display-hero` | `clamp(4rem, 2rem + 12vw, 240px)` | 64-240px |

- Sizes are in rem, so text follows the reader's text size setting.
- The tokens set size only. Line height comes from the element.
- Weights in use: 400, 500 (`font-medium`, the usual emphasis) and 600 (`font-semibold`, titles).
- Use `tabular-nums` for counts, money and times in columns.
- `display-*` sizes are for marketing headlines, never for admin.

### 3.5 Font

Allo is the default for text, headings and code: `"Allo", system-ui, sans-serif`. `font-sans`, `font-heading` and `font-mono` all read `--app-font`, so `font-mono` does not switch to a separate code font.

A public page or client app sets its own font in one line:

```css
:root { --app-font: "Outfit Variable", system-ui, sans-serif; }
```

Admin screens always return to Allo, even inside an app that overrides the font.

### 3.6 Spacing and layout

Foundry defines no spacing tokens. It uses Tailwind's default step of 0.25rem (4px). These are the values the shared components use:

| Place | Value | From |
|---|---|---|
| Page content width | 72rem at most | `ui/src/admin/app-shell.tsx`, `design-system/src/page-shell.tsx` |
| Admin top bar height | `h-14` (56px) | `ui/src/admin/page-header.tsx` |
| Admin page side padding | `px-4` (16px) | page header, toolbar, table |
| Admin page title block | `pt-8 pb-6` (32px, 24px) | `ui/src/admin/page-header.tsx` |
| Toolbar | `px-4 py-3`, `gap-2` | `ui/src/admin/toolbar.tsx` |
| Empty state | `px-4 py-20`, `gap-4` | `ui/src/admin/empty-state.tsx` |
| Space between sections in `PageShell` | `space-y-6` (24px) | `design-system/src/page-shell.tsx` |
| Section card padding | `p-5` (20px) | `design-system/src/section-card.tsx` |

The phone layout starts below 768px (`ui/src/use-mobile.ts`).

### 3.7 Radius

Apps set `--radius` and derive the rest from it with the same formula in every app: `sm` 0.6, `md` 0.8, `lg` 1, `xl` 1.4, `2xl` 1.8, `3xl` 2.2, `4xl` 2.6 times the base.

Base values: Relay, Caravan and a6n admin `0.375rem`; Tiffin Grab `0.625rem`; Gharka `0.75rem`; Xplorers customer pages `0.875rem`.

Components do not read these directly. They read the shape tokens in 3.8. Use `rounded-(--ui-radius-control)` for a control and `rounded-(--ui-radius-card)` for a card.

### 3.8 Component shape

Admin and customer screens use the same components with different shape tokens. `packages/themes/src/tokens.css` sets both columns.

| Token | Customer (default) | Admin |
|---|---|---|
| `--strong` | `var(--foreground)` | same as customer |
| `--ui-radius-control` | `var(--radius-lg)` | `6px` |
| `--ui-radius-control-sm` | `min(var(--radius-md), 12px)` | `5px` |
| `--ui-radius-control-xs` | `min(var(--radius-md), 10px)` | `4px` |
| `--ui-radius-skeleton` | `var(--radius-md)` | `6px` |
| `--ui-radius-badge` | `var(--radius-4xl)` | `9999px` |
| `--ui-press-shift` | `1px` | `0px` |
| `--ui-press-scale` | `0.97` | `1` |
| `--ui-press-scale-nav` | `0.96` | `1` |
| `--ui-radius-card` | `var(--radius-xl)` | `6px` |
| `--ui-table-radius` | `0px` | `var(--ui-radius-card)` |
| `--ui-table-frame-radius` | `var(--radius-lg)` | `var(--ui-radius-card)` |
| `--ui-table-surface` | `transparent` | `var(--card)` |
| `--ui-table-ring` | `transparent` | `var(--border)` |
| `--ui-table-font-size` | `0.875rem` | `0.8125rem` |
| `--ui-table-head-size` | `0.875rem` | `0.75rem` |
| `--ui-table-head-color` | `var(--foreground)` | `var(--muted-foreground)` |
| `--ui-table-head-bg` | `transparent` | `color-mix(in oklab, var(--muted) 40%, transparent)` |
| `--ui-table-row-height` | `auto` | `2.75rem` |
| `--ui-table-row-hover` | `color-mix(in oklab, var(--muted) 50%, transparent)` | `transparent` |
| `--ui-card-title-size` | `1rem` | `0.875rem` |
| `--ui-card-title-weight` | `500` | `500` |
| `--ui-card-description-size` | `0.875rem` | `0.8125rem` |
| `--ui-radius-popup` | `var(--radius-lg)` | `12px` |
| `--ui-shadow-popup` | `var(--shadow-md), 0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent)` | `0 4px 12px rgb(0 0 0 / .08), 0 0 0 1px var(--border)` |
| `--ui-popup-padding` | `0.625rem` | `0.75rem` |
| `--ui-select-item-height` | `auto` | `2rem` |
| `--ui-select-item-size` | `0.875rem` | `0.8125rem` |
| `--ui-select-padding` | `0` | `0.25rem` |
| `--ui-select-highlight` | `var(--accent)` | `var(--muted)` |
| `--ui-select-highlight-fg` | `var(--accent-foreground)` | `var(--foreground)` |
| `--ui-menu-padding` | `0.25rem` | same as customer |
| `--ui-menu-item-radius` | `var(--radius-md)` | `5px` |
| `--ui-menu-shortcut-font` | `var(--font-sans)` | `var(--font-mono)` |
| `--ui-primary-hover` | `color-mix(in oklch, var(--primary) 80%, transparent)` | `color-mix(in oklch, var(--primary), black 8%)` |
| `--ui-focus-ring` | `3px` | `2px` |
| `--ui-tooltip-radius` | `var(--radius-md)` | `6px` |
| `--ui-tooltip-padding` | `0.375rem 0.75rem` | `4px 8px` |
| `--ui-radius-modal` | `var(--radius-xl)` | `12px` |
| `--ui-shadow-modal` | `0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent)` | `0 4px 12px rgb(0 0 0 / .08), 0 0 0 1px var(--border)` |
| `--ui-modal-backdrop` | `rgb(0 0 0 / 0.1)` | `rgb(0 0 0 / .4)` |
| `--ui-modal-blur` | `var(--blur-xs, 4px)` | `0px` |
| `--ui-modal-title-weight` | `500` | `600` |
| `--ui-modal-heading-size` | `1.125rem` | `var(--text-callout)` |
| `--ui-modal-heading-weight` | `600` | `600` |
| `--ui-modal-description-size` | `0.875rem` | `var(--text-footnote)` |
| `--ui-modal-duration` | `100ms` | `150ms` |
| `--ui-modal-scale` | `0.95` | `.96` |
| `--ui-modal-ease` | `ease` | `var(--ease-soft)` |
| `--ui-tabs-size` | `0.875rem` | `var(--text-footnote)` |
| `--ui-tabs-weight` | `500` | `500` |
| `--ui-tabs-list-inset` | `3px` | `2px` |
| `--ui-tabs-line-inset` | `3px` | `0px` |
| `--ui-tabs-rule-width` | `0px` | `1px` |
| `--ui-tabs-indicator-offset` | `3px` | `-2px` |
| `--ui-tabs-indicator-height` | `2px` | `2px` |
| `--ui-card-ring` | not set | `var(--border)` |

### 3.9 Shadow

Use `--ui-shadow-popup` for menus and popovers, and `--ui-shadow-modal` for dialogs. In admin, cards are separated by a border, not a shadow.

### 3.10 Motion

| Use | Value |
|---|---|
| Things that settle: panels, sliding parts | `--ease-soft`: `cubic-bezier(0.22, 1, 0.36, 1)` |
| Presses and pops, customer screens only | `--ease-spring`: `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| Dialog open and close | `--ui-modal-duration`: 100ms customer, 150ms admin |
| Small state changes outside admin | 150ms (`duration-150`), the most used duration |
| Hover and press in admin | None. `tokens.css` turns transitions off on buttons, links, rows and menu items |
| Loading shimmer in admin | 1.6s linear loop, off under reduced motion |

Every animation needs a reduced motion version.

## 4. Components

Icons come from `lucide-react`. Import each admin part from `@foundry/ui/admin/<name>`; there is no single import for all of them. The fuller guide is `packages/ui/skills/admin-kit/SKILL.md`.

### 4.1 Pick the component by content (admin)

| You are showing | Use |
|---|---|
| Rows with a name, some detail and one or two actions | `Entity` in `EntityList` |
| Many rows with columns to compare | `Table`, or `ResourceTable` for row links and row menus |
| Read-only facts | `Description` in `DescriptionList` |
| A setting with its own Save | `SettingsCard` or `Fieldset` |
| 2 to 6 choices that each need explaining | `ChoiceboxGroup` |
| 2 to 4 plain choices | `RadioGroup` |
| The state of a record | `Badge` |
| The state of a deployment, and nothing else | `StatusDot` |
| A number against a limit | `Gauge` or `Progress` |
| A warning or a checklist in the page | `Note` |
| A value to copy | `TextWithCopyButton` |
| Nothing to show | `EmptyState` |

Do not wrap one read-only value or one switch in a card.

### 4.2 Buttons

| Admin variant | Use for |
|---|---|
| `default` | The one primary action |
| `secondary` | Other actions (outlined) |
| `tertiary` | Quiet actions such as Cancel (no border) |
| `error` | Destructive actions |
| `warning` | Risky actions that can be undone |

The base button in `@foundry/ui/button` names these differently: `default`, `outline`, `ghost`, `destructive`, plus `secondary` (grey fill) and `link`. So `secondary` means outlined in admin and grey fill elsewhere.

Heights: 24px `xs`, 28px `sm`, 32px default, 36px `lg`. On touch screens `sm` grows to 40px, and default and `lg` grow to 44px. `xs` does not grow, so do not use it for a main touch target.

### 4.3 Toggle and Switch are named the other way round in admin

| You need | Admin component |
|---|---|
| On or off | `Toggle` |
| One of a few views | `Switch` with `SwitchControl` |

### 4.4 Badges

Admin badges are one pill shape: 20px tall (18px for `sm`), 11px text, weight 500. Fill is 14% of the tone. Text is 55% tone and 45% foreground, which the code comment says is needed to stay above 4.5:1. Pass a variant and never set the badge's own colours. Success and warning badges add their icon for you. A `red` badge does not, so its word must say what is wrong.

### 4.5 Realm components in `@foundry/design-system`

`PageShell`, `PageHeader`, `SectionCard`, `StatCard`, `StatBar`, `BottomNav`, `FilterBar`, `FilterPill`, `DataTable`, `ResponsiveDialog`, `EmptyState`, skeletons and the event calendar. They appear in Realm's staff dashboards and on its customer pages. **Proposed:** new admin screens use the admin kit first, and these only where the kit has no equivalent (for example the event calendar). Some need styles that only certain apps define (gap G5).

## 5. Patterns

**Page.** Top bar with breadcrumbs, then the title, a short description and the actions on the right. The browser tab reads `Page · App`. `AppShell` adds the "Skip to content" link.

**List.** `Toolbar` with search, then filters, then the primary action last. Pressing `/` focuses search. The table sits below, then the pager. Filters live in the URL so a view can be shared. Changing a filter returns to page one.

**Table.** Numbers align right with `tabular-nums`. Mark less important columns `secondary`; they hide on phones. If a row opens something, the whole row is the link and it highlights on hover. Rows that do not open do not highlight. **Proposed:** status and row actions are always visible without sideways scrolling, at every width. If they do not fit, cut the long text column first, then hide `secondary` columns. Never hide the action.

**Create or edit.** `ResponsiveDialog`: a dialog on desktop and a drawer from the top on phones. In the design-system version, customer task sheets can pass `direction="bottom"`.

**One-time secret.** `CreateDialog` can lock while a secret is on screen, so only Done closes it.

**Confirm.** Use `ConfirmDialog`. Cancel on the left has the focus. The confirm button repeats the action as verb plus noun, for example "Remove member". While it runs, the dialog stays open. If it fails, the error shows inside the dialog. For something that cannot be undone, pass `typed` so the person types the exact name.

**Feedback.**

| Situation | Show |
|---|---|
| An action worked | Toast |
| An action failed, no dialog open | Toast with a plain message |
| An action failed inside a dialog | Inline in the dialog |
| Something to know about this section | `Note` |
| Something to know about the whole page or product | `Banner` |
| The page could not load | `ErrorState` with Retry |
| No permission | `DeniedState` |

**Loading.** Use a skeleton with the same shape as the real content, so nothing jumps. Compose the shared skeletons. Do not draw a new one for each page.

**Empty.** An icon, a title, one line of help and, if there is something to do, one action. **Proposed:** when the toolbar already shows the primary action, leave the button out of the empty state. Say "match" only when a search or filter is on.

**Global create menu.** **Proposed:** a menu such as Relay's "Add New" may stay in the top bar on every page. It uses the outline style and does not count as the page's primary action.

**Accessibility, every screen.** A visible focus ring. An `aria-label` on every icon-only button. Real `button` and `a` elements. 44px touch targets for main actions. `role="alert"` for errors. Colour never on its own.

## 6. Voice and tone

Plain, calm and brief. Write for a busy person running a business.

| Rule | Write | Not |
|---|---|---|
| Sentence case | Invite a team member | Invite Team Members |
| Buttons are verb plus noun | Remove member | OK, Yes, Submit |
| Say what happened, then what to do | Could not copy. Select the link and copy it by hand. | Failed to save |
| Success is short and past tense | Invite sent | Your invite has been sent successfully! |
| Leave out "please", "sorry" and "oops" | Something went wrong. Try again. | Please try again. |
| Working state uses the verb and one ellipsis character | Saving… | Loading... |
| A no-access message says who can help | Ask an admin to give you access to this page. | Access denied |

- The standard fallback error is "Something went wrong. Try again."
- Map known server codes to plain words with `createErrorText`. Show a server message only when it is a validation error written for people. Never print any other server message.
- Placeholders are examples or a short prompt. They never replace a label.
- **Proposed:** spell it "organization" in all shared screens, matching the component names and labels.
- **Proposed:** write "Could not", not "Couldn't" or "Failed to".

Tone by moment: neutral for routine work, direct and specific before something destructive, helpful and free of blame when something fails. Customer brands may be warmer, but the rules above still hold.

## 7. Do and don't

| Do | Don't |
|---|---|
| Use token names | Write hex values or `bg-red-500` |
| Use the 20 type sizes | Write `text-[11px]` or add a size |
| Keep one default button per view | Give two buttons equal weight |
| Put a word or icon with every status colour | Signal state with colour alone |
| Pass a badge variant | Restyle a badge with classes |
| Change the look through tokens | Copy a component to change its radius |
| Use the shared empty, error and loading states | Leave a blank area or a lone spinner |
| Use `@foundry/ui/admin/*` for new admin work | Import `@foundry/console` |
| Check light, dark, phone, keyboard and reduced motion | Check only desktop in one theme |

## 8. Gaps: where the code disagrees with itself

Until a gap is fixed, follow the "For now" column.

| # | Gap | Evidence | For now |
|---|---|---|---|
| G1 | Foundry now ships the admin palette, but Relay, Caravan and `realm/apps/a6n` still hold hand copies, and Relay's lacks 26 tokens. The admin-kit guide says `success` and `warning` come from `tokens.css`; they are in `admin.css` | `themes/src/admin.css`; the three app stylesheets; `admin-kit/SKILL.md` last section | Import `@foundry/themes/admin.css`. Do not add another copy |
| G2 | Missing `success`, `warning` or `info` fails in two ways. `Note`, `Banner` and others fall back to the foreground colour; the base badge has no fallback | `ui/src/admin/note.tsx:11`, `ui/src/badge.tsx:9-11` | On admin screens import `admin.css`, which defines all three. Customer apps must define them |
| G3 | Shared code uses sizes outside the 20-size scale: `text-xs`, `text-base`, `text-xl`, `text-3xl`, `text-[11px]`, `text-[8px]` | `ui/src/admin/page-header.tsx:66`, `filter-params.tsx`, `keyboard-input.tsx:40`, `gauge.tsx:22` | In new work use `caption` for `text-xs` and `callout` for `text-base`; the sizes are equal |
| G4 | The page title differs: `text-3xl` in the admin kit, `text-2xl` growing to `title-1` in design-system | the two `page-header.tsx` files | Use the header of the package you are in |
| G5 | Design-system components use classes that foundry never defines. `font-pixel-circle`, `hover-lift`, `icon-pop` and `nums` are styled only in Tiffin Grab; `card-glow` only in Tiffin Grab and Xplorers; `text-ok` and `text-bad` need app tokens | `stat-card.tsx`, `card.tsx`, `page-header.tsx` in design-system | Check these components in your app before relying on them |
| G6 | Fonts differ. Foundry says Allo; Caravan's admin uses Geist and does not import `font.css`; Relay's docs site also uses Geist | `caravan/apps/caravan/src/styles.css:2-13` | New work uses Allo |
| G7 | Default theme differs. The kit README says dark; `@foundry/themes` follows the system setting | `ui/src/admin/README.md`, `themes/src/theme-init-script.ts` | Use one theme script per app, never both. **Proposed:** admin opens dark, which Relay already does; customer pages follow the system setting |
| G8 | Two typed-confirmation dialogs behave differently. `ConfirmDialog` focuses Cancel and adds "…" while working; `DestructiveActionModal` focuses the text box and shows a spinner | `confirm-dialog.tsx:97`, `destructive-action-modal.tsx:79` | Use `ConfirmDialog` with `typed` |
| G9 | "Admin is monochrome", but the settings directory uses raw red, orange, green, sky and blue icon tiles | `ui/src/admin/settings-directory.tsx` | Do not copy that pattern |
| G10 | The drawer backdrop is fixed at 50% black instead of using `--ui-modal-backdrop` | `ui/src/drawer.tsx:38` | Accept it |
| G11 | In dark mode with the admin palette, destructive button text is 4.33:1 on hover, and 4.44:1 at rest on a `muted` surface, under 4.5:1. The `input` border is 1.19:1 against white, under the 3:1 asked of control outlines. Theo's Relay audit confirmed the border on screen. Light destructive buttons are fixed (5.83:1, and 5.00:1 on hover), and so are light destructive badges | worked out from `ui/src/button.tsx` and the 3.2 values | In dark mode, keep destructive buttons off `muted` surfaces |
| G12 | Copy is mixed: "organisation" and "organization"; "Invite Team Members" and "Invite a team member"; "Could not" and "Couldn't"; "..." and "…" | `ui/src/admin/org/*`, `ui/src/admin/address-input.tsx:293`, `crm/src/user-invite-dialog.tsx:50` | Follow section 6 |
| G13 | Eight shared places show whatever message an error carries, so raw server text can reach people. The three wallet forms are fixed | `ui/src/file-upload.tsx:382`, `ui/src/admin/confirm-dialog.tsx:90`, `destructive-action-modal.tsx:66`, `design-system/src/message-composer.tsx:83`, `crm/src/user-invite-dialog.tsx:50`, `org-access/role-chips.tsx:53`, `org-roles/org-role-dialog.tsx:59`, `auth-ui/src/resend-code.tsx:45` | Follow `crm/src/wallet/error-text.ts`. Pass these parts only errors written for people |
| G14 | Parts with the same name have different props. `EmptyState` takes `title` and `description` in the kit but one `message` in design-system. `PageHeader`, `ResponsiveDialog` and `SearchInput` also exist twice | `ui/src/admin/`, `design-system/src/` | Match the package the rest of that screen uses; do not mix the two on one page |
| G15 | `packages/console` has fallen behind the kit in at least 13 files. Caravan still depends on it, and Realm uses both | `packages/console/src` against `packages/ui/src/admin` | Import the kit |

## 9. Proposed code changes

In the order I would do them. Parts already done are marked.

1. **Delete the app copies of the admin palette** and import `@foundry/themes/admin.css`. Shipping the file is done. Closes G1, and G2 for admin.
2. **Move Caravan and the rest of Realm to `@foundry/ui/admin`**, then delete `packages/console`. Closes G15.
3. **Fix the remaining contrast**: mix 25% white into dark destructive button text, and add a `--control-border` token for the edge of inputs, selects, checkboxes and radios: `#8a8a8a` in light and `#666666` in dark, at least 3.03:1 on `background`, `card` and `muted`. Do not darken `--input` itself: it also fills switches and dark fields. Light mode text is done. Closes G11.
4. **Hide raw errors in the eight places in G13**, using the wallet pattern, and make the shared copy consistent. Closes G12 and G13.
5. **Move `nums`, `card-glow`, `hover-lift`, `icon-pop` and the pixel font into foundry**, or drop them from shared components. Closes G5.
6. **Make one typed-confirmation dialog**, keeping `ConfirmDialog`. Closes G8.
7. **Replace off-scale text sizes** and agree one page title size. Closes G3 and G4.
8. **Use `--ui-modal-backdrop` in the drawer, and neutral tiles in the settings directory.** Closes G9 and G10.
9. **Set the default theme** to dark for admin and system for customer pages, and replace the app copies of the theme script with the kit's `themeBootScript`. Closes G7.
10. **Rename or merge the duplicate design-system parts.** Closes G14.
11. **Move Caravan to Allo**, or record Geist as a deliberate exception. Closes G6.

## 10. Not covered yet

- Running screens other than the Relay console. Theo audited that one: the Relay console audit, 2026-12-26. The rest of this page comes from reading code.
- Marketing sites, email, charts and illustration.
- Rays, which has no code link to foundry.

Questions and reviews: message Iris (`iris-my3eykyz`).
