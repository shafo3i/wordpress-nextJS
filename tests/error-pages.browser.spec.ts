import { test, expect } from "@playwright/test"
import { build } from "esbuild"
import en from "../templates/language/en.json" with { type: "json" }
import ar from "../templates/language/ar.json" with { type: "json" }

let js: string
let css: string
test.beforeAll(async () => {
  const result = await build({ entryPoints: ["tests/fixtures/error-pages.fixture.tsx"], bundle: true, write: false, outdir: "tests/.error-pages", platform: "browser", format: "iife", globalName: "ErrorFixture" })
  js = result.outputFiles.find(file => file.path.endsWith(".js"))!.text
  css = result.outputFiles.find(file => file.path.endsWith(".css"))!.text
})

for (const locale of ["ar", "en"] as const) {
  test(`missing pages and runtime errors are readable and recoverable (${locale})`, async ({ page }, testInfo) => {
    const dict = locale === "ar" ? ar : en
    await page.setViewportSize({ width: 390, height: 844 })
    await page.setContent('<div id="fixture"></div>')
    await page.addStyleTag({ content: css })
    await page.addScriptTag({ content: js })
    for (const missing of [true, false]) {
      await page.evaluate(({ locale, missing }) => (window as unknown as { ErrorFixture: { render: (locale: string, missing: boolean) => void } }).ErrorFixture.render(locale, missing), { locale, missing })
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(dict[missing ? "site.errors.not_found_title" : "site.errors.unexpected_title"])
      await expect(page.getByRole("main")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr")
      await expect(page.getByRole("link", { name: dict["site.errors.home"] })).toHaveAttribute("href", locale === "ar" ? "/" : "/en")
      await expect(page.locator("body")).not.toContainText("SECRET DATABASE QUERY")
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      if (!missing) {
        await page.getByRole("button", { name: dict["site.errors.retry"] }).click()
        await expect(page.locator("body")).toHaveAttribute("data-retried", "true")
      }
    }
    await page.screenshot({ path: testInfo.outputPath(`${locale}-error-mobile.png`) })
  })
}

test("database-independent fallback can switch between Arabic and English", async ({ page }) => {
  await page.setContent('<div id="fixture"></div>')
  await page.addStyleTag({ content: css })
  await page.addScriptTag({ content: js })
  await page.evaluate(() => (window as unknown as { ErrorFixture: { render: (locale: string, missing: boolean, fallback: boolean) => void } }).ErrorFixture.render("en", false, true))
  await page.getByRole("button", { name: ar["language.native_name"] }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar["site.errors.unexpected_title"])
  await page.getByRole("button", { name: en["language.native_name"] }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en["site.errors.unexpected_title"])
})
