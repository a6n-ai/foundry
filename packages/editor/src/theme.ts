import { z } from "zod"

// Theme values are written into style attributes, so each is held to a shape that cannot carry other CSS.
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const font = z.string().regex(/^[\w\s,'"-]{1,200}$/)
const webUrl = z.url({ protocol: /^https?$/ }).max(2048)

export const themeSchema = z.strictObject({
  page: color,
  body: color,
  text: color,
  link: color,
  font,
  width: z.int().min(320).max(800),
  button: z.strictObject({ background: color, color, radius: z.int().min(0).max(40) }),
  logo: webUrl.optional(),
})
export type Theme = z.infer<typeof themeSchema>

export const defaultTheme: Theme = {
  page: "#ffffff",
  body: "#ffffff",
  text: "#171717",
  link: "#0b57d0",
  font: "Arial, Helvetica, sans-serif",
  width: 600,
  button: { background: "#171717", color: "#ffffff", radius: 6 },
}
