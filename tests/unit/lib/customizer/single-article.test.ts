import { describe, expect, it } from "vitest"
import { sanitizeMods } from "@/lib/customizer/resolve"
import { singleSection } from "@/lib/customizer/core-sections/single"
import { localizeSetting } from "@/lib/customizer/i18n"
import { buildThemeCss } from "@/lib/customizer/css"
import en from "@/templates/language/en.json"
import ar from "@/templates/language/ar.json"
describe("single article presentation controls", () => {
  it("defaults to sharp image corners and validates caption colours", () => {
    const settings = singleSection.groups.flatMap(group => group.settings)
    expect(settings.find(setting => setting.id === "singleImageRadius")?.default).toBe(0)
    expect(sanitizeMods("pressforge-broadsheet", { singleImageCaptionBackground: "#ffffff", singleImageCaptionColor: "red;display:none" })).toEqual({ singleImageCaptionBackground: "#ffffff" })
    for (const id of ["singleImageCaptionBackground", "singleImageCaptionColor"]) {
      for (const dict of [en, ar]) expect(localizeSetting(settings.find(setting => setting.id === id)!, dict).label).not.toBe("")
    }
  })
  it("supports independent related-news frames, edges and safe colours", () => {
    expect(sanitizeMods("pressforge-broadsheet", {
      singleRelatedBorder: false, singleRelatedCardBorder: true,
      singleRelatedBottom: 0, singleRelatedCardTop: 3,
      singleRelatedRadius: 0, singleRelatedCardRadius: 0,
      singleRelatedLinkColor: "red;display:none", singleRelatedHoverColor: "#123456",
    })).toEqual({ singleRelatedBorder: false, singleRelatedCardBorder: true,
      singleRelatedBottom: 0, singleRelatedCardTop: 3,
      singleRelatedRadius: 0, singleRelatedCardRadius: 0, singleRelatedHoverColor: "#123456" })
    const settings = singleSection.groups.flatMap(group => group.settings).filter(setting => setting.id.startsWith("singleRelated"))
    expect(settings.length).toBeGreaterThan(10)
    for (const setting of settings) for (const dict of [en, ar]) expect(localizeSetting(setting, dict).label).not.toBe("")
    const css = buildThemeCss({ singleRelatedBorder: false, singleRelatedCardBorder: false })
    expect(css).toContain(".wp-plugin-related-posts")
    expect(css).toContain(".wp-related-card")
    expect(css).toContain("--theme-related-card-bottom")
    expect(css).toContain("--theme-related-hover")
  })
  it("preserves zero radii and explicit newsletter/border/shadow choices", () => {
    expect(sanitizeMods("pressforge-broadsheet", { singleShowNewsletter: false, singleNewsletterBorder: false, singleNewsletterRadius: 0, singleContentRadius: 0, singleImageRadius: 0, singleContentShadow: false, singleNewsletterShadow: false })).toEqual({ singleShowNewsletter: false, singleNewsletterBorder: false, singleNewsletterRadius: 0, singleContentRadius: 0, singleImageRadius: 0, singleContentShadow: false, singleNewsletterShadow: false })
  })
  it("localizes every added control and scopes newsletter styling to article placement", () => {
    const ids = ["singleShowNewsletter", "singleNewsletterBorder", "singleNewsletterRadius", "singleContentRadius", "singleImageRadius", "singleContentShadow", "singleNewsletterShadow"]
    for (const id of ids) {
      const setting = singleSection.groups.flatMap(group => group.settings).find(setting => setting.id === id)
      expect(setting).toBeDefined()
      for (const dict of [en, ar]) expect(localizeSetting(setting!, dict).label).not.toBe("")
    }
    const css = buildThemeCss({ singleNewsletterBorder: false, singleNewsletterShadow: false })
    expect(css).toContain('[data-single-article] [data-newsletter-source="article_footer"]')
    expect(css).toContain("border-width: 0 !important")
  })
})
