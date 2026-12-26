/** The ready-made unsubscribe footers. Every one carries the postal address and the link: marketing email needs both. */
export const FOOTER_LAYOUTS = {
  centered: "Centered",
  left: "Left",
  line: "With a line",
  compact: "One line",
} as const
export type FooterLayout = keyof typeof FOOTER_LAYOUTS

export const footerLayout = (value: unknown): FooterLayout => (typeof value === "string" && Object.hasOwn(FOOTER_LAYOUTS, value) ? (value as FooterLayout) : "centered")
