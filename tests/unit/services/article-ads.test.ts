import { beforeEach, expect, it, vi } from "vitest"
const mocks = vi.hoisted(() => ({ settings: vi.fn(), resolve: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("@/services/ads-settings.service", () => ({
  getAdsSettings: mocks.settings,
}))
vi.mock("@/services/ads.service", () => ({ resolvePublicAd: mocks.resolve }))
import { renderArticleAds } from "@/services/article-ads.service"
beforeEach(() => {
  vi.clearAllMocks()
  mocks.settings.mockResolvedValue({
    enabled: true,
    beforeAdId: "1",
    afterAdId: "2",
  })
  mocks.resolve.mockImplementation(async (id) => ({
    id,
    imageUrl: "/uploads/banner.png",
    targetUrl: "https://example.com",
    altText: 'Offer "now"',
    sponsorName: "<Sponsor>",
    disclosure: "sponsored",
  }))
})
it("renders core placements without plugin activation and escapes disclosure and links", async () => {
  const result = await renderArticleAds("<p>Body</p>", {
    theme: { locale: "ar", dict: { "admin.ads.sponsored": "Sponsored" } },
  })
  expect(result).toContain('rel="sponsored nofollow noopener noreferrer"')
  expect(result).toContain("&lt;Sponsor&gt;")
  expect(result.indexOf('data-ad-id="1"')).toBeLessThan(
    result.indexOf("<p>Body</p>")
  )
  expect(result.indexOf('data-ad-id="2"')).toBeGreaterThan(
    result.indexOf("<p>Body</p>")
  )
  expect(mocks.resolve).toHaveBeenCalledWith("1", "ar")
})
it("ignores old independent creatives and respects disabled and missing ads", async () => {
  mocks.settings.mockResolvedValue({
    enabled: true,
    customHtml: "<script>bad()</script>",
    imageUrl: "/old.png",
  })
  expect(await renderArticleAds("<p>Body</p>")).toBe("<p>Body</p>")
  mocks.settings.mockResolvedValue({
    enabled: false,
    beforeAdId: "1",
    afterAdId: "2",
  })
  expect(await renderArticleAds("<p>Body</p>")).toBe("<p>Body</p>")
  expect(mocks.resolve).not.toHaveBeenCalled()
  mocks.settings.mockResolvedValue({
    enabled: true,
    beforeAdId: "1",
    afterAdId: "1",
  })
  mocks.resolve.mockResolvedValue(null)
  expect(await renderArticleAds("<p>Body</p>")).toBe("<p>Body</p>")
  expect(mocks.resolve).toHaveBeenCalledTimes(1)
})
it("preserves article content when settings fail", async () => {
  mocks.settings.mockRejectedValue(Error("Unavailable"))
  expect(await renderArticleAds("<p>Body</p>")).toBe("<p>Body</p>")
})
it("hides the sponsor name without hiding the disclosure or article", async () => {
  mocks.resolve.mockResolvedValue({
    id: "1",
    imageUrl: "/uploads/banner.png",
    targetUrl: "",
    altText: "Offer",
    sponsorName: "Hidden sponsor",
    disclosure: "sponsored",
    showSponsorName: false,
  })
  const result = await renderArticleAds("<p>Body</p>", {
    theme: { locale: "en", dict: { "admin.ads.sponsored": "Sponsored" } },
  })
  expect(result).not.toContain("Hidden sponsor")
  expect(result).toContain("Sponsored")
  expect(result).toContain("<p>Body</p>")
  expect(result).toContain("w-auto max-w-full")
})
