import { describe, expect, it } from "vitest"
import { siteSchema } from "@/lib/seo/site"
import { serializeJsonLd } from "@/lib/seo/urls"

describe("homepage site schema", () => {
  const site = {
    base: "https://news.example",
    defaultLocale: "ar",
    languages: [{ code: "ar" }, { code: "en" }],
    logo: { url: "/uploads/logo.png" },
    options: {
      blogname: "Publisher",
      blogdescription: "News",
      blog_public: "1",
      site_identity_translations: JSON.stringify({
        en: { title: "English Publisher" },
      }),
    },
  }
  it("uses configured identity and connects WebSite to the publisher", () => {
    const result = siteSchema(site)!
    expect(result["@graph"][0]).toMatchObject({
      "@type": "WebSite",
      url: site.base,
      name: "Publisher",
      alternateName: ["English Publisher"],
      inLanguage: ["ar", "en"],
      publisher: { "@id": `${site.base}/#publisher` },
    })
    expect(result["@graph"][1]).toMatchObject({
      "@type": "Organization",
      "@id": `${site.base}/#publisher`,
      logo: { url: `${site.base}/uploads/logo.png` },
    })
    expect(
      serializeJsonLd(
        siteSchema({
          ...site,
          options: { ...site.options, blogname: "</script>" },
        })
      )
    ).not.toContain("</script>")
  })
  it("does not advertise non-indexable sites", () => {
    expect(
      siteSchema({ ...site, options: { ...site.options, blog_public: "0" } })
    ).toBeNull()
  })
})
