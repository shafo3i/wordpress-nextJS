import { expect, it, vi } from "vitest"
vi.mock("isomorphic-dompurify", () => ({ default: { isSupported: true, sanitize: vi.fn(() => null) } }))
import { contentPlainText } from "@/lib/content-text"
import { renderPostMedia } from "@/lib/post-content-media"
import { sanitizePluginMarkup } from "@/lib/plugins/markup"
import { sanitizeStudioMarkup } from "@/lib/studio/sanitize"
import { importArticleHtml } from "@/scripts/wordpress_migration/content"

it("returns no content if DOMPurify cannot create a fragment", () => {
  const input = '<p>Text<img src=x onerror="alert(1)"></p>'
  expect(contentPlainText(input)).toBe("")
  expect(renderPostMedia(input)).toBe("")
  expect(sanitizePluginMarkup(input)).toBe("")
  expect(sanitizeStudioMarkup(input)).toBe("")
  expect(importArticleHtml(input, value => value)).toBe("")
})
