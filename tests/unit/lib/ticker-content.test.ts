import { beforeEach, expect, it, vi } from "vitest"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import type { ContentItem } from "@/lib/site-content"
const mocks = vi.hoisted(() => ({ posts: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("next/navigation", () => ({ usePathname: () => "/" }))
vi.mock("next/link", () => ({ default: "a" }))
vi.mock("@/lib/site-content", () => ({ getPublishedPosts: mocks.posts }))
vi.mock("@/services/settings.service", () => ({
  getSiteSeoOptions: async () => ({
    siteurl: "https://news.test",
    home: "https://news.test",
  }),
}))
vi.mock("@/lib/themes/loader", () => ({
  getActiveThemeSlug: async () => "test",
}))
vi.mock("@/lib/themes/customizer", () => ({
  getCustomizerData: async () => ({ mods: {} }),
}))
vi.mock("@/lib/menus/db", () => ({ getNavMenuLocations: async () => ({}) }))
vi.mock("@/themes/registry", () => ({
  getThemeModule: () => ({ supports: {} }),
}))
vi.mock("@/lib/plugins/loader", () => ({
  getActivePluginSlugs: async () => ["breaking-news"],
}))
vi.mock("@/services/language.service", () => ({
  getActiveLanguages: async () => [],
  getDefaultLanguage: async () => ({ code: "en" }),
  getTranslations: async () => ({}),
}))
import { getFrontEndThemeContext } from "@/lib/site-theme"
import { SiteHeader } from "@/components/site/header/site-header"
import { DEFAULT_THEME } from "@/components/site/utils"
beforeEach(() => vi.clearAllMocks())
it("never substitutes ordinary recent posts for breaking-news posts", async () => {
  mocks.posts.mockResolvedValue([
    { id: "1", title: "Ordinary story", categories: ["Sport"], tags: [] },
  ])
  expect((await getFrontEndThemeContext()).breakingPosts).toEqual([])
})
it("keeps only matching published breaking-news posts", async () => {
  const breaking = {
    id: "2",
    title: "Real headline",
    categories: ["Breaking"],
    tags: [],
  }
  mocks.posts.mockResolvedValue([
    { id: "1", title: "Ordinary story", categories: ["Sport"] },
    breaking,
  ])
  expect((await getFrontEndThemeContext()).breakingPosts).toEqual([breaking])
})
it("ignores stored ticker text and hides the ticker when posts are empty", () => {
  const html = renderToStaticMarkup(
    createElement(SiteHeader, {
      theme: {
        ...DEFAULT_THEME,
        activePlugins: ["breaking-news"],
        breakingPosts: [],
        mods: {
          topBarTickerText: "Fake demo headline",
          showDateInHeader: false,
        },
      },
    })
  )
  expect(html).not.toContain("Fake demo headline")
})
it("displays a real breaking headline with its article link", () => {
  const html = renderToStaticMarkup(
    createElement(SiteHeader, {
      theme: {
        ...DEFAULT_THEME,
        activePlugins: ["breaking-news"],
        breakingPosts: [
          {
            id: "2",
            title: "Real headline",
            slug: "real-headline",
          } as ContentItem,
        ],
        mods: { showDateInHeader: false },
      },
    })
  )
  expect(html).toContain("Real headline")
  expect(html).toContain("/posts/real-headline")
})
