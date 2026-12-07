import { expect, it } from "vitest"
import { createStarterTemplateElements } from "@/lib/studio/tree-helpers"
import { studioDocumentSchema } from "@/db/schema/cms-studio"
import { getStudioDocumentRequests } from "@/lib/studio/content"
import type { StudioElement } from "@/lib/studio/types"

const flatten = (elements: StudioElement[]): StudioElement[] => elements.flatMap(element => [element, ...flatten(element.elements)])
for (const id of ["newspaper_home", "news_portal"] as const) {
  it(`${id} inserts a valid editable composition with independently assigned feeds`, () => {
    const elements = createStarterTemplateElements(id, { categories: ["news", "opinion", "sport", "culture", "world"], locale: "ar" })
    const document = { version: "1.0", pageTemplate: "studio_full_width" as const, elements }
    expect(studioDocumentSchema.safeParse(document).success).toBe(true)
    const nodes = flatten(elements)
    expect(new Set(nodes.map(node => node.id)).size).toBe(nodes.length)
    expect(nodes.some(node => node.widgetType === "widget_weather")).toBe(false)
    expect(nodes.some(node => node.widgetType === "block_video_player")).toBe(false)
    const blocks = nodes.flatMap(node => node.settings.blockConfig ? [node.settings.blockConfig] : [])
    expect(blocks.every(block => block.title === "" && block.showCategoryLink)).toBe(true)
    expect(new Set(getStudioDocumentRequests(document, "ar").map(request => request.categorySlug))).toEqual(new Set(["news", "opinion", "sport", "culture", "world"]))
    expect(blocks[0].displayStyle).toBe(id === "newspaper_home" ? "newsroom_newspaper" : "newsroom_portal")
    expect(blocks.every(block => block.contentLocale === "ar")).toBe(true)
  })
  it(`${id} leaves category-dependent modules empty until assigned`, () => {
    const elements = createStarterTemplateElements(id)
    const requests = getStudioDocumentRequests({ version: "1.0", pageTemplate: "studio_full_width", elements }, "en")
    expect(requests).toHaveLength(1)
    expect(requests[0].categorySlug).toBe("all")
  })
}
