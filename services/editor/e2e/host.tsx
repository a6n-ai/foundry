// Stands in for an app such as Relay. Used only by the browser tests.
import { Editor } from "@foundry/editor/client"
import type { EmailValue, ShowTarget } from "@foundry/editor/protocol"
import { defaultTheme } from "@foundry/editor/theme"
import { useState } from "react"
import { createRoot } from "react-dom/client"

const blank: EmailValue = { subject: "", previewText: "", content: { v: 1, surface: "email", mode: "visual", theme: defaultTheme, blocks: [] } }
const variables = [
  { name: "contact.first_name", label: "First name", sample: "Asha" },
  { name: "unsubscribe_url", label: "Unsubscribe link", sample: "#" },
  { name: "postal_address", label: "Postal address", sample: "1 Road, Pune" },
]
const PIXEL = "https://example.test/image.png"

type TestWindow = Window & { saved?: EmailValue; versions: EmailValue[]; failUploads?: boolean; refuseConvert?: boolean; load?: (value: EmailValue) => void; show?: (target: ShowTarget) => void }
const page = window as unknown as TestWindow
page.versions = []

function Host() {
  const [value, setValue] = useState<EmailValue>(() => JSON.parse(sessionStorage.getItem("value") ?? "null") ?? blank)
  const save = (next: EmailValue) => {
    page.saved = next
    sessionStorage.setItem("value", JSON.stringify(next))
    setValue(next)
  }
  const [show, setShow] = useState<ShowTarget | null>(null)
  page.load = save
  page.show = setShow
  return (
    <Editor
      surface="email"
      value={value}
      variables={variables}
      theme={{ ...defaultTheme, link: "#aa0000" }}
      from="Example Kitchen <hello@example.com>"
      canSetReplyTo
      show={show}
      templates={[{ id: "diwali", name: "Diwali offer", subject: "Sweet boxes are here" }]}
      onLoadTemplate={async () => ({ ...blank, subject: "Sweet boxes are here", content: { ...blank.content, blocks: [{ id: "t1", type: "heading", props: { level: 1 }, content: [{ type: "text", text: "Diwali offer", styles: {} }], children: [] }] } as EmailValue["content"] })}
      onChange={save}
      onUploadImage={async () => {
        if (page.failUploads) throw new Error("Storage is full")
        return { url: PIXEL }
      }}
      onBeforeConvert={async () => {
        if (page.refuseConvert) throw new Error("Could not save a copy")
        page.versions.push(page.saved ?? value)
      }}
    />
  )
}

createRoot(document.getElementById("root")!).render(<Host />)
