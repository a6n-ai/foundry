import { Button } from "@foundry/ui/admin/button"
import { Textarea } from "@foundry/ui/admin/textarea"
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react"
import { useId, useRef, useState } from "react"
import type { Surface } from "../content"
import { SOCIAL_NETWORKS } from "../email/blocks"
import { FOOTER_LAYOUTS, type FooterLayout, footerLayout } from "../footer"
import type { Theme } from "../theme"
import { AlignField, ColorField, Group, NumberField, TextField } from "./fields"
import { IMAGE_TYPES, uploadInto } from "./images"
import { type EmailEditor, FooterLook } from "./schema"

type SelectedBlock = EmailEditor["document"][number]
type Upload = (file: File) => Promise<string>

const NAMES: Record<string, string> = {
  paragraph: "Text", heading: "Heading", bulletListItem: "Bullet list", numberedListItem: "Numbered list", quote: "Quote", divider: "Divider", table: "Table",
  picture: "Image", button: "Button", section: "Section", columnList: "Columns", column: "Column", social: "Social links", footer: "Unsubscribe footer", html: "HTML",
  preferences: "Preferences",
}
const LINK_HINT = "A web address, mailto:, tel: or a variable like {{unsubscribe_url}}."

function ImageFields({ editor, block, upload }: { editor: EmailEditor; block: SelectedBlock & { type: "picture" }; upload: Upload }) {
  const input = useRef<HTMLInputElement>(null)
  const last = useRef<File | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const { props } = block
  const set = (next: Partial<typeof props>) => editor.updateBlock(block.id, { type: "picture", props: next })
  const send = async (file: File) => {
    last.current = file
    setProblem(null)
    setProblem(await uploadInto(editor, block.id, file, upload))
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        aria-label="Image file"
        accept={IMAGE_TYPES.join(",")}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) void send(file)
        }}
      />
      <Button variant="secondary" loading={props.status === "uploading"} onClick={() => input.current?.click()}>{props.src ? "Replace image" : "Upload image"}</Button>
      {problem && (
        <div role="alert" className="flex items-center justify-between gap-2 text-sm text-destructive">
          <span>{problem}</span>
          {props.status === "failed" && last.current && <Button variant="tertiary" onClick={() => void send(last.current!)}>Retry</Button>}
        </div>
      )}
      <TextField label="Description" value={props.alt} hint="Read aloud by screen readers, and shown when images are off." onChange={(alt) => set({ alt })} />
      <TextField label="Link" value={props.href} placeholder="https://" onChange={(href) => set({ href })} />
      <NumberField label="Width" value={props.width ?? 600} min={16} max={800} onChange={(width) => set({ width })} />
      <NumberField label="Corners" value={props.radius} min={0} max={40} onChange={(radius) => set({ radius })} />
      <AlignField value={props.textAlignment} onChange={(textAlignment) => set({ textAlignment })} />
    </>
  )
}

function HtmlField({ code, onChange }: { code: string; onChange: (code: string) => void }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-muted-foreground">HTML code</label>
      <Textarea id={id} rows={14} spellCheck={false} className="font-mono text-xs" value={code} onChange={(event) => onChange(event.target.value)} />
      <p className="text-xs text-muted-foreground">Scripts never run in email, so they are not shown here.</p>
    </div>
  )
}

function Fields({ editor, block, theme, upload }: { editor: EmailEditor; block: SelectedBlock; theme: Theme; upload: Upload }) {
  switch (block.type) {
    case "picture":
      return <ImageFields key={block.id} editor={editor} block={block as SelectedBlock & { type: "picture" }} upload={upload} />
    case "button": {
      const p = block.props
      const set = (props: Partial<typeof p>) => editor.updateBlock(block.id, { type: "button", props })
      return (
        <>
          <TextField label="Link" value={p.href} placeholder="https://" hint={LINK_HINT} onChange={(href) => set({ href })} />
          <ColorField label="Background" value={p.background ?? theme.button.background} onChange={(background) => set({ background })} />
          <ColorField label="Text" value={p.color ?? theme.button.color} onChange={(color) => set({ color })} />
          <NumberField label="Corners" value={p.radius ?? theme.button.radius} min={0} max={40} onChange={(radius) => set({ radius })} />
          <AlignField value={p.textAlignment} onChange={(textAlignment) => set({ textAlignment })} />
        </>
      )
    }
    case "section": {
      const p = block.props
      const set = (props: Partial<typeof p>) => editor.updateBlock(block.id, { type: "section", props })
      return (
        <>
          <ColorField label="Background" value={p.background} onChange={(background) => set({ background })} />
          <NumberField label="Padding" value={p.padding} min={0} max={80} onChange={(padding) => set({ padding })} />
          <NumberField label="Corners" value={p.radius} min={0} max={40} onChange={(radius) => set({ radius })} />
        </>
      )
    }
    case "columnList":
      return <NumberField label="Gap" value={block.props.gap} min={0} max={80} onChange={(gap) => editor.updateBlock(block.id, { type: "columnList", props: { gap } })} />
    case "column":
      return <NumberField label="Width" value={block.props.width} min={10} max={90} onChange={(width) => editor.updateBlock(block.id, { type: "column", props: { width } })} />
    case "social":
      return (
        <>
          {Object.entries(SOCIAL_NETWORKS).map(([key, label]) => (
            <TextField key={key} label={label} placeholder="https://" value={String(block.props[key as keyof typeof SOCIAL_NETWORKS] ?? "")} onChange={(url) => editor.updateBlock(block.id, { type: "social", props: { [key]: url } })} />
          ))}
          <AlignField value={block.props.textAlignment} onChange={(textAlignment) => editor.updateBlock(block.id, { type: "social", props: { textAlignment } })} />
        </>
      )
    case "html":
      return <HtmlField key={block.id} code={block.props.code} onChange={(code) => editor.updateBlock(block.id, { type: "html", props: { code } })} />
    case "footer":
      return (
        <>
          <p className="text-sm text-muted-foreground">Your postal address and an unsubscribe link. Marketing emails must carry both.</p>
          <div role="radiogroup" aria-label="Footer design" className="fe-footers">
            {(Object.keys(FOOTER_LAYOUTS) as FooterLayout[]).map((layout) => (
              <label key={layout}>
                <input type="radio" name="footer-design" checked={footerLayout(block.props.layout) === layout} onChange={() => editor.updateBlock(block.id, { type: "footer", props: { layout } })} />
                <span aria-hidden><FooterLook layout={layout} /></span>
                {FOOTER_LAYOUTS[layout]}
              </label>
            ))}
          </div>
        </>
      )
    case "paragraph":
    case "heading":
    case "quote":
    case "bulletListItem":
    case "numberedListItem":
      return <AlignField value={"textAlignment" in block.props ? String(block.props.textAlignment) : "left"} onChange={(textAlignment) => editor.updateBlock(block.id, { type: block.type, props: { textAlignment } } as never)} />
    default:
      return null
  }
}

export function BlockPanel({ editor, block, theme, upload }: { editor: EmailEditor; block: SelectedBlock; theme: Theme; upload: Upload }) {
  const parent = editor.getParentBlock(block.id) as SelectedBlock | undefined
  const move = (up: boolean) => {
    editor.setTextCursorPosition(block.id)
    if (up) editor.moveBlocksUp(block.id)
    else editor.moveBlocksDown(block.id)
  }
  return (
    <>
      <Group
        title={NAMES[block.type] ?? "Block"}
        action={
          <div className="flex gap-1">
            <Button svgOnly variant="tertiary" aria-label="Move up" onClick={() => move(true)}><ArrowUp className="size-4" /></Button>
            <Button svgOnly variant="tertiary" aria-label="Move down" onClick={() => move(false)}><ArrowDown className="size-4" /></Button>
            <Button svgOnly variant="tertiary" aria-label="Delete block" onClick={() => editor.removeBlocks([block.id])}><Trash2 className="size-4" /></Button>
          </div>
        }
      >
        <Fields editor={editor} block={block} theme={theme} upload={upload} />
      </Group>
      {/* Columns and sections have nothing to click on once filled, so they are reached from the block inside them. */}
      {parent && <BlockPanel editor={editor} block={parent} theme={theme} upload={upload} />}
    </>
  )
}

const FONTS = [
  ["Arial, Helvetica, sans-serif", "Arial"],
  ["Verdana, Geneva, sans-serif", "Verdana"],
  ["Georgia, 'Times New Roman', serif", "Georgia"],
  ["'Courier New', Courier, monospace", "Courier New"],
] as const

export function ThemePanel({ surface, theme, appTheme, onChange }: { surface: Surface; theme: Theme; appTheme?: Theme; onChange: (theme: Theme) => void }) {
  const id = useId()
  const set = (next: Partial<Theme>) => onChange({ ...theme, ...next })
  const button = (next: Partial<Theme["button"]>) => set({ button: { ...theme.button, ...next } })
  const differs = appTheme && JSON.stringify(appTheme) !== JSON.stringify(theme)
  const known = FONTS.some(([value]) => value === theme.font)
  return (
    <>
      <Group title="Page style" action={differs ? <Button variant="secondary" onClick={() => onChange(appTheme)}>Apply current theme</Button> : undefined}>
        <ColorField label="Page" value={theme.page} onChange={(page) => set({ page })} />
        <ColorField label={surface === "page" ? "Content" : "Email"} value={theme.body} onChange={(body) => set({ body })} />
        <NumberField label="Width" value={theme.width} min={320} max={800} onChange={(width) => set({ width })} />
      </Group>
      <Group title="Text">
        <ColorField label="Text" value={theme.text} onChange={(text) => set({ text })} />
        <ColorField label="Links" value={theme.link} onChange={(link) => set({ link })} />
        <div className="grid grid-cols-[88px_1fr] items-center gap-2">
          <label htmlFor={id} className="text-sm text-muted-foreground">Font</label>
          <select id={id} className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground" value={theme.font} onChange={(event) => set({ font: event.target.value })}>
            {!known && <option value={theme.font}>Custom</option>}
            {FONTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </Group>
      <Group title="Buttons">
        <ColorField label="Background" value={theme.button.background} onChange={(background) => button({ background })} />
        <ColorField label="Text" value={theme.button.color} onChange={(color) => button({ color })} />
        <NumberField label="Corners" value={theme.button.radius} min={0} max={40} onChange={(radius) => button({ radius })} />
      </Group>
    </>
  )
}
