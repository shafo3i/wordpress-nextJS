import { expect, it } from "vitest"
import { sanitizeMods, resolveMods } from "@/lib/customizer/resolve"
import { typographySection } from "@/lib/customizer/core-sections/typography"
import { localizeSetting } from "@/lib/customizer/i18n"
import { buildThemeCss } from "@/lib/customizer/css"
import en from "@/templates/language/en.json"
import ar from "@/templates/language/ar.json"

it("saves independent navigation and Arabic heading weights while rejecting invalid values", () => {
  const values = {
    headingFontWeight: "300",
    navFontWeight: "500",
    arabicHeadingFontWeight: "600",
    arabicNavFontWeight: "400",
  }
  expect(sanitizeMods("pressforge-broadsheet", values)).toEqual(values)
  for (const id of Object.keys(values)) {
    expect(
      sanitizeMods("pressforge-broadsheet", { [id]: "700; color:red" })
    ).toEqual({})
  }
})

it("localizes every weight choice including light, medium and Arabic inheritance", () => {
  const settings = typographySection.groups.flatMap((group) => group.settings)
  for (const id of [
    "headingFontWeight",
    "navFontWeight",
    "arabicHeadingFontWeight",
    "arabicNavFontWeight",
  ]) {
    const setting = settings.find((item) => item.id === id)!
    expect(setting).toBeDefined()
    expect(setting.options?.map((option) => option.value)).toEqual(
      expect.arrayContaining(["300", "400", "500", "600", "700", "800", "900"])
    )
    for (const dict of [en, ar]) {
      const localized = localizeSetting(setting, dict)
      expect(localized.label).not.toBe("")
      for (const option of localized.options!) expect(option.label).not.toBe("")
    }
  }
})

it("emits language-specific variables and retains inherited defaults", () => {
  const css = buildThemeCss(
    resolveMods("pressforge-broadsheet", {
      headingFontWeight: "300",
      navFontWeight: "500",
      arabicHeadingFontWeight: "600",
      arabicNavFontWeight: "400",
    })
  )
  expect(css).toContain("--theme-heading-weight: 300;")
  expect(css).toContain("--theme-nav-weight: 500;")
  expect(css).toContain("--theme-heading-weight: 600;")
  expect(css).toContain("--theme-nav-weight: 400;")
  const inherited = resolveMods("pressforge-broadsheet", {})
  expect(inherited.navFontWeight).toBe("700")
  expect(inherited.arabicHeadingFontWeight).toBe("")
  expect(inherited.arabicNavFontWeight).toBe("")
})
