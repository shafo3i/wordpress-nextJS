import { describe, expect, it } from "vitest"
import { widgetAppearanceSchema } from "@/db/schema/cms-widget-appearance"
import { widgetAppearancePresentation } from "@/lib/widgets/appearance"

describe("widget appearance", () => {
  it("preserves explicit zero edges and independently hidden separators", () => {
    const appearance = widgetAppearanceSchema.parse({
      borderTop: 0,
      borderBottom: 3,
      radius: 0,
      titleDivider: false,
      postDividers: true,
      hoverStyle: "underline-color",
      linkColor: "#123456",
    })
    const result = widgetAppearancePresentation(appearance)
    expect(result.style["--wa-borderTop"]).toBe("0px")
    expect(result.style["--wa-borderBottom"]).toBe("3px")
    expect(result.attributes["data-wa-title-divider"]).toBe("false")
    expect(result.attributes["data-wa-hover"]).toBe("underline-color")
    expect(widgetAppearancePresentation(undefined).attributes).toEqual({})
  })
  it("rejects CSS injection, unsupported styles and unbounded sizes", () => {
    for (const input of [
      { linkColor: "red; background:url(https://evil.test)" },
      { borderStyle: "url(x)" },
      { borderTop: -1 },
      { radius: Infinity },
      { hoverStyle: "script" },
    ]) {
      expect(widgetAppearanceSchema.safeParse(input).success).toBe(false)
    }
  })
})
