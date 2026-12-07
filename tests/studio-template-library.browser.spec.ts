import { test, expect } from "@playwright/test"
import { build } from "esbuild"
import { fileURLToPath } from "node:url"
import en from "../templates/language/en.json" with { type: "json" }
import ar from "../templates/language/ar.json" with { type: "json" }
declare global { interface Window { TemplateLibraryFixture: typeof import("./fixtures/studio-template-library.fixture") } }
let files: { path: string; text: string }[]
test.beforeAll(async () => {
  files = (await build({ entryPoints: [fileURLToPath(new URL("./fixtures/studio-template-library.fixture.tsx", import.meta.url))], bundle: true, write: false, outdir: "test-results/template-library", platform: "browser", format: "iife", globalName: "TemplateLibraryFixture" })).outputFiles
})
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.setContent('<div id="fixture"></div>')
  await page.addStyleTag({ content: "*{box-sizing:border-box}body{margin:0;font-family:Arial}button,select{font:inherit}" })
  for (const file of files) if (file.path.endsWith(".css")) await page.addStyleTag({ content: file.text }); else await page.addScriptTag({ content: file.text })
})
for (const rtl of [false, true]) test(`visual templates select independent feeds and fit mobile (${rtl ? "ar" : "en"})`, async ({ page }, testInfo) => {
  const dict = rtl ? ar : en
  const t = (key: string) => dict[`admin.studio.template.${key}` as keyof typeof dict]
  await page.evaluate(rtl => window.TemplateLibraryFixture.render(rtl), rtl)
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  await expect(dialog.locator("button[data-template] svg")).toHaveCount(7)
  await page.getByRole("button", { name: t("news_portal"), exact: true }).click()
  await expect(page.getByLabel(t("lead_feed"))).toHaveValue("")
  await page.getByLabel(t("lead_feed")).selectOption("category-a")
  await page.getByLabel(t("sidebar_feed")).selectOption("category-b")
  await expect(page.getByLabel(t("lead_feed")).locator("option")).toHaveCount(3)
  await page.screenshot({ path: testInfo.outputPath(`template-library-${rtl ? "ar" : "en"}.png`) })
  await page.getByRole("button", { name: t("insert"), exact: true }).click()
  expect(await page.evaluate(() => window.TemplateLibraryFixture.result())).toMatchObject({ id: "news_portal", options: { locale: rtl ? "ar" : "en", categories: ["category-a", "category-b", "", "", ""] } })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await dialog.evaluate(node => node.scrollWidth > node.clientWidth + 1)).toBe(false)
  await page.getByRole("button", { name: t("insert"), exact: true }).scrollIntoViewIfNeeded()
  await expect(page.getByRole("button", { name: t("insert"), exact: true })).toBeInViewport()
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
})
