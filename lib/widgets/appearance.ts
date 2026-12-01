import type { CSSProperties } from "react"
import { widgetAppearanceSchema } from "@/db/schema/cms-widget-appearance"

/** Stored appearance is untrusted, including legacy option values. */
export function widgetAppearancePresentation(input: unknown) {
  const parsed = widgetAppearanceSchema.safeParse(input)
  const attributes: Record<string, string> = {}
  const style: Record<string, string> = {}
  if (!parsed.success)
    return {
      attributes,
      style: style as CSSProperties & Record<string, string>,
    }
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value === undefined) continue
    const attribute =
      key === "hoverStyle"
        ? "hover"
        : key === "titleDivider"
          ? "title-divider"
          : key === "postDividers"
            ? "post-dividers"
            : key.toLowerCase()
    attributes[`data-wa-${attribute}`] = String(value)
    if (typeof value !== "boolean")
      style[`--wa-${key}`] = typeof value === "number" ? `${value}px` : value
  }
  return { attributes, style: style as CSSProperties & Record<string, string> }
}
