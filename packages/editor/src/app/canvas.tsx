import { filterSuggestionItems } from "@blocknote/core/extensions"
import { SuggestionMenuController, useCreateBlockNote } from "@blocknote/react"
import { BlockNoteView } from "@blocknote/shadcn"
import "@blocknote/shadcn/style.css"
import { Button } from "@foundry/ui/admin/button"
import { Menu, MenuButton, MenuContainer, MenuItem } from "@foundry/ui/admin/menu"
import { Braces, Image, Shapes, Type } from "lucide-react"
import { type CSSProperties, type ReactNode, useEffect, useMemo } from "react"
import type { Block, Surface } from "../content"
import type { Theme } from "../theme"
import type { Variable } from "../variables"
import { toPartialBlocks } from "./document"
import { insertImages } from "./images"
import { type InsertItem, insertBlock, insertVariable, itemsFor } from "./items"
import { type EmailEditor, schemaFor } from "./schema"

export function useEmailEditor(surface: Surface, blocks: Block[], upload: (file: File) => Promise<string>): EmailEditor {
  return useCreateBlockNote({
    schema: schemaFor(surface),
    domAttributes: { editor: { "aria-label": surface === "page" ? "Page content" : "Email body" } },
    initialContent: toPartialBlocks(blocks),
    pasteHandler: ({ event, editor, defaultPasteHandler }) => insertImages(editor as EmailEditor, event.clipboardData?.files, upload) || defaultPasteHandler(),
  }) as EmailEditor
}

const themeVars = (theme: Theme) =>
  ({
    "--fe-page": theme.page,
    "--fe-body": theme.body,
    "--fe-text": theme.text,
    "--fe-link": theme.link,
    "--fe-font": theme.font,
    "--fe-width": `${theme.width}px`,
    "--fe-button-bg": theme.button.background,
    "--fe-button-color": theme.button.color,
    "--fe-button-radius": `${theme.button.radius}px`,
  }) as CSSProperties

export function Canvas({ surface, editor, theme, variables, readOnly, upload, onSelect, before, after }: { surface: Surface; editor: EmailEditor; theme: Theme; variables: Variable[]; readOnly: boolean; upload: (file: File) => Promise<string>; onSelect: () => void; before?: ReactNode; after?: ReactNode }) {
  const slashItems = useMemo(
    () => itemsFor(surface).map((item) => ({ title: item.title, group: item.group, aliases: item.aliases, icon: item.icon as never, onItemClick: () => insertBlock(editor, item.block()) })),
    [editor, surface],
  )
  const variableItems = useMemo(
    () => variables.map((variable) => ({ title: variable.label, subtext: variable.name, aliases: [variable.name], onItemClick: () => insertVariable(editor, variable) })),
    [editor, variables],
  )
  useEffect(() => editor.onSelectionChange(onSelect), [editor, onSelect])
  return (
    <div
      className="fe-paper"
      style={themeVars(theme)}
      onDropCapture={(event) => {
        if (readOnly || !insertImages(editor, event.dataTransfer.files, upload)) return
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      {before}
      {theme.logo && <img className="fe-logo" src={theme.logo} alt="" />}
      <BlockNoteView editor={editor} editable={!readOnly} theme="light" slashMenu={false} emojiPicker={false}>
        <SuggestionMenuController triggerCharacter="/" getItems={async (query) => filterSuggestionItems(slashItems, query)} />
        <SuggestionMenuController triggerCharacter="{{" getItems={async (query) => filterSuggestionItems(variableItems, query)} />
      </BlockNoteView>
      {after}
    </div>
  )
}

function InsertMenu({ side, label, icon, items }: { side: "right" | "bottom"; label: string; icon: React.ReactNode; items: { title: string; icon?: React.ReactNode; onPick: () => void }[] }) {
  return (
    <MenuContainer position={`${side}-start`}>
      <MenuButton svgOnly variant="tertiary" aria-label={label}>{icon}</MenuButton>
      <Menu width={220}>
        {items.length ? items.map((item) => <MenuItem key={item.title} prefix={item.icon} onClick={item.onPick}>{item.title}</MenuItem>) : <MenuItem disabled>No variables available</MenuItem>}
      </Menu>
    </MenuContainer>
  )
}

export function InsertBar({ surface, editor, variables, side }: { surface: Surface; editor: EmailEditor; variables: Variable[]; side: "right" | "bottom" }) {
  const pick = (group: InsertItem["group"]) =>
    itemsFor(surface).filter((item) => item.group === group).map((item) => ({ title: item.title, icon: item.icon, onPick: () => insertBlock(editor, item.block()) }))
  return (
    <div role="toolbar" aria-label="Insert" aria-orientation={side === "right" ? "vertical" : "horizontal"} className="fe-insert">
      <InsertMenu side={side} label="Insert text" icon={<Type className="size-4" />} items={pick("Writing")} />
      <Button svgOnly variant="tertiary" aria-label="Insert image" onClick={() => insertBlock(editor, { type: "picture" })}><Image className="size-4" /></Button>
      <InsertMenu side={side} label="Insert component" icon={<Shapes className="size-4" />} items={pick("Components")} />
      {surface === "email" && <InsertMenu side={side} label="Insert variable" icon={<Braces className="size-4" />} items={variables.map((variable) => ({ title: variable.label, onPick: () => insertVariable(editor, variable) }))} />}
    </div>
  )
}
