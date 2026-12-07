import { describe, expect, it } from "vitest"
import { existsSync } from "node:fs"
import { fundingPageContent } from "@/lib/funding-page-migration"
import en from "@/templates/language/en.json"
import ar from "@/templates/language/ar.json"

describe("funding pages become ordinary CMS content", () => {
  it.each([en, ar])(
    "preserves both pages' wording and localized links",
    (dict) => {
      for (const kind of ["support", "sponsor"] as const) {
        const result = fundingPageContent(
          kind,
          dict,
          "shafei@hookbase.dev",
          "/en"
        )
        expect(result.title).toBe(dict[`site.funding.${kind}.title`])
        expect(result.excerpt).toBe(dict[`site.funding.${kind}.intro`])
        expect(result.content).toContain(dict["site.funding.independence_body"])
        expect(result.content).toContain('href="mailto:shafei@hookbase.dev"')
        expect(result.content).toContain('href="/en/support"')
        expect(result.content).toContain('href="/en/sponsor"')
      }
    }
  )
  it("escapes stored translation text and rejects unsafe email links", () => {
    const result = fundingPageContent(
      "support",
      {
        ...en,
        "site.funding.support.offer_body": '<img src=x onerror="evil()">',
      },
      "javascript:evil()",
      ""
    )
    expect(result.content).not.toContain("<img")
    expect(result.content).not.toContain("mailto:")
    expect(result.content).toContain("&lt;img")
  })
  it("does not reserve support and sponsor URLs outside the CMS router", () => {
    for (const route of [
      "app/support/page.tsx",
      "app/sponsor/page.tsx",
      "app/[lang]/support/page.tsx",
      "app/[lang]/sponsor/page.tsx",
    ])
      expect(existsSync(route)).toBe(false)
    expect(existsSync("app/[lang]/page.tsx")).toBe(true)
    expect(existsSync("app/[lang]/[slug]/page.tsx")).toBe(true)
  })
})
