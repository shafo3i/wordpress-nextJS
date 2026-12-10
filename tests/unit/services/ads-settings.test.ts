import { expect, it, vi } from "vitest"
import type { DB } from "@/db"
vi.mock("server-only", () => ({}))
vi.mock("@/db", () => ({ db: {} }))
import { getAdsSettings } from "@/services/ads-settings.service"
function database(values: (string | null)[]) {
  const select = vi.fn(() => ({
    from: () => ({
      where: () => ({
        limit: async () => {
          const value = values.shift()
          return value == null ? [] : [{ value }]
        },
      }),
    }),
  }))
  return { database: { select } as unknown as DB, select }
}
it("reads only core settings and never falls back to old plugin placements", async () => {
  const h = database([
    null,
    JSON.stringify({
      enabled: false,
      beforeAdId: "1",
      afterAdId: "2",
      customHtml: "old",
    }),
  ])
  expect(await getAdsSettings(h.database)).toEqual({
    enabled: true,
    beforeAdId: "",
    afterAdId: "",
  })
  expect(h.select).toHaveBeenCalledTimes(1)
})
it("prefers core settings and does not resurrect disabled or corrupt settings", async () => {
  const h = database([
    JSON.stringify({ enabled: false, beforeAdId: "", afterAdId: "" }),
  ])
  expect((await getAdsSettings(h.database)).enabled).toBe(false)
  expect(h.select).toHaveBeenCalledTimes(1)
  expect(
    (await getAdsSettings(database(['{"enabled":"invalid"}']).database)).enabled
  ).toBe(false)
})
it("uses core defaults on a new site", async () => {
  expect(await getAdsSettings(database([null, null]).database)).toEqual({
    enabled: true,
    beforeAdId: "",
    afterAdId: "",
  })
})
