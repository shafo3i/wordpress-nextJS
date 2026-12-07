import { createStudioContainerFromPreset, createStudioElement } from "./tree-helpers"
import { sanitizeStudioDocument } from "./sanitize"
import type { StudioDocumentData, StudioElement } from "./types"

/** Bring classic content into an empty canvas; never replace an authored layout. */
export function prepareStudioPageDocument(document: StudioDocumentData, content: string): StudioDocumentData {
  const hasWidget = (elements: StudioElement[]): boolean => elements.some(element => element.elType === "widget" || hasWidget(element.elements))
  if (!content.trim() || hasWidget(document.elements)) return document
  const section = createStudioContainerFromPreset("100")
  const widget = createStudioElement("html")
  widget.settings.htmlCode = content
  section.elements[0].elements.push(widget)
  return sanitizeStudioDocument({ ...document, elements: [...document.elements, section] })
}
