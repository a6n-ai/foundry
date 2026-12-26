import { Fragment, type ReactNode } from "react"
import { Link } from "react-email"
import type { Inline } from "../content"
import type { Theme } from "../theme"
import { linkProblem } from "../validate"
import { token } from "../variables"

/** A colour from a block, or the fallback when it is unset or not a plain hex value. */
export const hex = (value: unknown, fallback: string): string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback

/** The href when an email may carry it, otherwise undefined. */
export const safeHref = (value: unknown): string | undefined =>
  typeof value === "string" && linkProblem(value) === null ? value.trim() : undefined

const lines = (text: string): ReactNode =>
  text.split("\n").map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ))

function styled(text: string, styles: Record<string, unknown>): ReactNode {
  let node = lines(text)
  if (styles.code) node = <code>{node}</code>
  if (styles.strike) node = <s>{node}</s>
  if (styles.underline) node = <u>{node}</u>
  if (styles.italic) node = <em>{node}</em>
  if (styles.bold) node = <strong>{node}</strong>
  const color = hex(styles.textColor, "")
  return color ? <span style={{ color }}>{node}</span> : node
}

export function renderInline(items: Inline[], theme: Theme): ReactNode {
  return items.map((item, i) => {
    if (item.type === "text") return <Fragment key={i}>{styled(item.text, item.styles)}</Fragment>
    if (item.type === "variable") return <Fragment key={i}>{token(item.props.name, item.props.fallback)}</Fragment>
    const href = safeHref(item.href)
    const label = renderInline(item.content, theme)
    return href ? (
      <Link key={i} href={href} style={{ color: theme.link, textDecoration: "underline" }}>
        {label}
      </Link>
    ) : (
      <Fragment key={i}>{label}</Fragment>
    )
  })
}
