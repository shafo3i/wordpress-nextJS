import { beforeEach, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  list: vi.fn(),
  resolve: vi.fn(),
}))
vi.mock("@/lib/plugins/authorization", () => ({
  verifyPluginAdministrator: mocks.guard,
}))
vi.mock("@/services/ads.service", () => ({
  listAds: mocks.list,
  resolvePublicAd: mocks.resolve,
}))
vi.mock("@/services/language.service", () => ({
  getActiveLanguages: async () => [{ code: "ar" }],
}))
import { GET } from "@/app/api/admin/ads/route"
import { GET as publicGET } from "@/app/api/ads/[id]/route"
beforeEach(() => {
  vi.clearAllMocks()
  mocks.guard.mockResolvedValue({ user: { role: "admin" } })
  mocks.list.mockResolvedValue({ items: [], total: 0 })
  mocks.resolve.mockResolvedValue(null)
})
it("denies the ad selector endpoint before reading records", async () => {
  mocks.guard.mockRejectedValue(Error("Forbidden"))
  await expect(
    GET(new NextRequest("https://cms.test/api/admin/ads"))
  ).rejects.toThrow("Forbidden")
  expect(mocks.list).not.toHaveBeenCalled()
})
it("validates list bounds and returns private no-store responses", async () => {
  expect(
    (await GET(new NextRequest("https://cms.test/api/admin/ads?page=0"))).status
  ).toBe(400)
  const response = await GET(
    new NextRequest("https://cms.test/api/admin/ads?page=1")
  )
  expect(response.headers.get("cache-control")).toContain("no-store")
})
it("public endpoint validates language and never caches expired/missing results", async () => {
  const context = { params: Promise.resolve({ id: "1" }) }
  expect(
    (
      await publicGET(
        new NextRequest("https://cms.test/api/ads/1?locale=xx"),
        context
      )
    ).status
  ).toBe(400)
  expect(mocks.resolve).not.toHaveBeenCalled()
  const response = await publicGET(
    new NextRequest("https://cms.test/api/ads/1?locale=ar"),
    context
  )
  expect(await response.json()).toEqual({ ad: null })
  expect(response.headers.get("cache-control")).toBe("no-store")
})
