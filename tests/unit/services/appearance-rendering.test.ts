import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
import en from "@/templates/language/en.json"
import ar from "@/templates/language/ar.json"
import { CustomHtmlRender } from "@/widgets/custom-html"
import { AdManagerRender } from "@/widgets/ad-manager"
import { AdBanner } from "@/components/site/ad-banner"
import { DEFAULT_THEME } from "@/components/site/utils"
describe("Appearance HTML renderer boundaries", () => {
  it.each([en, ar])(
    "sanitizes custom HTML at the final sink and escapes the widget title",
    (dict) => {
      const html = renderToStaticMarkup(
        createElement(CustomHtmlRender, {
          theme: { ...DEFAULT_THEME, dict },
          item: {
            id: "a",
            type: "custom_html",
            title: "<script>Title</script>",
            content:
              '<p>Safe</p><script>alert(1)</script><img src=x onerror="alert(1)"><iframe src="https://evil.test"></iframe>',
            config: { adType: "html", sponsorName: "<script>Title</script>" },
          },
        })
      )
      expect(html).toContain("<p>Safe</p>")
      expect(html).not.toMatch(/<script|onerror|<iframe/)
      expect(html).toContain("&lt;script&gt;")
    }
  )
  it.each([en, ar])(
    "does not render retired ad HTML or independent banners",
    (dict) => {
      for (const adType of ["html", "banner"]) {
        const html = renderToStaticMarkup(
          createElement(AdManagerRender, {
            theme: { ...DEFAULT_THEME, dict },
            item: {
              id: "a",
              type: "plugin_ad",
              title: "<script>Title</script>",
              content:
                '<p>Safe</p><script>alert(1)</script><img src=x onerror="alert(1)">',
              config: {
                adType,
                imageUrl: "/uploads/banner.png",
                targetUrl: "https://example.com/offer",
              },
            },
          })
        )
        expect(html).toBe("")
      }
    }
  )
  it("rejects unsafe images and omits unsafe destination links at the current ad sink", () => {
    const ad = {
      id: "1",
      imageUrl: "/uploads/banner.png",
      targetUrl: "https://example.com/offer",
      altText: 'Offer "now"',
      sponsorName: "<script>Sponsor</script>",
      disclosure: "sponsored" as const,
      endsAt: "",
    }
    for (const imageUrl of [
      "data:text/html,evil",
      "javascript:alert(1)",
      "//evil.test",
    ]) {
      expect(
        renderToStaticMarkup(
          createElement(AdBanner, { ad: { ...ad, imageUrl }, dict: en })
        )
      ).toBe("")
    }
    const html = renderToStaticMarkup(
      createElement(AdBanner, {
        ad: { ...ad, targetUrl: "javascript:alert(1)" },
        dict: en,
      })
    )
    expect(html).toContain("<img")
    expect(html).not.toContain("<a ")
    expect(html).not.toMatch(/<script|javascript:/)
    expect(html).toContain("&lt;script&gt;Sponsor&lt;/script&gt;")
    const linked = renderToStaticMarkup(
      createElement(AdBanner, { ad, dict: en })
    )
    expect(linked).toContain('rel="sponsored nofollow noopener noreferrer"')
    expect(linked).toContain('href="https://example.com/offer"')
    expect(linked).not.toContain('width="1200"')
    expect(linked).toContain("w-auto max-w-full")
    const hidden = renderToStaticMarkup(
      createElement(AdBanner, {
        ad: { ...ad, showSponsorName: false },
        dict: en,
      })
    )
    expect(hidden).not.toContain("&lt;script&gt;Sponsor")
    expect(hidden).toContain(en["admin.ads.sponsored"])
    expect(hidden).toContain('rel="sponsored nofollow noopener noreferrer"')
  })
})
