import { createRoot } from "react-dom/client"
import { StudioTemplateLibrary } from "../../app/(admin)/admincp/studio/[id]/_components/studio-template-library"
import type { createStarterTemplateElements } from "../../lib/studio/tree-helpers"
import en from "../../templates/language/en.json"
import ar from "../../templates/language/ar.json"

let root: ReturnType<typeof createRoot>
let inserted: { id: string; options: Parameters<typeof createStarterTemplateElements>[1] } | undefined
export const result = () => inserted
export function render(rtl: boolean) {
  root ??= createRoot(document.getElementById("fixture")!)
  inserted = undefined
  const locale = rtl ? "ar" : "en"
  root.render(<StudioTemplateLibrary key={locale} locale={locale} direction={rtl ? "rtl" : "ltr"} dict={rtl ? ar : en}
    categories={[{ id: "1", name: "Category A", slug: "category-a", locale, translationGroupId: null }, { id: "2", name: "Category B", slug: "category-b", locale, translationGroupId: null }, { id: "3", name: "Other language", slug: "other", locale: rtl ? "en" : "ar", translationGroupId: null }]}
    onClose={() => root.render(<p id="closed" />)} onInsert={(id, options) => { inserted = { id, options } }} />)
}
