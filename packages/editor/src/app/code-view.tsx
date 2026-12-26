import { HighlightStyle, indentRange, syntaxHighlighting } from "@codemirror/language"
import { html } from "@codemirror/lang-html"
import { EditorState } from "@codemirror/state"
import { EditorView } from "@codemirror/view"
import { basicSetup } from "codemirror"
import { tags } from "@lezer/highlight"
import { useEffect, useRef } from "react"
import { formatHtml } from "./format-html"

/** Lays the HTML out one element per line. HTML too broken to parse only gets its lines indented. */
export async function format(view: EditorView): Promise<void> {
  const before = view.state.doc
  const text = await formatHtml(before.toString()).catch(() => null)
  // Someone kept typing while it was formatting: their text wins.
  if (view.state.doc !== before) return
  view.dispatch({ changes: text === null ? indentRange(view.state, 0, before.length) : { from: 0, to: before.length, insert: text } })
}

// The colours are CSS variables in editor.css, so the code follows light and dark mode with the rest of the editor.
const highlight = HighlightStyle.define([
  { tag: [tags.tagName, tags.typeName], color: "var(--fe-code-tag)" },
  { tag: [tags.attributeName, tags.propertyName, tags.className], color: "var(--fe-code-name)" },
  { tag: [tags.attributeValue, tags.string, tags.number, tags.unit, tags.color, tags.atom, tags.keyword, tags.modifier], color: "var(--fe-code-value)" },
  { tag: [tags.comment, tags.meta, tags.documentMeta], color: "var(--muted-foreground)" },
])

export function CodeView({ code, readOnly, onChange, viewRef }: { code: string; readOnly: boolean; onChange?: (code: string) => void; viewRef?: React.RefObject<EditorView | null> }) {
  const parent = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const change = useRef(onChange)
  change.current = onChange
  // CodeMirror turns CRLF into LF, so an email's own line breaks are put back when it is edited.
  const crlf = useRef(code.includes("\r\n"))

  useEffect(() => {
    const created = new EditorView({
      parent: parent.current!,
      state: EditorState.create({
        doc: code,
        extensions: [
          basicSetup,
          html(),
          syntaxHighlighting(highlight),
          EditorView.lineWrapping,
          EditorState.readOnly.of(readOnly),
          EditorView.contentAttributes.of({ "aria-label": "Email HTML" }),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged || readOnly) return
            const text = update.state.doc.toString()
            change.current?.(crlf.current ? text.replace(/\n/g, "\r\n") : text)
          }),
        ],
      }),
    })
    view.current = created
    if (viewRef) viewRef.current = created
    return () => created.destroy()
    // The view owns its text after this; the parent remounts it by key to replace the document.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly])

  useEffect(() => {
    const current = view.current
    if (readOnly && current && current.state.doc.toString() !== code) current.dispatch({ changes: { from: 0, to: current.state.doc.length, insert: code } })
  }, [code, readOnly])

  return <div ref={parent} className="fe-code" />
}
