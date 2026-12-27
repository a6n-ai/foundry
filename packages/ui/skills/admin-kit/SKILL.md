---
name: admin-kit
description: Use when building or changing an admin screen with @foundry/ui. Picks the admin component for each kind of content, explains the Toggle and Switch names, and places the one primary action of a view.
metadata:
  type: core
  library: "@foundry/ui"
  library_version: "0.0.0"
---

# Foundry admin kit

Import each part from `@foundry/ui/admin/<name>`. There is no barrel import.

These parts are for admin screens only. Do not use them on customer screens.

## Which component for which content

| Content | Import from `@foundry/ui/admin/` | Components |
|---|---|---|
| Row with a name, metadata and 1-2 actions (members, keys, domains) | `entity` | `EntityList`, `Entity`, `EntityContent` |
| Many rows with comparable columns | `table` | `TableRoot`, `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell` |
| Read-only facts (key and value grid) | `description` | `DescriptionList`, `Description` |
| Editable setting with its own Save | `settings-card` or `fieldset` | `SettingsCard`; `Fieldset` and its `Fieldset*` parts |
| 2-6 choices that each need a description | `choicebox` | `ChoiceboxGroup`, `ChoiceboxGroupItem` |
| 2-4 plain labels | `radio` | `RadioGroup`, `RadioGroupItem` |
| State of a record | `badge` | `Badge` |
| State of a deployment only | `status-dot` | `StatusDot` |
| Ratio against a limit | `gauge` or `progress` | `Gauge`, `Progress` |
| Warning or checklist | `note` | `Note` |
| Copyable value (DNS record, secret, id, URL) | `text-with-copy-button`, `middle-truncate` | `TextWithCopyButton`, `MiddleTruncate` |
| Nothing to show (blank, no results, permission, error) | `empty-state` | `EmptyState` |

`ResourceTable` from `resource-table` builds a table from `columns` and `rows`, with row links and row menus. It always adds a `#` column. Compose `table` when the screen must not number its rows.

Do not wrap one read-only value or one switch in a card.

## Toggle and Switch

The names follow Geist, not this package's older primitives.

| You need | Use | It is |
|---|---|---|
| On or off | `Toggle` from `@foundry/ui/admin/toggle` | our switch. `checked`, `onChange(checked: boolean)` |
| One of a few modes of a control or form | `Switch` and `SwitchControl` from `@foundry/ui/admin/switch` | our toggle group. `value`, `onChange(value: string)` |
| One of a few views of a list | `FilterPills` from `@foundry/ui/admin/filter-pills` | round pills with counts. `pills`, `more`, `value`, `onChange(value)` |
| One of a few sections of a page | `SearchTabs` from `@foundry/ui/admin/search-tabs` | underlined tabs with counts, kept in the URL |

## One primary action per view, placed last

A view has one `Button` with the default variant. Every other button is `secondary`, `tertiary` or `error`.

| View | Place of the primary action |
|---|---|
| List | Last child of `Toolbar` (`@foundry/ui/admin/toolbar`) |
| Detail | `actions` of `PageHeader` (`@foundry/ui/admin/page-header`), after the other actions |
| A section's own add | `CardAction` (`@foundry/ui/card`) in that section's card header |

## Example

```tsx
import { Badge } from "@foundry/ui/admin/badge"
import { Button } from "@foundry/ui/admin/button"
import { Entity, EntityContent, EntityList } from "@foundry/ui/admin/entity"
import { Switch, SwitchControl } from "@foundry/ui/admin/switch"
import { TextWithCopyButton } from "@foundry/ui/admin/text-with-copy-button"
import { Toggle } from "@foundry/ui/admin/toggle"
import { SearchInput, Toolbar } from "@foundry/ui/admin/toolbar"

export function Domains({ query, setQuery }: { query: string; setQuery: (value: string) => void }) {
  return (
    <>
      <Toolbar search={<SearchInput value={query} onChange={setQuery} />}>
        <Button variant="secondary">Export</Button>
        <Button>Add domain</Button>
      </Toolbar>
      <EntityList>
        <Entity right={<Badge variant="green">Verified</Badge>}>
          <EntityContent title="example.com" description="Sending domain" />
          <TextWithCopyButton textToCopy="v=spf1 -all" textLabel="Copy SPF record">
            v=spf1 -all
          </TextWithCopyButton>
        </Entity>
      </EntityList>
      <Toggle checked onChange={(checked: boolean) => checked}>
        Track opens
      </Toggle>
      <Switch aria-label="View" defaultValue="list" onChange={(value: string) => value}>
        <SwitchControl value="list" label="List" />
        <SwitchControl value="grid" label="Grid" />
      </Switch>
    </>
  )
}
```

## Colour and meaning

Admin is monochrome except `destructive`, `success` and `warning`. The last two come from `@foundry/themes/tokens.css`. Keep the icon or text with every status colour.
