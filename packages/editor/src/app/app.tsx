import { EditorView } from "@codemirror/view"
import { Button } from "@foundry/ui/admin/button"
import { ConfirmDialog } from "@foundry/ui/admin/confirm-dialog"
import { useIsMobile } from "@foundry/ui/use-mobile"
import { Check, Code2, Copy, Monitor, PencilLine, PanelRight, Settings2, Smartphone, X } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { type EditorContent, parseContent } from "../content"
import { fromHtml, type ImportResult } from "../email/from-html"
import { renderEmail } from "../email/render"
import type { EditorOptions, EmailValue, ShowTarget } from "../protocol"
import { type Bridge, takeShow, useBridge } from "./bridge"
import { Canvas, InsertBar, useEmailEditor } from "./canvas"
import { CodeView, format } from "./code-view"
import { readBlocks } from "./document"
import { formatHtml } from "./format-html"
import { EmptyStart, isEmpty } from "./empty-start"
import { Envelope } from "./envelope"
import { HoldButton } from "./hold-button"
import { BlockPanel, ThemePanel } from "./inspector"
import { Preview } from "./preview"
import { fixedBlock, hasPreferences, preferenceView } from "../page"
import type { EmailPartialBlock } from "./schema"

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
  const editHtml = async () => {
    const from = latest.current.content
    const { html } = await renderEmail(from)
    await convert({ v: 1, surface: "email", mode: "code", theme: from.theme, source: await formatHtml(html) }, "code")
  }
  const replace = (next: Partial<EmailValue> & { content: EditorContent }) => {
    update(next)
    setRevision((n) => n + 1)
    setTab(next.content.mode === "code" ? "code" : "editor")
  }
  const start = content.mode === "visual" && !readOnly && isEmpty(content.blocks) && (
    <EmptyStart
      templates={options.templates ?? []}
      onStarter={(starter) => replace({ subject: value.subject || starter.subject, content: { ...content, blocks: starter.blocks() } })}
      onTemplate={async (id) => {
        const from = await bridge.loadTemplate(id)
        const parsed = parseContent(from.content)
        if (!parsed.ok) throw new Error("This template could not be opened")
        replace({ subject: latest.current.subject || from.subject, previewText: latest.current.previewText || from.previewText, replyTo: latest.current.replyTo || from.replyTo, content: parsed.content })
      }}
      onHtml={(source) => replace({ content: fromHtml(source, content.theme).content })}
    />
  )
  useEffect(() => {
    if (bridge.show && "blockId" in bridge.show && latest.current.content.mode === "visual") setTab("editor")
  }, [bridge.show])
  const kept = importing?.unsupported.length ?? 0

  return (
    <div className="fe-app">
      {content.surface === "email" && <nav aria-label="Editor mode" className="fe-rail">
        <Button svgOnly variant={tab === "editor" ? "secondary" : "tertiary"} aria-label="Editor" aria-pressed={tab === "editor"} disabled={readOnly && content.mode === "code"} onClick={openEditor}><PencilLine className="size-4" /></Button>
        <Button svgOnly variant={tab === "code" ? "secondary" : "tertiary"} aria-label="Code" aria-pressed={tab === "code"} onClick={() => setTab("code")}><Code2 className="size-4" /></Button>
      </nav>}
      {content.mode === "visual" && tab === "editor" ? (
        <VisualTab key={revision} start={start} value={value} content={content} options={options} readOnly={readOnly} bridge={bridge} update={update} setContent={setContent} />
      ) : (
        <CodeTab key={`code-${revision}`} value={value} options={options} readOnly={readOnly} update={update} show={bridge.show} onEditHtml={editHtml} setContent={setContent} />
      )}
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

function VisualTab({ start, content, options, readOnly, bridge, ...rest }: TabProps & { start: ReactNode; content: Visual; bridge: Bridge }) {
  const { setContent } = rest
  const { surface } = content
  const isPage = surface === "page"
  const editor = useEmailEditor(surface, content.blocks, bridge.uploadImage)
  const [kept, setKept] = useState(false)
  const theme = useRef(content.theme)
  theme.current = content.theme
  const mobile = useIsMobile()
  const [panelChoice, setPanelOpen] = useState<boolean | null>(null)
  // On a phone the style sheet covers the email, so it opens only when asked for.
  const panelOpen = panelChoice ?? !mobile
  const [selected, setSelected] = useState<string | null>(null)

  // The fixed block comes back when it is deleted: a page must always give people a way out.
  const fixedView = useRef(preferenceView(fixedBlock(content.blocks)?.props.view))
  useEffect(
    () =>
      editor.onChange(() => {
        const blocks = readBlocks(editor)
        if (isPage && !hasPreferences(blocks)) {
          const last = editor.document.at(-1)
          if (last) editor.insertBlocks([{ type: "preferences", props: { view: fixedView.current } } as unknown as EmailPartialBlock], last.id, "after")
          setKept(true)
          return
        }
        setContent({ v: 1, surface, mode: "visual", theme: theme.current, blocks } as EditorContent)
      }),
    [editor, isPage, setContent, surface],
  )
  useEffect(() => {
    if (!kept) return
    const timer = setTimeout(() => setKept(false), 5000)
    return () => clearTimeout(timer)
  }, [kept])
  const onSelect = useCallback(() => setSelected(editor.getTextCursorPosition().block.id), [editor])
  const { show } = bridge
  useEffect(() => {
    if (!show || !("blockId" in show) || !editor.getBlock(show.blockId) || !takeShow(show)) return
    editor.focus()
    editor.setTextCursorPosition(show.blockId)
    setSelected(show.blockId)
    document.querySelector(`[data-id="${CSS.escape(show.blockId)}"]`)?.scrollIntoView({ block: "center" })
  }, [editor, show])
  const block = selected ? editor.getBlock(selected) : undefined

  const panel = (
    <aside aria-label="Style" className={mobile ? "fe-sheet" : "fe-panel"}>
      <div className="flex items-center justify-between py-2 pl-4 pr-2">
        <h2 className="text-sm font-medium text-foreground">Style</h2>
        <Button svgOnly variant="tertiary" aria-label="Close style" onClick={() => setPanelOpen(false)}>{mobile ? <X className="size-4" /> : <PanelRight className="size-4" />}</Button>
      </div>
      {block && <BlockPanel editor={editor} block={block} theme={content.theme} upload={bridge.uploadImage} />}
      <ThemePanel surface={surface} theme={content.theme} appTheme={options.theme} onChange={(next) => setContent({ ...content, theme: next })} />
    </aside>
  )
  return (
    <>
      <main className="fe-stage fe-visual" data-panel={!readOnly && !mobile && panelOpen ? "open" : undefined} style={{ background: content.theme.page }} onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
        {!readOnly && <InsertBar surface={surface} editor={editor} variables={options.variables} side={mobile ? "bottom" : "right"} />}
        <Canvas
          surface={surface}
          editor={editor}
          theme={content.theme}
          variables={options.variables}
          readOnly={readOnly}
          upload={bridge.uploadImage}
          onSelect={onSelect}
          before={isPage ? null : <Envelope options={options} readOnly={readOnly} page={content.theme.page} show={bridge.show} value={rest.value} update={rest.update} />}
          after={isPage ? null : start}
        />
      </main>
      <p role="status" className="fe-kept" data-shown={kept || undefined}>{kept ? "This block stays, so people can always unsubscribe." : ""}</p>
      {!readOnly && !panelOpen && (
        <div className="fe-style-button"><Button variant="secondary" prefix={<Settings2 className="size-4" />} onClick={() => setPanelOpen(true)}>Style</Button></div>
      )}
      {!readOnly && panelOpen && panel}
    </>
  )
}

function CodeTab({ value, options, readOnly, update, setContent, show, onEditHtml }: TabProps & { show: ShowTarget | null; onEditHtml: () => Promise<void> }) {
  const { content } = value
  const [rendered, setRendered] = useState(content.mode === "code" ? content.source : "")
  const [formatted, setFormatted] = useState(rendered)
  const [width, setWidth] = useState<Width>("desktop")
  const [copied, setCopied] = useState(false)
  const view = useRef<EditorView | null>(null)
  const editable = content.mode === "code" && !readOnly

  useEffect(() => {
    let current = true
    void renderEmail(content).then(async ({ html }) => {
      if (!current) return
      setRendered(html)
      if (editable) return
      const text = await formatHtml(html).catch(() => html)
      if (current) setFormatted(text)
    })
    return () => void (current = false)
  }, [content, editable])
  useEffect(() => {
    const code = view.current
    if (!code || !editable || !show || !("line" in show) || show.line > code.state.doc.lines || !takeShow(show)) return
    const { from, to } = code.state.doc.line(show.line)
    code.dispatch({ selection: { anchor: from, head: to }, effects: EditorView.scrollIntoView(from, { y: "center" }) })
    code.focus()
  }, [show, editable])
  const copy = async () => {
    await navigator.clipboard.writeText(editable ? content.source : formatted)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <>
      <section aria-label="Code" className="fe-code-pane">
        <div className="flex items-center justify-between gap-2 border-b border-border p-2 pl-4">
          <h2 className="text-sm font-medium text-foreground">HTML</h2>
          <div className="flex gap-1">
            {content.mode === "visual" && !readOnly && <HoldButton label="Hold to edit HTML" hint="Press and hold to edit the code instead of blocks. A copy is saved first, so you can go back." onHold={onEditHtml} />}
            {editable && <Button variant="tertiary" onClick={() => view.current && void format(view.current)}>Format</Button>}
            <Button variant="tertiary" prefix={copied ? <Check className="size-4" /> : <Copy className="size-4" />} onClick={() => void copy()}>{copied ? "Copied" : "Copy"}</Button>
          </div>
        </div>
        <CodeView code={editable ? content.source : formatted} readOnly={!editable} viewRef={view} onChange={(source) => content.mode === "code" && setContent({ ...content, source })} />
      </section>
      <main className="fe-stage">
        <Envelope value={value} options={options} readOnly={readOnly} update={update} show={show} />
        <div role="group" aria-label="Preview width" className="flex justify-center gap-1 p-2">
          <Button svgOnly aria-label="Desktop" aria-pressed={width === "desktop"} variant={width === "desktop" ? "secondary" : "tertiary"} onClick={() => setWidth("desktop")}><Monitor className="size-4" /></Button>
          <Button svgOnly aria-label="Phone" aria-pressed={width === "phone"} variant={width === "phone" ? "secondary" : "tertiary"} onClick={() => setWidth("phone")}><Smartphone className="size-4" /></Button>
        </div>
        <Preview html={rendered} variables={options.variables} width={width} />
      </main>
    </>
  )
}
