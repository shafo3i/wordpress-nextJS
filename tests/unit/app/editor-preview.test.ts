vi.mock("@/services/article-ads.service", () => ({ renderArticleAds: async (content: string) => content }))
import { beforeEach, expect, it, vi } from "vitest"
import { editorSnapshot } from "../../fixtures/post-autosave"

const mocks = vi.hoisted(() => ({ guard: vi.fn(), load: vi.fn(), media: vi.fn(), theme: vi.fn() }))
vi.mock("@/lib/authMIddleware", () => ({ verifyPostEditor: mocks.guard }))
vi.mock("@/services/post-autosave.service", () => ({ getPostAutosave: mocks.load }))
vi.mock("@/services/media-details.service", () => ({ getMediaItemDetails: mocks.media }))
vi.mock("@/services/post.service", () => ({ getAllCategoriesOptions: async () => [{ slug: "news", name: "News" }] }))
vi.mock("@/lib/site-theme", () => ({ getFrontEndThemeContext: mocks.theme }))
vi.mock("@/lib/widgets/db", () => ({ getAllWidgetAreas: async () => [] }))
vi.mock("@/lib/newsletter/presentation", () => ({ getArticleNewsletter: async () => undefined }))
vi.mock("@/lib/plugins/loader", () => ({ initActivePlugins: async () => ({ applyFilters: async (_name: string, content: string) => content }) }))
vi.mock("@/components/site/templates/post-template", () => ({ PostTemplate: () => null }))
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND") } }))
import Preview, { metadata } from "@/app/editor-preview/page"

beforeEach(() => {
  vi.clearAllMocks()
  mocks.guard.mockResolvedValue({ user: { id: "editor-a", name: "Author" } })
  mocks.load.mockResolvedValue({ savedAt: "2026-12-04T12:00:00.000Z", snapshot: editorSnapshot({ title: "Current edits", selectedCategories: ["news"] }) })
  mocks.theme.mockResolvedValue({ locale: "en" })
})
it("loads only the signed-in editor's recovery and renders it without tracking views", async () => {
  const result = await Preview({ searchParams: Promise.resolve({ document: "post:1" }) })
  expect(mocks.load).toHaveBeenCalledWith("editor-a", "post:1")
  expect(result.props.article.title).toBe("Current edits")
  expect(result.props.article.categories).toEqual(["News"])
  expect(result.props.trackViews).toBe(false)
  expect(metadata.robots).toEqual({ index: false, follow: false })
})
it("rejects malformed document keys before reading recovery data", async () => {
  await expect(Preview({ searchParams: Promise.resolve({ document: "../private" }) })).rejects.toThrow("NOT_FOUND")
  expect(mocks.load).not.toHaveBeenCalled()
})
it("does not render when authentication fails", async () => {
  mocks.guard.mockRejectedValue(new Error("UNAUTHORIZED"))
  await expect(Preview({ searchParams: Promise.resolve({ document: "post:1" }) })).rejects.toThrow("UNAUTHORIZED")
  expect(mocks.load).not.toHaveBeenCalled()
})
it("does not fall back to another user's or public post when recovery is absent", async () => {
  mocks.load.mockResolvedValue(null)
  await expect(Preview({ searchParams: Promise.resolve({ document: "post:1" }) })).rejects.toThrow("NOT_FOUND")
})
it("uses the selected image and its credit, but rejects unsafe image URLs", async () => {
  mocks.load.mockResolvedValue({ savedAt: "2026-12-04T12:00:00.000Z", snapshot: editorSnapshot({ featuredImageId: "123" }) })
  mocks.media.mockResolvedValue({ mimeType: "image/jpeg", url: "/uploads/photo.jpg", credit: "Photographer", caption: "Caption" })
  let result = await Preview({ searchParams: Promise.resolve({ document: "post:1" }) })
  expect(mocks.media).toHaveBeenCalledWith(123)
  expect(result.props.article.imageUrl).toBe("/uploads/photo.jpg")
  expect(result.props.article.imageCredit).toBe("Photographer")
  mocks.media.mockResolvedValue({ mimeType: "image/jpeg", url: "javascript:alert(1)" })
  result = await Preview({ searchParams: Promise.resolve({ document: "post:1" }) })
  expect(result.props.article.hasFeaturedImage).toBe(false)
})
