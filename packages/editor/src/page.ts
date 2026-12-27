import type { Block } from "./content"

/**
 * The block a page cannot do without: the app fills it with its own form when it serves the page.
 * "choices" is where people choose what they get, "result" says what their press did.
 */
export type PreferenceView = "choices" | "result"

export const preferenceView = (value: unknown): PreferenceView => (value === "result" ? "result" : "choices")

/** What the rendered page holds in place of the block. Text cannot produce it, and pages allow no HTML of their own. */
export const PREFERENCES_SLOT = '<div data-fe-preferences="true"></div>'

export function fixedBlock(blocks: Block[]): Block | undefined {
  for (const block of blocks) {
    const found = block.type === "preferences" ? block : fixedBlock(block.children)
    if (found) return found
  }
  return undefined
}
export const hasPreferences = (blocks: Block[]): boolean => fixedBlock(blocks) !== undefined

export const preferencesBlock = (view: PreferenceView): Block => ({ id: "preferences", type: "preferences", props: { view }, children: [] })
