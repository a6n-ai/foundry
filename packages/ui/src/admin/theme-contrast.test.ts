import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

const css = readFileSync(new URL("../../../themes/src/admin.css", import.meta.url), "utf8")
const button = readFileSync(new URL("../button.tsx", import.meta.url), "utf8")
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

test("light destructive button text reaches 4.5:1 on its tint and hover", () => {
  const black = Number(/text-\[color-mix\(in_srgb,var\(--destructive\),black_(\d+)%\)\]/.exec(button)?.[1]) / 100
  const red = rgb(token(light, "destructive")!)
  const text = mix([0, 0, 0], red, black)
  for (const surface of ["background", "sidebar", "muted"])
    for (const tint of [0.1, 0.2]) expect(contrast(mix(red, rgb(token(light, surface)!), tint), text)).toBeGreaterThanOrEqual(4.5)
})
