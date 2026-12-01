import { describe, expect, it, vi } from "vitest"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
vi.mock("next/link", () => ({ default: ({ children, ...props }: { children: React.ReactNode }) => createElement("a", props, children) }))
vi.mock("@/components/site/sidebar/sidebar-renderer", () => ({ SidebarWidgetRenderer: () => null }))
import { SiteFooter } from "@/components/site/footer/site-footer"
import { DEFAULT_THEME } from "@/components/site/utils"
describe("footer logo rendering", () => {
  it.each(["ltr", "rtl"] as const)("retains fixed platform branding independently of copyright settings in %s", direction => {
    const html = renderToStaticMarkup(createElement(SiteFooter, { theme: { ...DEFAULT_THEME, direction, footerCopyright: "", mods: { footerCopyright: "Publication credit", showFooterSocials: false, showBackToTop: false } } }))
    expect(html).toContain("Publication credit")
    expect(html).toContain("Powered by")
    expect(html).toContain("PressForge CMS")
    expect(html).toContain('dir="ltr"')
  })
  it("uses the footer variant without replacing the header asset", () => {
    const theme = { ...DEFAULT_THEME, mods: { ...DEFAULT_THEME.mods, logoUrl: "/uploads/header.webp", footerLogoUrl: "/uploads/footer.webp" } }
    const html = renderToStaticMarkup(createElement(SiteFooter, { theme }))
    expect(html).toContain('url=%2Fuploads%2Ffooter.webp')
    expect(html).not.toContain('url=%2Fuploads%2Fheader.webp')
    expect(theme.mods.logoUrl).toBe("/uploads/header.webp")
  })
  it("falls back to the header logo when the footer selection is removed", () => {
    const theme = { ...DEFAULT_THEME, mods: { ...DEFAULT_THEME.mods, logoUrl: "/uploads/header.webp", footerLogoUrl: "" } }
    expect(renderToStaticMarkup(createElement(SiteFooter, { theme }))).toContain('url=%2Fuploads%2Fheader.webp')
  })
})
