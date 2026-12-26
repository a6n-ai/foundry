import type { Block } from "../content"
import type { EmailEditor, EmailPartialBlock } from "./schema"

/** The editor's document as saved content. JSON drops the unset props that mean "use the theme". */
export function readBlocks(editor: EmailEditor): Block[] {
  const blocks = JSON.parse(JSON.stringify(editor.document)) as Block[]
  // Upload progress belongs to this session, not to the saved email.
  const clean = (list: Block[]): Block[] =>
    list.map((block) => {
      const { status: _status, ...props } = block.props
      return { ...block, props: block.type === "picture" ? props : block.props, children: clean(block.children) }
    })
  return clean(blocks)
}

/** BlockNote refuses an empty document, so a blank email starts with one paragraph. */
export const toPartialBlocks = (blocks: Block[]): EmailPartialBlock[] =>
  (blocks.length ? blocks : [{ type: "paragraph" }]) as unknown as EmailPartialBlock[]
