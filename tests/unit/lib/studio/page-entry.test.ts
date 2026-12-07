import { expect, it } from "vitest"
import { prepareStudioPageDocument } from "@/lib/studio/page-entry"
import { studioPagePath } from "@/lib/studio/urls"
import { createStudioElement, parseStudioDocument } from "@/lib/studio/tree-helpers"

it("imports classic HTML into an otherwise empty Studio document without changing the source", () => {
  const source = parseStudioDocument(null)
  const document = prepareStudioPageDocument(source, '<h2>Privacy</h2><p>Policy <strong>text</strong></p><script>alert(1)</script>')
  const block = document.elements.at(-1)!.elements[0].elements[0]
  expect(block.widgetType).toBe("html")
  expect(block.settings.htmlCode).toContain("<strong>text</strong>")
  expect(block.settings.htmlCode).not.toContain("<script")
  expect(source.elements).toHaveLength(1)
})
it("preserves existing Studio content and does not insert classic text twice", () => {
  const source = parseStudioDocument(null)
  source.elements.push(createStudioElement("heading"))
  expect(prepareStudioPageDocument(source, "<p>Classic text</p>")).toBe(source)
  const imported = prepareStudioPageDocument(parseStudioDocument(null), "<p>Classic text</p>")
  expect(prepareStudioPageDocument(imported, "<p>Classic text</p>")).toBe(imported)
})
it("builds encoded live page paths using the page language and homepage assignment", () => {
  expect(studioPagePath("privacy", "en", "ar", false)).toBe("/en/privacy")
  expect(studioPagePath("privacy", "ar", "ar", false)).toBe("/privacy")
  expect(studioPagePath("privacy", "en", "ar", true)).toBe("/en")
  expect(studioPagePath("privacy", "ar", "ar", true)).toBe("/")
  expect(studioPagePath("a/b", "ar", "ar", false)).toBe("/a%2Fb")
})
