import { BlockNoteSchema, defaultBlockSpecs, defaultInlineContentSpecs, defaultStyleSpecs } from "@blocknote/core"
import { createReactBlockSpec, createReactInlineContentSpec } from "@blocknote/react"
import { SOCIAL_NETWORKS } from "../email/blocks"
import { safeHref } from "../email/inline"
import { type FooterLayout, footerLayout } from "../footer"
import type { Surface } from "../content"
import { preferenceView } from "../page"

// An unset prop means "use the email's theme", so a theme change reaches every block nobody restyled.
const optionalNumber = { default: undefined, type: "number" } as const
const optionalString = { default: undefined, type: "string" } as const
const align = { default: "left", values: ["left", "center", "right"] } as const

const column = createReactBlockSpec(
  { type: "column", propSchema: { width: { default: 50 } }, content: "none", layoutOnly: true, placeable: "namedOnly", children: { allow: "blocks", exclude: ["columnList", "section"] } },
  { renderFrame: ({ block, slotRef }) => <div className="fe-column" style={{ flex: `${block.props.width} 1 0` }} ref={slotRef} /> },
)

const columnList = createReactBlockSpec(
  // Without `dissolve: false`, emptying one of two columns would remove the whole layout.
  { type: "columnList", propSchema: { gap: { default: 16 } }, content: "none", layoutOnly: true, children: { allow: ["column"], min: 2, dissolve: false } },
  { renderFrame: ({ block, slotRef }) => <div className="fe-columns" style={{ gap: block.props.gap }} ref={slotRef} /> },
)

const section = createReactBlockSpec(
  { type: "section", propSchema: { background: { default: "#f4f4f5" }, padding: { default: 24 }, radius: { default: 0 } }, content: "none", layoutOnly: true, children: { allow: "blocks", exclude: ["section"] } },
  { renderFrame: ({ block, slotRef }) => <div className="fe-section" style={{ background: block.props.background, padding: block.props.padding, borderRadius: block.props.radius }} ref={slotRef} /> },
)

const button = createReactBlockSpec(
  { type: "button", propSchema: { href: { default: "" }, background: optionalString, color: optionalString, radius: optionalNumber, textAlignment: align }, content: "inline" },
  {
    render: ({ block, contentRef }) => (
      <div style={{ textAlign: block.props.textAlignment, width: "100%" }}>
        <div className="fe-button" style={{ background: block.props.background, color: block.props.color, borderRadius: block.props.radius }} ref={contentRef} />
      </div>
    ),
  },
)

const picture = createReactBlockSpec(
  { type: "picture", propSchema: { src: { default: "" }, alt: { default: "" }, href: { default: "" }, width: optionalNumber, radius: { default: 0 }, textAlignment: align, status: { default: "idle", values: ["idle", "uploading", "failed"] } }, content: "none" },
  {
    render: ({ block }) => {
      const { src, alt, width, radius, textAlignment, status } = block.props
      const url = safeHref(src)
      return (
        <div style={{ textAlign: textAlignment, width: "100%" }}>
          {url ? (
            <img className="fe-picture" src={url} alt={alt} style={{ width: width ?? "100%", borderRadius: radius }} />
          ) : (
            <div className="fe-placeholder" role={status === "failed" ? "alert" : undefined}>
              {status === "uploading" ? "Uploading image…" : status === "failed" ? "Image not uploaded. Select it to try again." : "Select this block to add an image"}
            </div>
          )}
        </div>
      )
    },
  },
)

const socialProps = Object.fromEntries(Object.keys(SOCIAL_NETWORKS).map((key) => [key, { default: "" as string }])) as Record<keyof typeof SOCIAL_NETWORKS, { default: string }>
const social = createReactBlockSpec(
  { type: "social", propSchema: { ...socialProps, textAlignment: align }, content: "none" },
  {
    render: ({ block }) => {
      const names = Object.entries(SOCIAL_NETWORKS).filter(([key]) => block.props[key as keyof typeof SOCIAL_NETWORKS])
      return (
        <div className={names.length ? "fe-social" : "fe-placeholder"} style={{ textAlign: block.props.textAlignment }}>
          {names.length ? names.map(([, label]) => label).join(" · ") : "Select this block to add your social links"}
        </div>
      )
    },
  },
)

export const FooterLook = ({ layout }: { layout: FooterLayout }) => (
  <div className="fe-footer" data-layout={layout}>Your postal address{layout === "compact" ? " · " : <br />}<u>Unsubscribe</u></div>
)

const footer = createReactBlockSpec(
  { type: "footer", propSchema: { fields: { default: true }, layout: { default: "centered" as string } }, content: "none" },
  { render: ({ block }) => <FooterLook layout={footerLayout(block.props.layout)} /> },
)

const PreferencesLook = ({ view }: { view: string }) =>
  preferenceView(view) === "result" ? (
    <div className="fe-preferences">
      <strong>Your choices are saved.</strong>
      <span className="fe-preferences-button" data-quiet>Undo</span>
    </div>
  ) : (
    <div className="fe-preferences">
      <ul>
        <li>Your topics are listed here</li>
        <li>People tick the ones they want</li>
      </ul>
      <span className="fe-preferences-button">Save choices</span>
      <span className="fe-preferences-button" data-quiet>Unsubscribe from everything</span>
    </div>
  )

const preferences = createReactBlockSpec(
  { type: "preferences", propSchema: { view: { default: "choices" as string } }, content: "none" },
  { render: ({ block }) => <PreferencesLook view={block.props.view} /> },
)

const html = createReactBlockSpec(
  { type: "html", propSchema: { code: { default: "" } }, content: "none" },
  {
    render: ({ block }) =>
      block.props.code.trim() ? (
        // No allow-scripts: this markup may come from another person in the workspace. Same-origin only lets us measure it.
        <iframe
          className="fe-html"
          title="Custom HTML"
          sandbox="allow-same-origin"
          tabIndex={-1}
          srcDoc={block.props.code}
          onLoad={(event) => {
            const frame = event.currentTarget
            const height = frame.contentDocument?.documentElement.scrollHeight
            if (height) frame.style.height = `${Math.min(height, 2000)}px`
          }}
        />
      ) : (
        <div className="fe-placeholder">Select this block to add HTML</div>
      ),
  },
)

const variable = createReactInlineContentSpec(
  { type: "variable", propSchema: { name: { default: "" }, fallback: { default: "" } }, content: "none" },
  {
    render: ({ inlineContent }) => (
      <span className="fe-variable" title={inlineContent.props.fallback ? `If empty: ${inlineContent.props.fallback}` : "No fallback text"}>
        {inlineContent.props.name}
      </span>
    ),
  },
)

const { paragraph, heading, bulletListItem, numberedListItem, quote, divider, table } = defaultBlockSpecs
const { bold, italic, underline, strike } = defaultStyleSpecs

export const emailSchema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph, heading, bulletListItem, numberedListItem, quote, divider, table,
    column: column(), columnList: columnList(), section: section(), button: button(),
    picture: picture(), social: social(), footer: footer(), html: html(),
  },
  inlineContentSpecs: { ...defaultInlineContentSpecs, variable },
  styleSpecs: { bold, italic, underline, strike },
})

// Leaving the other blocks out keeps a paste from putting them on a page.
const pageSchema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph, heading, bulletListItem, numberedListItem, quote, divider,
    column: column(), columnList: columnList(), section: section(), button: button(), picture: picture(), preferences: preferences(),
  },
  inlineContentSpecs: { ...defaultInlineContentSpecs, variable },
  styleSpecs: { bold, italic, underline, strike },
})

/** The editor's code is written against the email's blocks; a page has a part of them and one of its own. */
export const schemaFor = (surface: Surface) => (surface === "page" ? (pageSchema as unknown as typeof emailSchema) : emailSchema)

export type EmailEditor = typeof emailSchema.BlockNoteEditor
export type EmailPartialBlock = typeof emailSchema.PartialBlock
