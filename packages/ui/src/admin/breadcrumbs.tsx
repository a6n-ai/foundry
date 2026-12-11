import * as React from "react"
import {
  Breadcrumb as BaseBreadcrumb,
  BreadcrumbItem as BaseBreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../breadcrumb"
import { cn } from "../cn"

export type BreadcrumbProps = React.ComponentProps<typeof BaseBreadcrumb> & {
  type?: "text" | "menu"
  separator?: React.ReactNode
}

export function Breadcrumb({
  type = "text",
  separator,
  className,
  children,
  ...props
}: BreadcrumbProps) {
  const items = React.Children.toArray(children)
  const usesList = items.some((child) => React.isValidElement(child) && child.type === BreadcrumbList)

  return (
    <BaseBreadcrumb
      aria-label="Breadcrumb"
      data-type={type}
      className={cn("min-w-0", className)}
      {...props}
    >
      {usesList ? (
        children
      ) : (
        <BreadcrumbList className={cn(type === "menu" && "gap-1")}>
          {items.map((child, index) => (
            <React.Fragment key={React.isValidElement(child) && child.key != null ? child.key : index}>
              {index > 0 ? <BreadcrumbSeparator>{separator}</BreadcrumbSeparator> : null}
              {child}
            </React.Fragment>
          ))}
        </BreadcrumbList>
      )}
    </BaseBreadcrumb>
  )
}

export type BreadcrumbItemProps = Omit<React.ComponentProps<"li">, "onClick"> & {
  active?: boolean
  disabled?: boolean
  href?: string
  render?: React.ReactElement
  onClick?: React.MouseEventHandler<HTMLElement>
}

export function BreadcrumbItem({
  active = false,
  disabled = false,
  href,
  render,
  onClick,
  className,
  children,
  ...props
}: BreadcrumbItemProps) {
  let content: React.ReactNode
  if (active) {
    content = <BreadcrumbPage className="min-w-0 truncate font-medium">{children}</BreadcrumbPage>
  } else if (disabled) {
    content = (
      <span aria-disabled="true" className="min-w-0 cursor-not-allowed truncate text-muted-foreground/50">
        {children}
      </span>
    )
  } else if (href || render) {
    content = (
      <BreadcrumbLink
        href={href}
        render={render}
        onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
        className="min-w-0 truncate transition-none"
      >
        {children}
      </BreadcrumbLink>
    )
    if (render && children === undefined) {
      content = (
        <BreadcrumbLink
          href={href}
          render={render}
          onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
          className="min-w-0 truncate transition-none"
        />
      )
    }
  } else if (onClick) {
    content = (
      <button
        type="button"
        onClick={onClick}
        className="min-w-0 truncate text-left transition-none hover:text-foreground focus-visible:outline-none focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring/50"
      >
        {children}
      </button>
    )
  } else {
    content = <span className="min-w-0 truncate">{children}</span>
  }

  return (
    <BaseBreadcrumbItem className={cn("min-w-0", className)} {...props}>
      {content}
    </BaseBreadcrumbItem>
  )
}

export { BreadcrumbList, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator }
