import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../table"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"
import type { ReactNode } from "react"
import { ConsoleLink, type ConsoleLinkProps } from "./router"
import { type RowAction, RowMenu } from "./row-menu"

const KIND = { name: "font-medium", mono: "font-mono text-xs", url: "break-all font-mono text-xs", time: "text-xs tabular-nums" } as const

// WebKit ignores `position: relative` on a table row, so one link stretched over the row would cover the whole
// table there and every click would open the last row. Each cell carries its own link instead; only the first is
// announced and takes focus.
// Only real controls sit above the links; text, names and badges fall through to them.
const ROW_LINK =
  "hover:bg-muted/50 has-[[data-row-link]:focus-visible]:bg-muted/50 [&_td:has(>[data-row-link])]:relative [&_td_:is(a,button,input,select,textarea,label,[role=switch],[role=checkbox],[role=combobox],[role=menuitem]):not([data-row-link])]:relative [&_td_:is(a,button,input,select,textarea,label,[role=switch],[role=checkbox],[role=combobox],[role=menuitem]):not([data-row-link])]:z-10"

export type Column<T> = { header: string; cell: (row: T) => ReactNode; numeric?: boolean; kind?: keyof typeof KIND; secondary?: boolean }

// Secondary columns drop out under sm, so a phone never cuts a cell mid-word.
const cellClass = (c: { numeric?: boolean; secondary?: boolean }) =>
  [c.numeric && "text-right tabular-nums", c.secondary && "hidden sm:table-cell"].filter(Boolean).join(" ") || undefined

const inset = "px-4 pb-4 in-data-[slot=card-content]:p-0"

export function CellWhen({ when, text }: { when: string; text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="tabular-nums" />}>{text}</TooltipTrigger>
      <TooltipContent>{when}</TooltipContent>
    </Tooltip>
  )
}

type ResourceTableProps<T> = {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  empty: ReactNode
  label?: string
  offset?: number
} & (
  | { rowHref?: undefined; menu?: undefined; rowLabel?: (row: T) => string }
  | { rowHref?: (row: T) => ConsoleLinkProps; menu?: (row: T) => RowAction[]; rowLabel: (row: T) => string }
)

export function ResourceTable<T>({ columns, rows, rowKey, empty, rowHref, rowLabel, menu, label, offset = 0 }: ResourceTableProps<T>) {
  if (rows.length === 0)
    return (
      <div className={inset}>
        <Table aria-label={label}>
          <TableBody>
            <TableRow data-table-empty>
              <TableCell colSpan={columns.length + 1 + (menu ? 1 : 0)}>
                {typeof empty === "string" ? <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p> : empty}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    )
  return (
    <div className={inset}>
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">#</TableHead>
            {columns.map((c) => (
              <TableHead key={c.header} className={cellClass(c)}>
                {c.header}
              </TableHead>
            ))}
            {menu ? (
              <TableHead className="w-10">
                <span className="sr-only">Actions</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const href = rowHref?.(row)
            const spare = href ? <ConsoleLink {...href} data-row-link aria-hidden tabIndex={-1} className="absolute inset-0 outline-none" /> : null
            return (
              <TableRow key={rowKey(row)} className={href ? ROW_LINK : undefined}>
                <TableCell className="w-10 text-muted-foreground tabular-nums">
                  {offset + index + 1}
                  {spare}
                </TableCell>
                {columns.map((c, i) => (
                  <TableCell key={c.header} className={cellClass(c)}>
                    {c.kind ? <span className={KIND[c.kind]}>{c.cell(row)}</span> : c.cell(row)}
                    {href && i === 0 ? (
                      <ConsoleLink
                        {...href}
                        data-row-link
                        aria-label={`Open ${rowLabel?.(row)}`}
                        className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                      />
                    ) : (
                      spare
                    )}
                  </TableCell>
                ))}
                {menu ? (
                  <TableCell className="w-10 py-0 text-right">
                    <RowMenu actions={menu(row)} label={`${rowLabel?.(row)} actions`} />
                  </TableCell>
                ) : null}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
