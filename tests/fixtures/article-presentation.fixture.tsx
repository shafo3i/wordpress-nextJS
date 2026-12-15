import { createRoot } from "react-dom/client"
import { PostTemplate } from "../../components/site/templates/post-template"
import { DEFAULT_THEME } from "../../components/site/utils"
import type { MediaAttributions } from "../../db/schema/cms-media-details"
import type { ThemeMods } from "../../lib/themes/types"
import { getThemeDefaultMods } from "../../lib/customizer/resolve"
import en from "../../templates/language/en.json"
import ar from "../../templates/language/ar.json"
import { CategoryCard } from "../../components/site/templates/category-card"
import { getArchiveSettings } from "../../lib/customizer/archive"
export function renderCategory() {
  root ||= createRoot(document.getElementById("fixture")!)
  root.render(<CategoryCard theme={DEFAULT_THEME} settings={getArchiveSettings()} post={{ id: "1", title: "Tall image", slug: "tall", excerpt: "", content: "", date: new Date(), authorName: "", categories: [], tags: [], imageUrl: "/uploads/cover.jpg", imageWidth: 400, imageHeight: 800 }} />)
}
let root: ReturnType<typeof createRoot>
export function render(locale: "en" | "ar", mods: ThemeMods, attribution?: { credit: string; caption: string; attributions?: MediaAttributions; defaultLocale?: string }) {
  root ||= createRoot(document.getElementById("fixture")!)
  const theme = { ...DEFAULT_THEME, defaultLocale: attribution?.defaultLocale || locale, locale, direction: locale === "ar" ? "rtl" as const : "ltr" as const, dict: locale === "ar" ? ar : en, mods: { ...getThemeDefaultMods("pressforge-broadsheet"), ...mods } }
  root.render(<PostTemplate trackViews={false} theme={theme} relatedPosts={[]} sidebarWidgets={[{ id: "sidebar", type: "recent_posts", title: "" }]} newsletter={{ brandName: "Managed newsletter title", pitch: "Managed newsletter description", buttonText: "Managed subscribe button" }} article={{ id: "1", title: "Article", slug: "article", excerpt: "Summary", content: '<p>Article body</p><div class="wp-plugin-related-posts"><a href="#related" class="wp-related-card"><p class="wp-related-title">Related headline</p></a></div>' , date: new Date("2026-01-01T00:00:00Z"), authorName: "Writer", categories: [], tags: ["News", "News", "<script>bad</script>"], imageCredit: attribution?.credit ?? "Photo Agency", imageCaption: attribution?.caption ?? "Photo caption", imageAttributions: attribution?.attributions, imageAlt: "Photo alternative", imageUrl: "/uploads/cover.jpg", hasFeaturedImage: true }} />)
}
