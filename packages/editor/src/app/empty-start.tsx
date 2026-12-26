import { Modal, ModalBody, ModalHeader, ModalTitle } from "@foundry/ui/admin/modal"
import { userErrorText } from "@foundry/ui/admin/error-text"
import { FileUp, LayoutTemplate } from "lucide-react"
import { useRef, useState } from "react"
import type { Block } from "../content"
import type { TemplateChoice } from "../protocol"
import { STARTERS, type Starter } from "./starters"

export const isEmpty = (blocks: Block[]): boolean => blocks.every((block) => block.type === "paragraph" && Array.isArray(block.content) && block.content.length === 0 && block.children.length === 0)

type Props = { templates: TemplateChoice[]; onStarter: (starter: Starter) => void; onTemplate: (id: string) => Promise<void>; onHtml: (source: string) => void }

/** What an empty email offers: a template to start from, or an HTML file. */
export function EmptyStart({ templates, onStarter, onTemplate, onHtml }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const pick = async (id: string) => {
    setBusy(true)
    setError(null)
    try {
      await onTemplate(id)
    } catch (failure) {
      setError(userErrorText(failure))
      setBusy(false)
    }
  }
  return (
    <div className="fe-start">
      <button type="button" onClick={() => setOpen(true)}><LayoutTemplate className="size-4" aria-hidden />Pick a template</button>
      <button type="button" onClick={() => file.current?.click()}><FileUp className="size-4" aria-hidden />Upload HTML</button>
      <input
        ref={file}
        type="file"
        accept=".html,.htm,text/html"
        aria-label="HTML file"
        hidden
        onChange={async (event) => {
          const chosen = event.target.files?.[0]
          event.target.value = ""
          if (chosen) onHtml(await chosen.text())
        }}
      />
      <Modal open={open} onOpenChange={setOpen} showCloseButton>
        <ModalBody>
          <ModalHeader><ModalTitle>Pick a template</ModalTitle></ModalHeader>
          {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
          {templates.length > 0 && (
            <>
              <h3 className="text-sm font-medium text-foreground">Your templates</h3>
              <div className="fe-choices">
                {templates.map((template) => (
                  <button key={template.id} type="button" disabled={busy} onClick={() => void pick(template.id)}>
                    <span className="truncate font-medium">{template.name}</span>
                    <span className="truncate text-muted-foreground">{template.subject || "No subject"}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <h3 className="text-sm font-medium text-foreground">Ready-made</h3>
          <div className="fe-choices">
            {STARTERS.map((starter) => (
              <button key={starter.id} type="button" disabled={busy} onClick={() => onStarter(starter)}>
                <span className="font-medium">{starter.name}</span>
                <span className="truncate text-muted-foreground">{starter.subject}</span>
              </button>
            ))}
          </div>
        </ModalBody>
      </Modal>
    </div>
  )
}
