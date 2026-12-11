"use client"

import * as React from "react"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { cn } from "../cn"
import {
  Table as BaseTable,
  TableBody as BaseTableBody,
  TableCell as BaseTableCell,
  TableHead as BaseTableHead,
  TableHeader as BaseTableHeader,
  TableRow as BaseTableRow,
} from "../table"
import { Button, type ButtonProps } from "./button"

export function TableRoot({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="table-root"
      className={cn("min-w-0 w-full rounded-(--ui-table-frame-radius)", className)}
      {...props}
    />
  )
}

export type TableProps = React.ComponentProps<typeof BaseTable>

export function Table({ className, ...props }: TableProps) {
  return <BaseTable className={cn("min-w-0", className)} {...props} />
}

export function TableColgroup(props: React.ComponentProps<"colgroup">) {
  return <colgroup {...props} />
}

export function TableCol(props: React.ComponentProps<"col">) {
  return <col {...props} />
}

export function TableHeader({
  className,
  ...props
}: React.ComponentProps<typeof BaseTableHeader>) {
  return <BaseTableHeader className={className} {...props} />
}

export type TableBodyProps = React.ComponentProps<typeof BaseTableBody> & {
  striped?: boolean
  bordered?: boolean
  interactive?: boolean
  virtualize?: boolean
}

export function TableBody({
  striped = false,
  bordered = false,
  interactive = false,
  virtualize: _virtualize,
  className,
  ...props
}: TableBodyProps) {
  return (
    <BaseTableBody
      data-striped={striped || undefined}
      data-bordered={bordered || undefined}
      data-interactive={interactive || undefined}
      className={cn(
        striped && "[&_tr:nth-child(even):not(:hover):not([data-state=selected])]:bg-muted/30",
        bordered && "[&_td]:border-r [&_td:last-child]:border-r-0",
        interactive && "[&_tr]:transition-none [&_tr:not([data-table-empty]):hover]:bg-muted/60",
        className
      )}
      {...props}
    />
  )
}

export function TableRow({
  className,
  ...props
}: React.ComponentProps<typeof BaseTableRow>) {
  return <BaseTableRow className={cn("transition-none", className)} {...props} />
}

export function TableHead({
  className,
  ...props
}: React.ComponentProps<typeof BaseTableHead>) {
  return <BaseTableHead className={cn("min-w-0", className)} {...props} />
}

export function TableCell({
  className,
  ...props
}: React.ComponentProps<typeof BaseTableCell>) {
  return <BaseTableCell className={cn("min-w-0", className)} {...props} />
}

export function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className)}
      {...props}
    />
  )
}

export type ShowMoreProps = Omit<ButtonProps, "children"> & {
  expanded?: boolean
  noBorder?: boolean
  children?: React.ReactNode
}

export function ShowMore({
  expanded = false,
  noBorder = false,
  className,
  children,
  ...props
}: ShowMoreProps) {
  return (
    <Button
      variant={noBorder ? "tertiary" : "secondary"}
      suffix={
        expanded ? (
          <ChevronUpIcon className="size-3.5" />
        ) : (
          <ChevronDownIcon className="size-3.5" />
        )
      }
      className={cn("mx-auto", className)}
      {...props}
    >
      {children ?? (expanded ? "Show Less" : "Show More")}
    </Button>
  )
}
