import type { Block, Inline } from "../content"

export type Starter = { id: string; name: string; subject: string; blocks: () => Block[] }

const text = (value: string): Inline => ({ type: "text", text: value, styles: {} })
const firstName: Inline = { type: "variable", props: { name: "contact.first_name", fallback: "there" } }
const block = (type: Block["type"], props: Block["props"] = {}, content?: Block["content"], children: Block[] = []): Block => ({ id: crypto.randomUUID(), type, props, ...(content ? { content } : {}), children })
const heading = (value: string, level = 1) => block("heading", { level }, [text(value)])
const paragraph = (...content: Inline[]) => block("paragraph", {}, content)
const button = (label: string) => block("button", {}, [text(label)])
const footer = () => block("footer", { fields: true })

export const STARTERS: Starter[] = [
  {
    id: "welcome",
    name: "Welcome",
    subject: "Welcome",
    blocks: () => [heading("Welcome"), paragraph(text("Hi "), firstName, text(",")), paragraph(text("Thanks for joining us. Here is the best place to start.")), button("Get started"), footer()],
  },
  {
    id: "announcement",
    name: "Announcement",
    subject: "Something new",
    blocks: () => [block("picture"), heading("Something new"), paragraph(text("Say what changed and why it helps, in one or two sentences.")), button("See what's new"), footer()],
  },
  {
    id: "newsletter",
    name: "Newsletter",
    subject: "This month's news",
    blocks: () => [
      heading("This month"),
      paragraph(text("Hi "), firstName, text(", here is what happened.")),
      block("divider"),
      heading("First story", 2),
      paragraph(text("Write a short summary.")),
      block("divider"),
      heading("Second story", 2),
      paragraph(text("Write a short summary.")),
      footer(),
    ],
  },
]
