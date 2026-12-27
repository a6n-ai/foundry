import type { CSSProperties, ReactNode } from "react"
import { Button, Column, Heading, Hr, Img, Link, Row, Section, Text } from "react-email"
import type { Block, BlockType, Inline, TableContent } from "../content"
import type { Theme } from "../theme"
import { hex, renderInline, safeHref } from "./inline"
import { footerLayout } from "../footer"

export const STACK_CLASS = "fe-stack"
/** Marks our own email body, so its HTML can be read back into blocks. */
export const EMAIL_CLASS = "fe-email"
// Inline widths win over a plain rule, so stacking needs !important.
export const STACK_CSS = `@media only screen and (max-width: 600px){.${STACK_CLASS}{display:block!important;width:100%!important;padding-left:0!important;box-sizing:border-box}}`

export const SOCIAL_NETWORKS = {
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  website: "Website",
} as const

type Props = { block: Block; theme: Theme }

const inlineOf = (block: Block): Inline[] => (Array.isArray(block.content) ? block.content : [])
const px = (value: unknown, fallback: number, max = 200): number =>
  typeof value === "number" && value >= 0 && value <= max ? value : fallback
const align = (block: Block): "left" | "center" | "right" => {
  const value = block.props.textAlignment
  return value === "center" || value === "right" ? value : "left"
}
// editor.css shows the same sizes while editing.
const HEADING_SIZE: Record<number, number> = { 1: 30, 2: 24, 3: 18 }
const headingLevel = (value: unknown) => (value === 2 || value === 3 ? value : 1)

const textStyle = (block: Block, theme: Theme): CSSProperties => ({
  margin: "0 0 12px",
  fontSize: 16,
  lineHeight: "24px",
  color: hex(block.props.textColor, theme.text),
  textAlign: align(block),
})

const body = ({ block, theme }: Props) => renderInline(inlineOf(block), theme)
const nested = ({ block, theme }: Props) => (block.children.length ? <Blocks blocks={block.children} theme={theme} /> : null)

function EmailTable({ block, theme }: Props) {
  const table = block.content as TableContent | undefined
  if (!table || Array.isArray(table)) return null
  return (
    <table width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: "collapse", margin: "0 0 12px" }}>
      <tbody>
        {table.rows.map((row, r) => (
          <tr key={r}>
            {row.cells.map((cell, c) => {
              const Cell = r < (table.headerRows ?? 0) || c < (table.headerCols ?? 0) ? "th" : "td"
              return (
                <Cell key={c} style={{ border: "1px solid #d4d4d4", padding: 8, textAlign: "left", fontSize: 14, color: theme.text }}>
                  {renderInline(Array.isArray(cell) ? cell : cell.content, theme)}
                </Cell>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Columns({ block, theme }: Props) {
  const widths = block.children.map((column) => px(column.props.width, 50, 100) || 1)
  const total = widths.reduce((sum, width) => sum + width, 0)
  const gap = px(block.props.gap, 16, 80)
  return (
    <Row style={{ margin: "0 0 12px" }}>
      {block.children.map((column, i) => (
        <Column
          key={column.id}
          className={STACK_CLASS}
          style={{ width: `${Math.round((widths[i]! / total) * 10000) / 100}%`, verticalAlign: "top", paddingLeft: i ? gap : 0 }}
        >
          <Blocks blocks={column.children} theme={theme} />
        </Column>
      ))}
    </Row>
  )
}

function Picture({ block }: Props) {
  const src = safeHref(block.props.src)
  if (!src) return null
  const href = safeHref(block.props.href)
  const width = px(block.props.width, 0, 800)
  const image = <Img src={src} alt={String(block.props.alt ?? "")} width={width || "100%"} style={{ maxWidth: "100%", borderRadius: px(block.props.radius, 0) }} />
  return <Section style={{ margin: "0 0 12px" }}>{href ? <Link href={href}>{image}</Link> : image}</Section>
}

function EmailButton({ block, theme }: Props) {
  const label = renderInline(inlineOf(block), theme)
  const href = safeHref(block.props.href)
  const style: CSSProperties = {
    background: hex(block.props.background, theme.button.background),
    color: hex(block.props.color, theme.button.color),
    borderRadius: px(block.props.radius, theme.button.radius),
    padding: "12px 20px",
    fontSize: 16,
  }
  return (
    <Section style={{ margin: "0 0 12px", textAlign: align(block) }}>
      {href ? <Button href={href} style={style}>{label}</Button> : <span style={{ ...style, display: "inline-block" }}>{label}</span>}
    </Section>
  )
}

function Social({ block, theme }: Props) {
  const links = Object.entries(SOCIAL_NETWORKS).flatMap(([key, label]) => {
    const href = safeHref(block.props[key])
    return href ? [{ key, label, href }] : []
  })
  return (
    <Text style={{ ...textStyle(block, theme), fontSize: 14 }}>
      {links.map(({ key, label, href }, i) => (
        <span key={key}>
          {i > 0 && " · "}
          <Link href={href} style={{ color: theme.link }}>{label}</Link>
        </span>
      ))}
    </Text>
  )
}

// Campaign sends replace {{footer}}. Template and automation sends do not, so those footers carry the fields themselves.
function Footer({ block, theme }: Props) {
  if (!block.props.fields) return <div>{"{{footer}}"}</div>
  const layout = footerLayout(block.props.layout)
  return (
    <Text style={{ margin: "24px 0 0", fontSize: 12, lineHeight: "18px", color: "#6b6b6b", textAlign: layout === "left" ? "left" : "center", ...(layout === "line" ? { borderTop: "1px solid #dddddd", paddingTop: 16 } : {}) }}>
      {"{{postal_address}}"}
      {layout === "compact" ? " · " : <br />}
      <Link href="{{unsubscribe_url}}" style={{ color: theme.link }}>Unsubscribe</Link>
    </Text>
  )
}

const ListItem = (props: Props) => (
  <li style={{ ...textStyle(props.block, props.theme), margin: "0 0 4px" }}>
    {body(props)}
    {nested(props)}
  </li>
)

const RENDERERS: Record<BlockType, (props: Props) => ReactNode> = {
  paragraph: (p) => (
    <>
      <Text style={textStyle(p.block, p.theme)}>{body(p)}</Text>
      {nested(p)}
    </>
  ),
  heading: (p) => {
    const level = headingLevel(p.block.props.level)
    const size = HEADING_SIZE[level]!
    return (
      <>
        <Heading as={`h${level}`} style={{ ...textStyle(p.block, p.theme), fontSize: size, lineHeight: `${Math.round(size * 1.25)}px`, fontWeight: 700 }}>{body(p)}</Heading>
        {nested(p)}
      </>
    )
  },
  bulletListItem: ListItem,
  numberedListItem: ListItem,
  quote: (p) => (
    <blockquote style={{ ...textStyle(p.block, p.theme), margin: "0 0 12px", paddingLeft: 12, borderLeft: "3px solid #d4d4d4" }}>
      {body(p)}
      {nested(p)}
    </blockquote>
  ),
  divider: () => <Hr style={{ margin: "16px 0", borderColor: "#d4d4d4" }} />,
  table: EmailTable,
  picture: Picture,
  button: EmailButton,
  section: ({ block, theme }) => (
    <Section style={{ margin: "0 0 12px", background: hex(block.props.background, theme.body), padding: px(block.props.padding, 24), borderRadius: px(block.props.radius, 0) }}>
      <Blocks blocks={block.children} theme={theme} />
    </Section>
  ),
  columnList: Columns,
  column: ({ block, theme }) => <Blocks blocks={block.children} theme={theme} />,
  social: Social,
  footer: Footer,
  preferences: () => <div data-fe-preferences="true" />,
  html: ({ block }) => <div dangerouslySetInnerHTML={{ __html: String(block.props.code ?? "") }} />,
}

const LISTS: Partial<Record<BlockType, "ul" | "ol">> = { bulletListItem: "ul", numberedListItem: "ol" }

export function Blocks({ blocks, theme }: { blocks: Block[]; theme: Theme }): ReactNode {
  const out: ReactNode[] = []
  for (let i = 0; i < blocks.length; ) {
    const first = blocks[i]!
    const render = RENDERERS[first.type]
    if (!render) throw new Error(`No email output for block "${first.type}"`)
    const List = LISTS[first.type]
    let end = i + 1
    if (List) while (blocks[end]?.type === first.type) end++
    const items = blocks.slice(i, end).map((block) => {
      const Render = render
      return <Render key={block.id} block={block} theme={theme} />
    })
    out.push(List ? <List key={`list-${first.id}`} style={{ margin: "0 0 12px", paddingLeft: 24 }}>{items}</List> : items)
    i = end
  }
  return out
}
