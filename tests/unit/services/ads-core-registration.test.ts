import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
import { pluginSlugSchema } from "@/db/schema/cms-plugins"
import { getAvailableWidgets } from "@/widgets/registry"
import { sanitizeWidgetItem } from "@/lib/widgets/security"
it("removes Ad Manager plugin registration but always exposes the core Ad widget", () => {
  expect(pluginSlugSchema.safeParse("ad-manager").success).toBe(false)
  const widget = getAvailableWidgets([]).find(item => item.type === "plugin_ad")
  expect(widget).toMatchObject({ isPlugin: false })
  expect(widget).not.toHaveProperty("pluginSlug")
})
it("normalizes persisted ad widgets without requiring the retired plugin", () => {
  const item = sanitizeWidgetItem({ id: "existing-ad", type: "plugin_ad", title: "", pluginSlug: "ad-manager", config: { adId: "1" } })
  expect(item?.type).toBe("plugin_ad")
  expect(item?.config?.adId).toBe("1")
  expect(item?.pluginSlug).toBeUndefined()
})
