import { indentRange } from "@codemirror/language"
import { html } from "@codemirror/lang-html"
import { EditorState } from "@codemirror/state"
import { EditorView } from "@codemirror/view"
import { basicSetup } from "codemirror"
import { useEffect, useRef } from "react"

/** Indents each line. It never joins or splits lines, so the email itself does not change. */
export function format(view: EditorView): void {
  view.dispatch({ changes: indentRange(view.state, 0, view.state.doc.length) })
}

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
