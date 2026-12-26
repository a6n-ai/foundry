import type { EditorView } from "@codemirror/view"
import { Button } from "@foundry/ui/admin/button"
import { ConfirmDialog } from "@foundry/ui/admin/confirm-dialog"
import { useIsMobile } from "@foundry/ui/use-mobile"
import { Check, Code2, Copy, Monitor, PencilLine, Settings2, Smartphone, X } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { type EditorContent, parseContent } from "../content"
import { fromHtml, type ImportResult } from "../email/from-html"
import { renderEmail } from "../email/render"
import type { EditorOptions, EmailValue } from "../protocol"
import { type Bridge, useBridge } from "./bridge"
import { Canvas, InsertBar, useEmailEditor } from "./canvas"
import { CodeView, format } from "./code-view"
import { readBlocks } from "./document"
import { BlockPanel, ThemePanel } from "./inspector"
import { Preview } from "./preview"

type Visual = Extract<EditorContent, { mode: "visual" }>
type Tab = "editor" | "code"
type Width = "desktop" | "phone"

const Notice = ({ children }: { children: ReactNode }) => <p role="status" className="m-auto max-w-sm p-6 text-center text-sm text-muted-foreground">{children}</p>

export function App() {
  const bridge = useBridge()
  const { incoming, options } = bridge
  if (!incoming || !options) return <Notice>Loading the editor…</Notice>
  const parsed = parseContent(incoming.value.content)
  if (!parsed.ok) {
    return (
      <Notice>
        {parsed.reason === "newer" ? "This email was made with a newer editor. Reload the page to edit it." : parsed.reason === "too_large" ? "This email is over 500 KB, too large to edit here." : "This email could not be opened. It has not been changed."}
      </Notice>
    )
  }
  return <Workspace key={incoming.epoch} initial={{ ...incoming.value, content: parsed.content }} options={options} bridge={bridge} />
}

function Workspace({ initial, options, bridge }: { initial: EmailValue; options: EditorOptions; bridge: Bridge }) {
  const [value, setValue] = useState(initial)
  const latest = useRef(initial)
  const readOnly = options.readOnly ?? false
  const [tab, setTab] = useState<Tab>(initial.content.mode === "code" ? "code" : "editor")
  // Remounts the canvas or code editor after a conversion, which replaces the whole document.
  const [revision, setRevision] = useState(0)
  const [importing, setImporting] = useState<ImportResult | null>(null)
  const [detaching, setDetaching] = useState(false)
  const { change, beforeConvert } = bridge

  const update = useCallback(
    (next: Partial<EmailValue>) => {
      if (readOnly) return
      latest.current = { ...latest.current, ...next }
      setValue(latest.current)
      change(latest.current)
    },
    [change, readOnly],
  )
  const setContent = useCallback((content: EditorContent) => update({ content }), [update])
  const convert = async (content: EditorContent, to: Tab) => {
    await beforeConvert()
    setContent(content)
    setRevision((n) => n + 1)
    setTab(to)
  }

  const { content } = value
  const openEditor = () => {
    if (content.mode === "visual") return setTab("editor")
    if (!readOnly) setImporting(fromHtml(content.source, content.theme))
  }
  const kept = importing?.unsupported.length ?? 0

  return (
    <div className="fe-app">
      <nav aria-label="Editor mode" className="fe-rail">
        <Button svgOnly variant={tab === "editor" ? "secondary" : "tertiary"} aria-label="Editor" aria-pressed={tab === "editor"} disabled={readOnly && content.mode === "code"} onClick={openEditor}><PencilLine className="size-4" /></Button>
        <Button svgOnly variant={tab === "code" ? "secondary" : "tertiary"} aria-label="Code" aria-pressed={tab === "code"} onClick={() => setTab("code")}><Code2 className="size-4" /></Button>
      </nav>
      {content.mode === "visual" && tab === "editor" ? (
        <VisualTab key={revision} value={value} content={content} options={options} readOnly={readOnly} bridge={bridge} update={update} setContent={setContent} />
      ) : (
        <CodeTab key={`code-${revision}`} value={value} options={options} readOnly={readOnly} update={update} onEditHtml={() => setDetaching(true)} setContent={setContent} />
      )}
      <ConfirmDialog
        open={detaching}
        onOpenChange={setDetaching}
        title="Edit this email as HTML?"
        description="You will edit code instead of blocks. A copy is saved first, so you can go back."
        confirmLabel="Edit HTML"
        destructive={false}
        onConfirm={async () => {
          const { html } = await renderEmail(latest.current.content)
          await convert({ v: 1, surface: "email", mode: "code", theme: latest.current.content.theme, source: html }, "code")
        }}
      />
      <ConfirmDialog
        open={importing !== null}
        onOpenChange={(open) => !open && setImporting(null)}
        title="Edit this email visually?"
        description={`Your HTML becomes blocks. ${kept ? `${kept} ${kept === 1 ? "part stays" : "parts stay"} as HTML because blocks cannot show ${kept === 1 ? "it" : "them"}.` : "Every part can be edited as blocks."} Spacing may change. A copy is saved first, so you can go back.`}
        confirmLabel="Edit visually"
        destructive={false}
        onConfirm={async () => {
          if (importing) await convert(importing.content, "editor")
        }}
      />
    </div>
  )
}

type TabProps = { value: EmailValue; options: EditorOptions; readOnly: boolean; update: (next: Partial<EmailValue>) => void; setContent: (content: EditorContent) => void }

function Envelope({ value, options, readOnly, update }: Omit<TabProps, "setContent">) {
  const field = "min-w-0 flex-1 bg-transparent py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
  return (
    <div className="fe-envelope">
      {options.from && <div className="fe-envelope-row"><span className="fe-envelope-label">From</span><span className="truncate py-2 text-sm text-foreground">{options.from}</span></div>}
      {options.replyTo && <div className="fe-envelope-row"><span className="fe-envelope-label">Reply-To</span><span className="truncate py-2 text-sm text-foreground">{options.replyTo}</span></div>}
      <label className="fe-envelope-row"><span className="fe-envelope-label">Subject</span><input className={field} value={value.subject} readOnly={readOnly} onChange={(event) => update({ subject: event.target.value })} /></label>
      <label className="fe-envelope-row"><span className="fe-envelope-label">Preview text</span><input className={field} value={value.previewText} readOnly={readOnly} placeholder="Shown after the subject in the inbox" onChange={(event) => update({ previewText: event.target.value })} /></label>
    </div>
  )
}

function VisualTab({ content, options, readOnly, bridge, ...rest }: TabProps & { content: Visual; bridge: Bridge }) {
  const { setContent } = rest
  const editor = useEmailEditor(content.blocks, bridge.uploadImage)
  const theme = useRef(content.theme)
  theme.current = content.theme
  const mobile = useIsMobile()
  const [panelOpen, setPanelOpen] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => editor.onChange(() => setContent({ v: 1, surface: "email", mode: "visual", theme: theme.current, blocks: readBlocks(editor) })), [editor, setContent])
  const onSelect = useCallback(() => setSelected(editor.getTextCursorPosition().block.id), [editor])
  const block = selected ? editor.getBlock(selected) : undefined

  const panel = (
    <aside aria-label="Style" className={mobile ? "fe-sheet" : "fe-panel"}>
      {mobile && <div className="flex justify-end p-2"><Button svgOnly variant="tertiary" aria-label="Close style" onClick={() => setPanelOpen(false)}><X className="size-4" /></Button></div>}
      {block && <BlockPanel editor={editor} block={block} theme={content.theme} upload={bridge.uploadImage} />}
      <ThemePanel theme={content.theme} appTheme={options.theme} onChange={(next) => setContent({ ...content, theme: next })} />
    </aside>
  )
  return (
    <>
      <main className="fe-stage" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
        <Envelope options={options} readOnly={readOnly} {...rest} />
        {!readOnly && <InsertBar editor={editor} variables={options.variables} />}
        <Canvas editor={editor} theme={content.theme} variables={options.variables} readOnly={readOnly} upload={bridge.uploadImage} onSelect={onSelect} />
        {mobile && !readOnly && !panelOpen && <div className="fe-style-button"><Button prefix={<Settings2 className="size-4" />} onClick={() => setPanelOpen(true)}>Style</Button></div>}
      </main>
      {!readOnly && (!mobile || panelOpen) && panel}
    </>
  )
}

function CodeTab({ value, options, readOnly, update, setContent, onEditHtml }: TabProps & { onEditHtml: () => void }) {
  const { content } = value
  const [rendered, setRendered] = useState(content.mode === "code" ? content.source : "")
  const [width, setWidth] = useState<Width>("desktop")
  const [copied, setCopied] = useState(false)
  const view = useRef<EditorView | null>(null)
  const editable = content.mode === "code" && !readOnly

  useEffect(() => {
    let current = true
    void renderEmail(content).then((out) => current && setRendered(out.html))
    return () => void (current = false)
  }, [content])
  const copy = async () => {
    await navigator.clipboard.writeText(content.mode === "code" ? content.source : rendered)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <>
      <section aria-label="Code" className="fe-code-pane">
        <div className="flex items-center justify-between gap-2 border-b border-border p-2 pl-4">
          <h2 className="text-sm font-medium text-foreground">HTML</h2>
          <div className="flex gap-1">
            {content.mode === "visual" && !readOnly && <Button variant="secondary" onClick={onEditHtml}>Edit HTML</Button>}
            {editable && <Button variant="tertiary" onClick={() => view.current && format(view.current)}>Format</Button>}
            <Button variant="tertiary" prefix={copied ? <Check className="size-4" /> : <Copy className="size-4" />} onClick={() => void copy()}>{copied ? "Copied" : "Copy"}</Button>
          </div>
        </div>
        <CodeView code={content.mode === "code" ? content.source : rendered} readOnly={!editable} viewRef={view} onChange={(source) => content.mode === "code" && setContent({ ...content, source })} />
      </section>
      <main className="fe-stage">
        <Envelope value={value} options={options} readOnly={readOnly} update={update} />
        <div role="group" aria-label="Preview width" className="flex justify-center gap-1 p-2">
          <Button svgOnly aria-label="Desktop" aria-pressed={width === "desktop"} variant={width === "desktop" ? "secondary" : "tertiary"} onClick={() => setWidth("desktop")}><Monitor className="size-4" /></Button>
          <Button svgOnly aria-label="Phone" aria-pressed={width === "phone"} variant={width === "phone" ? "secondary" : "tertiary"} onClick={() => setWidth("phone")}><Smartphone className="size-4" /></Button>
        </div>
        <Preview html={rendered} variables={options.variables} width={width} />
      </main>
    </>
  )
}
