import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

const css = readFileSync(new URL("../../../themes/src/admin.css", import.meta.url), "utf8")
const button = readFileSync(new URL("../button.tsx", import.meta.url), "utf8")
const badge = readFileSync(new URL("../badge.tsx", import.meta.url), "utf8")
const [, light = "", dark = ""] = css.split("color-scheme:")

const token = (block: string, name: string) => new RegExp(`--${name}: ([^;]+);`).exec(block)?.[1]
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: number[], b: number[], share: number) => a.map((v, i) => v * share + b[i]! * (1 - share))
const luminance = (color: number[]) => {
  const [r = 0, g = 0, b = 0] = color.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: number[], b: number[]) => (luminance(a) + 0.05) / (luminance(b) + 0.05)

test("both modes define the status colours", () => {
  for (const block of [light, dark])
    for (const name of ["success", "warning", "info", "destructive"]) expect(token(block, name)).toBeDefined()
})

test("light destructive button and badge text reach 4.5:1 on their tints and hover", () => {
  const shares = [button, ...badge.split("\n").filter((line) => /^ +(destructive|danger): [`"]/.test(line) && line.includes("Tone"))].map(
    (source) => Number(/text-\[color-mix\(in_srgb,var\(--destructive\),black_(\d+)%\)\]/.exec(source)?.[1]) / 100,
  )
  expect(shares).toHaveLength(3)
  const red = rgb(token(light, "destructive")!)
  for (const surface of ["background", "sidebar", "muted"])
    for (const tint of [0.1, 0.14, 0.2])
      for (const black of shares) expect(contrast(mix(red, rgb(token(light, surface)!), tint), mix([0, 0, 0], red, black))).toBeGreaterThanOrEqual(4.5)
})

test("dark destructive button text reaches 4.5:1 on its tint and hover", () => {
  const white = Number(/dark:text-\[color-mix\(in_srgb,var\(--destructive\),white_(\d+)%\)\]/.exec(button)?.[1]) / 100
  const red = rgb(token(dark, "destructive")!)
  const text = mix([255, 255, 255], red, white)
  for (const surface of ["background", "card", "muted"])
    for (const tint of [0.2, 0.3]) expect(contrast(text, mix(red, rgb(token(dark, surface)!), tint))).toBeGreaterThanOrEqual(4.5)
})

test("control borders reach 3:1 in both modes", () => {
  for (const block of [light, dark])
    for (const surface of ["background", "card", "muted"]) {
      const edge = rgb(token(block, "control-border")!)
      const ratio = contrast(edge, rgb(token(block, surface)!))
      // contrast() takes the lighter colour first; a dark border on a light surface gives the inverse.
      expect(Math.max(ratio, 1 / ratio)).toBeGreaterThanOrEqual(3)
    }
})

const tabs = readFileSync(new URL("../tabs.tsx", import.meta.url), "utf8")

test("inactive tab text is the muted colour at full strength and reaches 4.5:1", () => {
  expect(tabs).not.toMatch(/text-foreground\/\d/)
  for (const block of [light, dark])
    for (const surface of ["background", "muted"]) {
      const ratio = contrast(rgb(token(block, "muted-foreground")!), rgb(token(block, surface)!))
      expect(Math.max(ratio, 1 / ratio)).toBeGreaterThanOrEqual(4.5)
    }
})
