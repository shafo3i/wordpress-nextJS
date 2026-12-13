import { test, expect, type Page } from "@playwright/test"
import { build } from "esbuild"
import { fileURLToPath } from "node:url"
import en from "../templates/language/en.json" with { type: "json" }
import ar from "../templates/language/ar.json" with { type: "json" }

declare global {
  interface Window {
    StudioDesignFixture: typeof import("./fixtures/studio-design.fixture")
  }
}
const renderWarnings = new WeakMap<Page, string[]>()

test("newspaper and portal layouts remain editable, responsive and free of duplicate stories", async ({ page }) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1500, height: 1000 })
  for (const rtl of [false, true]) for (const mode of ["newspaper", "portal"]) {
    const dict = rtl ? ar : en
    await page.evaluate(({mode, rtl}) => window.StudioDesignFixture.render(mode, rtl, 900, true, undefined, 10), {mode, rtl})
    const stories = page.locator("#preview [data-newsroom-story]")
    await expect(stories).toHaveCount(10)
    expect(new Set(await stories.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-newsroom-story")))).size).toBe(10)
    await page.locator("#inspector details").evaluateAll(nodes => nodes.forEach(node => (node as HTMLDetailsElement).open = true))
    await page.getByLabel(dict["admin.studio.design.titleHoverStyle"], { exact: true }).selectOption("underline")
    const title = page.locator("#preview [data-studio-title]").first()
    await title.hover()
    await expect(title).toHaveCSS("text-decoration-line", "underline")
    await page.getByLabel(dict["admin.studio.design.postDividers"], { exact: true }).selectOption("false")
    await expect(page.locator('#preview [data-studio-divider="top"]').first()).toHaveCSS("border-top-width", "0px")
    await page.evaluate(({mode, rtl}) => window.StudioDesignFixture.render(mode, rtl, 330, true, undefined, 2), {mode, rtl})
    await expect(stories).toHaveCount(2)
    const overflow = await page.locator("#preview").evaluate(node => node.scrollWidth > node.clientWidth + 1)
    expect(overflow).toBe(false)
    expect(renderWarnings.get(page)).toEqual([])
  }
})

test("news image controls change ratio, fit and position and survive saving", async ({ page }) => {
  test.setTimeout(60000)
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    for (const mode of ["compact", "list", "broadsheet", "dual", "newsroom", "collection"]) {
      await page.evaluate(async ({mode, rtl}) => {
        window.StudioDesignFixture.render(mode, rtl, 900)
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      }, {mode, rtl})
      await expect(page.locator("#inspector details").first()).toBeAttached()
      await page.locator("#inspector details").evaluateAll(nodes => nodes.forEach(node => (node as HTMLDetailsElement).open = true))
      const ratio = page.getByLabel(dict["admin.studio.design.imageAspectRatio"], { exact: true })
      await ratio.selectOption("4/3")
      await page.getByLabel(dict["admin.studio.design.imageFit"], { exact: true }).selectOption("contain")
      await page.getByLabel(dict["admin.studio.design.imagePosition"], { exact: true }).selectOption("top")
      const image = page.locator("#preview [data-post-thumbnail] > img").first()
      await expect(image).toHaveCSS("object-fit", "contain")
      await expect(image).toHaveCSS("object-position", "50% 0%")
      await expect(image).toHaveCSS("aspect-ratio", "4 / 3")
      const box = await image.boundingBox()
      expect(box!.width / box!.height).toBeCloseTo(4 / 3, 1)
      await ratio.selectOption("original")
      await expect(image).toHaveCSS("aspect-ratio", "auto")
      await page.evaluate(({mode, rtl}) => window.StudioDesignFixture.render(mode, rtl, 900, false), {mode, rtl})
      await expect(page.locator("#preview [data-s-imageaspectratio]")).toHaveAttribute("data-s-imageaspectratio", "original")
    }
  }
})
test("title hover styles apply across news layouts in both languages", async ({ page }) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1500, height: 1000 })
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    for (const mode of ["compact", "list", "wire", "broadsheet", "dual", "headline"]) {
      await page.evaluate(({ mode, rtl }) => window.StudioDesignFixture.render(mode, rtl, 1000), { mode, rtl })
      await page.locator("#inspector details").first().evaluate((el: HTMLDetailsElement) => el.open = true)
      const control = page.getByRole("combobox", { name: dict["admin.studio.design.titleHoverStyle"], exact: true })
      const title = page.locator("#preview [data-studio-title]").first()
      await page.getByLabel(dict["admin.studio.design.hoverColor"], { exact: true }).fill("#123456")
      for (const value of ["underline", "none", "color", "underline-color"]) {
        await control.selectOption(value)
        await title.hover()
        await expect(title).toHaveCSS("text-decoration-line", value.includes("underline") ? "underline" : "none")
        if (value.includes("color")) await expect(title).toHaveCSS("color", "rgb(18, 52, 86)")
      }
      await page.evaluate(({ mode, rtl }) => window.StudioDesignFixture.render(mode, rtl, 1000, false), { mode, rtl })
      await expect(page.locator("#preview [data-s-title-hover]")).toHaveAttribute("data-s-title-hover", "underline-color")
      await page.locator("#inspector details").first().evaluate((el: HTMLDetailsElement) => el.open = true)
      await control.selectOption("")
      await expect(page.locator("#preview [data-s-title-hover]")).toHaveCount(0)
    }
  }
})

test("Button content, states and element styles survive saving in English and Arabic", async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1500, height: 1000 })
  for (const rtl of [false, true]) {
    const dict: Record<string, string> = rtl ? ar : en
    const t = (key: string) => dict[`admin.studio.button.${key}`]
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("button-public", rtl, 500),
      rtl
    )
    const button = page.locator("#preview [data-studio-button]")
    await expect(button).toHaveCount(0)
    await page
      .getByLabel(t("buttonText"), { exact: true })
      .fill(rtl ? "اقرأ الخبر" : "Read story")
    await expect(button).toHaveAttribute("aria-disabled", "true")
    await page.getByLabel(t("buttonUrl"), { exact: true }).fill("#destination")
    await page.getByLabel(t("new_tab"), { exact: true }).check()
    await page.getByLabel(t("buttonNoFollow"), { exact: true }).check()
    await expect(button).toHaveAttribute("target", "_blank")
    await expect(button).toHaveAttribute("rel", "noopener noreferrer nofollow")
    const typography = page.locator("details").filter({
      has: page.getByText(dict["admin.studio.design.typography"], {
        exact: true,
      }),
    })
    await typography
      .getByLabel(dict["admin.studio.design.size"], { exact: true })
      .fill("23")
    await typography
      .getByLabel(dict["admin.studio.design.color"], { exact: true })
      .fill("#112233")
    await expect(button).toHaveCSS("font-size", "23px")
    await expect(button).toHaveCSS("color", "rgb(17, 34, 51)")
    const appearance = page
      .locator("details")
      .filter({ has: page.getByText(t("appearance"), { exact: true }) })
    await appearance
      .getByLabel(t("background"), { exact: true })
      .fill("#123456")
    for (const side of ["top", "right", "bottom", "left"])
      await appearance
        .getByLabel(t(`padding_${side}`), { exact: true })
        .fill(side === "top" || side === "bottom" ? "0" : "14")
    await appearance.getByLabel(t("radius"), { exact: true }).fill("0")
    await appearance
      .getByLabel(t("width"), { exact: true })
      .selectOption("full")
    await expect(button).toHaveCSS("padding-top", "0px")
    await expect(button).toHaveCSS("padding-right", "14px")
    await expect(button).toHaveCSS("border-radius", "0px")
    await expect(button).toHaveCSS("width", "500px")
    await page
      .getByText(dict["admin.studio.design.border.title"], { exact: true })
      .click()
    const borders = page.locator("details").filter({
      has: page.getByText(dict["admin.studio.design.border.title"], {
        exact: true,
      }),
    })
    await borders
      .getByLabel(dict["admin.studio.design.border.target"], { exact: true })
      .selectOption("button")
    await borders
      .getByLabel(dict["admin.studio.design.border.style"], { exact: true })
      .selectOption("solid")
    for (const side of ["top", "right", "bottom", "left"])
      await borders
        .getByLabel(dict[`admin.studio.design.border.${side}`], { exact: true })
        .fill(side === "bottom" ? "2" : "0")
    await expect(button).toHaveCSS("border-bottom-width", "2px")
    await expect(button).toHaveCSS("border-top-width", "0px")
    await expect(page.locator("#preview > div").first()).toHaveCSS(
      "border-bottom-width",
      "0px"
    )
    await appearance
      .getByLabel(t("state"), { exact: true })
      .selectOption("hover")
    await appearance
      .getByLabel(t("background"), { exact: true })
      .fill("#445566")
    await appearance.getByLabel(t("color"), { exact: true }).fill("#ffffff")
    await appearance
      .getByLabel(t("borderColor"), { exact: true })
      .fill("#123456")
    await button.hover()
    await expect(button).toHaveCSS("background-color", "rgb(68, 85, 102)")
    await expect(button).toHaveCSS("color", "rgb(255, 255, 255)")
    await expect(button).toHaveCSS("border-bottom-color", "rgb(18, 52, 86)")
    await page.mouse.move(0, 0)
    await appearance
      .getByLabel(t("state"), { exact: true })
      .selectOption("focus")
    await appearance
      .getByLabel(t("background"), { exact: true })
      .fill("#abcdef")
    await page.keyboard.press("Tab")
    await button.focus()
    await expect(button).toHaveCSS("background-color", "rgb(171, 205, 239)")
    await expect(button).toHaveCSS("outline-width", "2px")
    await appearance
      .getByRole("button", { name: t("reset_state"), exact: true })
      .click()
    await page.keyboard.press("Tab")
    await button.focus()
    await expect(button).toHaveCSS("background-color", "rgb(18, 52, 86)")
    await typography.locator("select").nth(1).selectOption("mobile")
    await typography
      .getByLabel(dict["admin.studio.design.size"], { exact: true })
      .fill("16")
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render(
          "button-editor",
          rtl,
          500,
          false,
          "mobile"
        ),
      rtl
    )
    await expect(button).toHaveCSS("font-size", "16px")
    await expect(button).not.toHaveAttribute("href")
    await expect(button).toHaveCSS("border-radius", "0px")
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render("button-public", rtl, 500, false),
      rtl
    )
    await expect(button).toHaveCSS("font-size", "23px")
    await expect(button).toHaveAttribute("href", "#destination")
    await expect(button).toHaveCSS("padding-right", "14px")
  }
})

test("target border edges persist independently, respect hiding and reset without affecting other targets", async ({
  page,
}) => {
  for (const rtl of [false, true]) {
    await page.setViewportSize({ width: 1500, height: 1000 })
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render(
          "list",
          rtl,
          1100,
          true,
          undefined,
          5
        ),
      rtl
    )
    await page
      .locator("summary")
      .filter({ hasText: rtl ? "حدود العناصر المستهدفة" : "Target borders" })
      .click()
    const panel = page.locator("details").filter({
      has: page.locator("summary").filter({
        hasText: rtl ? "حدود العناصر المستهدفة" : "Target borders",
      }),
    })
    await panel.locator("select").first().selectOption("card")
    await panel.locator("select").nth(1).selectOption("solid")
    await panel.locator("input:not([type])").fill("#123456")
    await panel.locator('input[type="number"]').nth(0).fill("0")
    await panel.locator('input[type="number"]').nth(1).fill("0")
    await panel.locator('input[type="number"]').nth(2).fill("3")
    await panel.locator('input[type="number"]').nth(3).fill("0")
    const card = page.locator("#preview article").first()
    await expect(card).toHaveCSS("border-bottom-width", "3px")
    await expect(card).toHaveCSS("border-bottom-color", "rgb(18, 52, 86)")
    await expect(card).toHaveCSS("border-top-width", "0px")
    await expect(card).toHaveCSS("border-left-width", "0px")
    await expect(card).toHaveCSS("border-right-width", "0px")
    await panel.locator("select").first().selectOption("sectionHeading")
    await panel.locator("select").nth(1).selectOption("dashed")
    await panel.locator('input[type="number"]').nth(2).fill("4")
    const heading = page
      .locator("#preview [data-studio-section-heading]")
      .first()
    await expect(heading).toHaveCSS("border-bottom-width", "4px")
    await expect(heading).toHaveCSS("border-bottom-style", "dashed")
    await expect(card).toHaveCSS("border-bottom-width", "3px")
    await panel.locator("select").first().selectOption("card")
    await panel.locator('input[type="number"]').nth(2).fill("")
    await expect(panel.locator('input[type="number"]').nth(0)).toHaveValue("0")
    await panel.locator('input[type="number"]').nth(2).fill("3")
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render(
          "list",
          rtl,
          1100,
          false,
          undefined,
          5
        ),
      rtl
    )
    await expect(card).toHaveCSS("border-bottom-width", "3px")
    await expect(heading).toHaveCSS("border-bottom-width", "4px")
    await page
      .locator("summary")
      .filter({
        hasText: rtl
          ? "البطاقات والصور وتخطيط القائمة"
          : "Cards, images and list layout",
      })
      .click()
    await page
      .getByLabel(rtl ? "حدود البطاقات" : "Card outlines", { exact: true })
      .selectOption("false")
    await expect(card).toHaveCSS("border-bottom-width", "0px")
    await expect(heading).toHaveCSS("border-bottom-width", "4px")
    await page
      .getByLabel(rtl ? "حدود البطاقات" : "Card outlines", { exact: true })
      .selectOption("true")
    await expect(card).toHaveCSS("border-bottom-width", "3px")
    await page
      .locator("summary")
      .filter({ hasText: rtl ? "حدود العناصر المستهدفة" : "Target borders" })
      .click()
    await panel.locator("select").first().selectOption("card")
    await panel.getByRole("button").click()
    await expect(heading).toHaveCSS("border-bottom-width", "4px")
    await expect(panel.locator('input[type="number"]').nth(2)).toHaveValue("")
  }
})

test("broadsheet cards, spacing and borders respond independently and survive saving", async ({ page }) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 1600, height: 1000 })
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    await page.evaluate(rtl => window.StudioDesignFixture.render("broadsheet", rtl, 1100, true, undefined, 11), rtl)
    await page.locator("#inspector details").evaluateAll(nodes => nodes.forEach(node => (node as HTMLDetailsElement).open = true))
    await page.getByLabel(dict["admin.studio.design.cardBorders"], { exact: true }).selectOption("true")
    await page.getByLabel(dict["admin.studio.design.cardBorderWidth"], { exact: true }).fill("3")
    await page.getByLabel(dict["admin.studio.design.cardPadding"], { exact: true }).fill("8")
    await page.getByLabel(dict["admin.studio.design.gap"], { exact: true }).fill("20")
    const cards = page.locator("#preview [data-studio-card]")
    await expect(cards).toHaveCount(11)
    for (const card of await cards.all()) {
      await expect(card).toHaveCSS("border-top-width", "3px")
      await expect(card).toHaveCSS("padding-top", "8px")
    }
    for (const briefs of await page.locator("#preview [data-studio-items]").all())
      await expect(briefs).toHaveCSS("row-gap", "20px")
    await page.getByLabel(dict["admin.studio.design.postDividers"], { exact: true }).selectOption("false")
    await expect(cards.first()).toHaveCSS("border-top-width", "3px")
    await expect(page.locator('#preview [data-studio-divider="column"]')).toHaveCSS("border-right-width", "0px")
    await page.evaluate(rtl => window.StudioDesignFixture.render("broadsheet", rtl, 1100, false, undefined, 11), rtl)
    await expect(cards.first()).toHaveCSS("border-top-width", "3px")
    await expect(cards.first()).toHaveCSS("padding-top", "8px")
    await page.locator("#inspector details").evaluateAll(nodes => nodes.forEach(node => (node as HTMLDetailsElement).open = true))
    await page.getByLabel(dict["admin.studio.design.cardBorders"], { exact: true }).selectOption("false")
    for (const card of await cards.all()) await expect(card).toHaveCSS("border-top-width", "0px")
  }
})

test("wrapper, image, post and column borders reach their own rendered targets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.evaluate(() =>
    window.StudioDesignFixture.render(
      "broadsheet",
      false,
      1100,
      true,
      undefined,
      9
    )
  )
  await page.getByText("Target borders", { exact: true }).click()
  const panel = page
    .locator("details")
    .filter({ has: page.getByText("Target borders", { exact: true }) })
  const target = panel.getByLabel("Border target", { exact: true })
  const style = panel.getByLabel("Target border style", { exact: true })
  const edges = panel.locator('input[type="number"]')
  await style.selectOption("solid")
  await panel.getByLabel("Link edge widths", { exact: true }).check()
  await edges.first().fill("5")
  await expect(page.locator("#preview > div").first()).toHaveCSS(
    "border-top-width",
    "5px"
  )
  await expect(
    page.locator('#preview [data-studio-divider="column"]')
  ).toHaveCSS("border-top-width", "0px")
  await target.selectOption("image")
  await style.selectOption("solid")
  await edges.first().fill("2")
  await expect(page.locator("#preview [data-studio-image]").first()).toHaveCSS(
    "border-right-width",
    "2px"
  )
  await expect(
    page.locator("#preview [data-studio-image] img").first()
  ).toHaveCSS("border-right-width", "0px")
  await target.selectOption("postDivider")
  await style.selectOption("dotted")
  await edges.first().fill("0")
  await panel.getByLabel("Link edge widths", { exact: true }).uncheck()
  await edges.first().fill("3")
  await expect(
    page.locator('#preview [data-studio-divider="top"]').first()
  ).toHaveCSS("border-top-width", "3px")
  await target.selectOption("columnDivider")
  await style.selectOption("dashed")
  await edges.nth(1).fill("4")
  await edges.nth(3).fill("0")
  await expect(
    page.locator('#preview [data-studio-divider="column"]')
  ).toHaveCSS("border-right-width", "4px")
  await expect(
    page.locator('#preview [data-studio-divider="column"]')
  ).toHaveCSS("border-left-width", "0px")
  await expect(
    page.locator('#preview [data-studio-divider="top"]').first()
  ).toHaveCSS("border-top-width", "3px")
})

test("card outlines, inner dividers and section underlines are independently controlled", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1500, height: 1000 })
  await page.evaluate(() =>
    window.StudioDesignFixture.render("list", false, 1100, true, undefined, 5)
  )
  await page.getByText("Cards, images and list layout", { exact: true }).click()
  const card = page.locator("#preview article").first(),
    divider = card.locator("[data-studio-divider]").first(),
    heading = page.locator("#preview [data-studio-section-heading]").first()
  await page.getByLabel("Card outlines", { exact: true }).selectOption("true")
  await page
    .getByLabel("Post and column dividers", { exact: true })
    .selectOption("true")
  await page
    .getByLabel("Section title underline", { exact: true })
    .selectOption("true")
  await expect(card).toHaveCSS("border-top-width", "1px")
  await expect(divider).toHaveCSS("border-top-width", "1px")
  await expect(heading).toHaveCSS("border-bottom-width", "1px")
  await page.getByLabel("Card outlines", { exact: true }).selectOption("false")
  await expect(card).toHaveCSS("border-top-width", "0px")
  await expect(divider).toHaveCSS("border-top-width", "1px")
  await page
    .getByLabel("Post and column dividers", { exact: true })
    .selectOption("false")
  await expect(divider).toHaveCSS("border-top-width", "0px")
  await expect(heading).toHaveCSS("border-bottom-width", "1px")
  await page
    .getByLabel("Section title underline", { exact: true })
    .selectOption("false")
  await expect(heading).toHaveCSS("border-bottom-width", "0px")
  await page.getByLabel("Border width (px)", { exact: true }).fill("0")
  await page.getByLabel("Card outlines", { exact: true }).selectOption("true")
  await expect(card).toHaveCSS("border-top-width", "0px")
  await page.evaluate(() =>
    window.StudioDesignFixture.render(
      "broadsheet",
      false,
      1100,
      false,
      undefined,
      9
    )
  )
  const column = page.locator('#preview [data-studio-divider="column"]')
  await expect(column).toHaveCSS("border-inline-start-width", "0px")
  await page.getByText("Cards, images and list layout", { exact: true }).click()
  await page
    .getByLabel("Post and column dividers", { exact: true })
    .selectOption("true")
  await expect(column).toHaveCSS("border-inline-start-width", "1px")
  await page
    .getByLabel("Post and column dividers", { exact: true })
    .selectOption("false")
  await expect(column).toHaveCSS("border-inline-start-width", "0px")
  await page.evaluate(() =>
    window.StudioDesignFixture.render("list", false, 1100, false, undefined, 5)
  )
  await expect(card).toHaveCSS("border-top-width", "0px")
  await expect(divider).toHaveCSS("border-top-width", "0px")
  await expect(heading).toHaveCSS("border-bottom-width", "0px")
})
test.beforeEach(async ({ page }) => {
  await page.route("https://fixture-images.test/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120"/>',
    })
  )
  page.on("pageerror", (error) =>
    console.error("Fixture runtime:", error.message)
  )
  const warnings: string[] = []
  renderWarnings.set(page, warnings)
  page.on("console", (message) => {
    if (/unique.*key|hydration|hydrated/i.test(message.text()))
      warnings.push(message.text())
  })
  const bundle = await build({
    entryPoints: [
      fileURLToPath(
        new URL("./fixtures/studio-design.fixture.tsx", import.meta.url)
      ),
    ],
    bundle: true,
    write: false,
    outdir: "test-results/studio-design-fixture",
    platform: "browser",
    format: "iife",
    globalName: "StudioDesignFixture",
    plugins: [
      {
        name: "next-link-fixture",
        setup(build) {
          build.onResolve(
            { filter: /^@\/components\/admin\/media-select-modal$/ },
            () => ({ path: "media-picker", namespace: "media-picker" })
          )
          build.onLoad({ filter: /.*/, namespace: "media-picker" }, () => ({
            contents:
              'import React from "react"; export function MediaSelectModal({onSelect,mediaType}) { return React.createElement("button", {onClick:()=>onSelect({url:mediaType === "video" ? "/uploads/fixture.mp4" : "https://fixture-images.test/picked.svg",mimeType:mediaType === "video" ? "video/mp4" : "image/svg+xml",altText:"Library alt"})}, "Fixture select"); }',
            loader: "js",
            resolveDir: process.cwd(),
          }))
          build.onResolve({ filter: /^next\/(link|image)$/ }, (args) => ({
            path: args.path,
            namespace: "link",
          }))
          build.onLoad({ filter: /.*/, namespace: "link" }, (args) => ({
            contents: args.path.endsWith("image")
              ? 'import React from "react";export default p=>React.createElement("img",p)'
              : 'import React from "react"; export default function Link(props) { return React.createElement("a",props,props.children); }',
            loader: "js",
            resolveDir: process.cwd(),
          }))
        },
      },
    ],
  })
  await page.setViewportSize({ width: 1200, height: 950 })
  await page.setContent('<div id="fixture"></div>')
  await page.addStyleTag({
    content:
      ":root { --theme-surface:white; --theme-border:#ddd; --theme-heading:#222; --theme-muted:#666; --theme-text:#333; --theme-primary:#2271b1; } body { margin:0; font-family:Arial; } * {box-sizing:border-box} label {display:block} input,select {max-width:100%}",
  })
  for (const file of bundle.outputFiles) {
    if (file.path.endsWith(".css"))
      await page.addStyleTag({ content: file.text })
    else await page.addScriptTag({ content: file.text })
  }
})
test.afterEach(async ({ page }) => {
  expect(renderWarnings.get(page) || []).toEqual([])
})

test("broadsheet and dual-column blocks render every post without duplicate or displaced columns", async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 1600, height: 1000 })
  for (const rtl of [false, true])
    for (const mode of ["broadsheet", "dual"])
      for (const width of [320, 1100])
        for (const count of [1, 2, 3, 4, 6, 7, 8, 11, 12, 20]) {
          await page.evaluate(
            ({ mode, rtl, width, count }) =>
              window.StudioDesignFixture.render(
                mode,
                rtl,
                width,
                true,
                undefined,
                count
              ),
            { mode, rtl, width, count }
          )
          const titles = page.locator("#preview [data-studio-title]")
          await expect(titles).toHaveCount(count)
          const links = await titles.evaluateAll((items) =>
            items.map((item) => item.closest("a")?.getAttribute("href"))
          )
          expect(new Set(links).size).toBe(count)
          if (mode === "broadsheet") {
            const sides = page.locator("#preview [data-broadsheet-side]")
            await expect(sides).toHaveCount(Math.min(2, count - 1))
            for (const side of await sides.all()) {
              await expect(side.locator("[data-studio-image]")).toHaveCount(1)
              await expect(
                side.locator("[data-studio-image] img")
              ).toBeVisible()
              const leadLink = side.locator("a").first()
              expect(await leadLink.getAttribute("href")).toMatch(
                /\/posts\/story-[12]$/
              )
            }
            if (count >= 3) {
              const images = await sides
                .locator("[data-studio-image]")
                .evaluateAll((nodes) =>
                  nodes.map((node) => node.getBoundingClientRect().height)
                )
              expect(Math.abs(images[0] - images[1])).toBeLessThan(1)
            }
          }
          expect(
            await page
              .locator("#preview")
              .evaluate((el) => el.scrollWidth > el.clientWidth)
          ).toBe(false)
          if (mode === "broadsheet" && width === 1100 && count > 4) {
            const columns = page.locator(
              '#preview [data-broadsheet-columns="3"] > div'
            )
            await expect(columns).toHaveCount(3)
            const columnLinks = await columns.evaluateAll((items) =>
              items.map((column) =>
                Array.from(column.querySelectorAll("a[href*='/posts/']")).map(
                  (link) => link.getAttribute("href")
                )
              )
            )
            expect(columnLinks[1]).toHaveLength(1)
            expect(columnLinks[1][0]).toMatch(/\/posts\/story-0$/)
            expect(
              columnLinks[0].length - columnLinks[2].length
            ).toBeLessThanOrEqual(1)
            expect(
              columnLinks[2].length - columnLinks[0].length
            ).toBeLessThanOrEqual(1)
            const tops = await columns.evaluateAll((items) =>
              items.map((item) => item.getBoundingClientRect().top)
            )
            expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1)
          }
        }
})

test("broadsheet card and image corners work individually, linked, saved and reset in both directions", async ({ page }) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 1600, height: 1000 })
  const corners = ["topLeft", "topRight", "bottomRight", "bottomLeft"] as const
  const properties = ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"]
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    await page.evaluate(rtl => window.StudioDesignFixture.render("broadsheet", rtl, 1100, true, undefined, 11), rtl)
    await page.getByText(dict["admin.studio.design.appearance"], { exact: true }).click()
    const linked = page.getByLabel(dict["admin.studio.design.linked"], { exact: true })
    await linked.uncheck()
    const targets: { key: "cardRadius" | "imageRadius"; selector: string; values: number[] }[] = [
      { key: "cardRadius", selector: "#preview [data-studio-card]", values: [7, 11, 15, 19] },
      { key: "imageRadius", selector: "#preview [data-studio-image]", values: [9, 13, 17, 21] },
    ]
    const verify = async () => {
      for (const target of targets) {
        const nodes = page.locator(target.selector)
        await expect(nodes).toHaveCount(target.key === "cardRadius" ? 11 : 3)
        for (const node of await nodes.all())
          for (let index = 0; index < corners.length; index++)
            await expect(node).toHaveCSS(properties[index], `${target.values[index]}px`)
        if (target.key === "imageRadius") {
          for (const image of await nodes.locator("img").all())
            for (let index = 0; index < corners.length; index++)
              await expect(image).toHaveCSS(properties[index], `${target.values[index]}px`)
          for (const frame of await nodes.all()) await expect(frame).toHaveCSS("overflow", "hidden")
        }
      }
    }
    for (const target of targets) {
      const group = page.getByRole("group", { name: dict[`admin.studio.design.${target.key}`], exact: true })
      for (let index = 0; index < corners.length; index++)
        await group.getByLabel(dict[`admin.studio.design.${corners[index]}`], { exact: true }).fill(String(target.values[index]))
    }
    await verify()
    for (const width of [320, 1100]) {
      await page.evaluate(({rtl, width}) => window.StudioDesignFixture.render("broadsheet", rtl, width, false, undefined, 11), {rtl, width})
      await verify()
    }
    await page.getByText(dict["admin.studio.design.appearance"], { exact: true }).click()
    await linked.uncheck()
    for (const target of targets) {
      const group = page.getByRole("group", { name: dict[`admin.studio.design.${target.key}`], exact: true })
      for (let corner = 0; corner < corners.length; corner++) {
        const input = group.getByLabel(dict[`admin.studio.design.${corners[corner]}`], { exact: true })
        await input.fill("")
        const nodes = await page.locator(target.selector).all()
        for (let nodeIndex = 0; nodeIndex < nodes.length; nodeIndex++) {
          const inherited = target.key === "cardRadius" ? 0 : nodeIndex === 1 ? 12 : 8
          await expect(nodes[nodeIndex]).toHaveCSS(properties[corner], `${inherited}px`)
          for (let other = 0; other < corners.length; other++)
            if (other !== corner) await expect(nodes[nodeIndex]).toHaveCSS(properties[other], `${target.values[other]}px`)
        }
        await input.fill(String(target.values[corner]))
      }
    }
    await linked.check()
    for (const target of targets) {
      const group = page.getByRole("group", { name: dict[`admin.studio.design.${target.key}`], exact: true })
      await group.getByLabel(dict["admin.studio.design.topLeft"], { exact: true }).fill("0")
      target.values = [0, 0, 0, 0]
    }
    await verify()
    await page.evaluate(rtl => window.StudioDesignFixture.render("broadsheet", rtl, 320, false, undefined, 11), rtl)
    await verify()
    await page.getByText(dict["admin.studio.design.appearance"], { exact: true }).click()
    for (const target of targets) {
      const group = page.getByRole("group", { name: dict[`admin.studio.design.${target.key}`], exact: true })
      await group.getByLabel(dict["admin.studio.design.topLeft"], { exact: true }).fill("")
      for (const corner of corners) await expect(group.getByLabel(dict[`admin.studio.design.${corner}`], { exact: true })).toHaveValue("")
    }
    await page.evaluate(rtl => window.StudioDesignFixture.render("broadsheet", rtl, 1100, false, undefined, 11), rtl)
    for (const node of await page.locator("#preview [data-studio-card]").all())
      for (const property of properties) await expect(node).toHaveCSS(property, "0px")
    const images = page.locator("#preview [data-studio-image]")
    for (const property of properties) {
      await expect(images.nth(0)).toHaveCSS(property, "8px")
      await expect(images.nth(1)).toHaveCSS(property, "12px")
      await expect(images.nth(2)).toHaveCSS(property, "8px")
    }
  }
})

test("zero legacy radius removes actual broadsheet and dual-card image clipping", async ({
  page,
}) => {
  for (const mode of ["broadsheet", "dual"]) {
    await page.evaluate(
      (mode) =>
        window.StudioDesignFixture.render(mode, false, 700, true, undefined, 8),
      mode
    )
    const image = page.locator("#preview [data-studio-image]").first()
    await expect(image).not.toHaveCSS("border-top-left-radius", "0px")
    await page
      .getByText("Element surface and inherited defaults", { exact: true })
      .click()
    const radius = page.getByRole("spinbutton", { name: /border radius/i })
    await expect(radius).toHaveValue("")
    await radius.fill("0")
    await expect(image).toHaveCSS("border-top-left-radius", "0px")
    for (const surface of await page
      .locator("#preview [data-studio-card]")
      .all())
      await expect(surface).toHaveCSS("border-top-left-radius", "0px")
  }
})

test("editor snapshot hydrates without an Undo attribute mismatch when live history changed", async ({
  page,
}) => {
  await page.evaluate(() => window.StudioDesignFixture.hydrateEditor())
  await expect(
    page.getByRole("button", { name: "Hydration undo" })
  ).toBeEnabled()
  expect(
    await page.evaluate(() => window.StudioDesignFixture.getHydrationErrors())
  ).toEqual([])
})

test("typography overrides, square corners and reset survive serialization", async ({
  page,
}) => {
  await page.evaluate(() => window.StudioDesignFixture.render())
  const title = page.locator("#preview h3").first()
  await expect(title).toHaveCSS("font-size", "15px")
  await page.getByLabel("Font size", { exact: true }).fill("24")
  await expect(title).toHaveCSS("font-size", "24px")
  await page.screenshot({
    path: "test-results/studio-design-controls.png",
    fullPage: true,
  })
  await page.getByLabel("Device override").selectOption("mobile")
  await page.getByLabel("Font size", { exact: true }).fill("18")
  await expect(title).toHaveCSS("font-size", "24px")
  // Studio's device buttons must work without resizing the actual browser.
  await page.evaluate(() =>
    window.StudioDesignFixture.render("compact", false, 300, false, "mobile")
  )
  await expect(title).toHaveCSS("font-size", "18px")
  await page.evaluate(() =>
    window.StudioDesignFixture.render("compact", false, 300, false, "desktop")
  )
  await expect(title).toHaveCSS("font-size", "24px")
  await page.evaluate(() =>
    window.StudioDesignFixture.render("compact", false, 300, false)
  )
  await page.setViewportSize({ width: 600, height: 950 })
  await expect(title).toHaveCSS("font-size", "18px")
  await page.evaluate(() =>
    window.StudioDesignFixture.render("compact", false, 300, false)
  )
  await expect(title).toHaveCSS("font-size", "18px")
  await page.getByText("Cards, images and list layout", { exact: true }).click()
  await page
    .getByRole("group", { name: "Card corners (px)", exact: true })
    .getByLabel("Top left")
    .fill("0")
  await expect(page.locator("#preview article").first()).toHaveCSS(
    "border-radius",
    "0px"
  )
  await page
    .getByRole("group", { name: "Image corners (px)", exact: true })
    .getByLabel("Top left")
    .fill("16")
  await expect(page.locator("#preview [data-studio-image]").first()).toHaveCSS(
    "border-top-left-radius",
    "16px"
  )
  await expect(page.locator("#preview img").first()).toHaveCSS(
    "border-top-left-radius",
    "16px"
  )
  await page
    .getByRole("combobox", { name: "Card border", exact: true })
    .selectOption("solid")
  await page.getByLabel("Border width (px)", { exact: true }).fill("2")
  await expect(page.locator("#preview article").first()).toHaveCSS(
    "border-top-width",
    "2px"
  )
  await page
    .getByRole("combobox", { name: "Card border", exact: true })
    .selectOption("none")
  await expect(page.locator("#preview article").first()).toHaveCSS(
    "border-top-style",
    "none"
  )
  await page.getByLabel("Device override").selectOption("mobile")
  await page
    .getByRole("button", { name: "Reset this text element on this device" })
    .click()
  await expect(title).toHaveCSS("font-size", "24px")
})

test("slider title and excerpt typography are independently controllable", async ({
  page,
}) => {
  await page.evaluate(() =>
    window.StudioDesignFixture.render("headline", false, 600)
  )
  await page.getByLabel("Font size", { exact: true }).fill("28")
  await page
    .getByRole("combobox", { name: "Font style", exact: true })
    .selectOption("italic")
  const title = page.locator("#preview h2[data-studio-title]")
  await expect(title).toHaveCSS("font-size", "28px")
  await expect(title).toHaveCSS("font-style", "italic")
  await page
    .getByRole("combobox", { name: "Text element", exact: true })
    .selectOption("excerpt")
  await page.getByLabel("Font size", { exact: true }).fill("17")
  await expect(page.locator("#preview [data-studio-excerpt]")).toHaveCSS(
    "font-size",
    "17px"
  )
  await expect(title).toHaveCSS("font-size", "28px")
})

test("narrow English and Arabic lists keep text and thumbnails inside their columns", async ({
  page,
}) => {
  for (const rtl of [false, true])
    for (const mode of ["list", "wire", "compact"]) {
      await page.evaluate(
        ({ mode, rtl }) => window.StudioDesignFixture.render(mode, rtl, 280),
        { mode, rtl }
      )
      await expect(page.locator("#preview article")).toHaveCount(3)
      const overflows = await page
        .locator("#preview")
        .evaluate((el) => el.scrollWidth > el.clientWidth)
      expect(overflows).toBe(false)
      const title = page
        .locator("#preview article h3, #preview article h4")
        .first()
      expect(
        await title.evaluate((el) => el.getBoundingClientRect().width)
      ).toBeGreaterThan(130)
      if (mode === "list") {
        const image = page.locator("#preview article img").first()
        expect((await title.boundingBox())!.y).toBeGreaterThan(
          (await image.boundingBox())!.y
        )
      }
    }
  await page.screenshot({
    path: "test-results/studio-design-arabic.png",
    fullPage: true,
  })
})

test("compact post separators work independently of card outlines in both directions", async ({
  page,
}) => {
  for (const rtl of [false, true]) {
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render(
          "compact",
          rtl,
          440,
          true,
          undefined,
          3
        ),
      rtl
    )
    const dict = rtl ? ar : en
    await page
      .getByText(dict["admin.studio.design.appearance"], { exact: true })
      .click()
    // Resolve controls by their stable label relationship, with localized labels supplied by the fixture.
    const outline = page.getByLabel(dict["admin.studio.design.cardBorders"], {
      exact: true,
    })
    const dividers = page.getByLabel(dict["admin.studio.design.postDividers"], {
      exact: true,
    })
    await outline.selectOption("false")
    await dividers.selectOption("true")
    const rows = page.locator('#preview [data-studio-divider="bottom"]')
    await expect(rows).toHaveCount(3)
    await expect(rows.nth(0)).toHaveCSS("border-bottom-width", "1px")
    await expect(rows.nth(1)).toHaveCSS("border-bottom-width", "1px")
    await expect(rows.nth(2)).toHaveCSS("border-bottom-width", "0px")
    await expect(page.locator("#preview article").first()).toHaveCSS(
      "border-top-width",
      "0px"
    )
    await dividers.selectOption("false")
    await expect(rows.first()).toHaveCSS("border-bottom-width", "0px")
  }
})

test("unlinked corner reset preserves other corners and spacing can return to inheritance", async ({
  page,
}) => {
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("spacing", rtl, 440),
      rtl
    )
    await page
      .getByText(dict["admin.studio.design.appearance"], { exact: true })
      .click()
    await page
      .getByLabel(dict["admin.studio.design.linked"], { exact: true })
      .uncheck()
    const radius = page.getByRole("group", {
      name: dict["admin.studio.design.cardRadius"],
      exact: true,
    })
    const left = radius.getByLabel(dict["admin.studio.design.topLeft"], {
      exact: true,
    })
    const right = radius.getByLabel(dict["admin.studio.design.topRight"], {
      exact: true,
    })
    await left.fill("14")
    await right.fill("9")
    await left.fill("")
    await expect(right).toHaveValue("9")
    await expect(page.locator("#preview article").first()).toHaveCSS(
      "border-top-right-radius",
      "9px"
    )
    await expect(page.locator("#preview article").first()).toHaveCSS(
      "border-top-left-radius",
      "0px"
    )
    const padding = page.getByLabel(
      `${dict["admin.studio.advanced.padding"]} ${dict["admin.studio.control.top"]}`,
      { exact: true }
    )
    const margin = page.getByLabel(
      `${dict["admin.studio.advanced.margin"]} ${dict["admin.studio.control.left"]}`,
      { exact: true }
    )
    await padding.fill("24")
    await margin.fill("-8")
    await expect(page.locator("#preview")).toHaveCSS("padding-top", "24px")
    await expect(page.locator("#preview")).toHaveCSS("margin-left", "-8px")
    await padding.fill("0")
    await expect(padding).toHaveValue("0")
    await padding.fill("")
    await margin.fill("")
    await expect(padding).toHaveValue("")
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("spacing", rtl, 440, false),
      rtl
    )
    await expect(
      page.getByLabel(
        `${dict["admin.studio.advanced.padding"]} ${dict["admin.studio.control.top"]}`,
        { exact: true }
      )
    ).toHaveValue("")
  }
})

test("Studio field tokens provide consistent controls without leaking into the canvas", async ({
  page,
}) => {
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("button-chrome", rtl, 500),
      rtl
    )
    const text = page.getByLabel(dict["admin.studio.button.buttonText"], {
      exact: true,
    })
    await expect(text).toHaveCSS("min-height", "36px")
    await expect(text).toHaveCSS("border-radius", "4px")
    await expect(text).toHaveCSS("padding-left", "12px")
    await expect(text).toHaveCSS("padding-right", "12px")
    await text.focus()
    await expect(text).toHaveCSS("outline-style", "solid")
    await expect(text).toHaveCSS("outline-width", "2px")
    await text.fill("Preview label")
    const canvas = page.locator("#preview")
    expect(
      await canvas.evaluate((node) =>
        getComputedStyle(node).getPropertyValue("--studio-space-4").trim()
      )
    ).toBe("")
    await page.screenshot({
      path: `test-results/studio-fields-${rtl ? "ar" : "en"}.png`,
      fullPage: true,
    })
  }
})

test("inspector guidance stays collapsed until requested in both languages", async ({
  page,
}) => {
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("button-chrome", rtl, 500),
      rtl
    )
    const guidance = page.getByText(dict["admin.studio.button.link_help"], {
      exact: true,
    })
    await expect(guidance).toBeHidden()
    const help = page.locator("#inspector details").filter({ has: guidance })
    await help.locator("summary").click()
    await expect(guidance).toBeVisible()
    await help.locator("summary").click()
    await expect(guidance).toBeHidden()
  }
})

test("Image picker uses media metadata and persists natural height and fit in both languages", async ({
  page,
}) => {
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    const t = (key: string) =>
      dict[`admin.studio.image.${key}` as keyof typeof dict]
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("image-controls", rtl, 440),
      rtl
    )
    await expect(page.locator("#preview img")).toHaveCount(0)
    await page.getByRole("button", { name: t("select"), exact: true }).click()
    await page
      .getByRole("button", { name: "Fixture select", exact: true })
      .click()
    await expect(page.getByLabel(t("alt"), { exact: true })).toHaveValue(
      "Library alt"
    )
    const image = page.locator("#preview img")
    await expect(image).toHaveAttribute(
      "src",
      "https://fixture-images.test/picked.svg"
    )
    await expect(image).toHaveAttribute("alt", "Library alt")
    await page
      .getByLabel(dict["admin.studio.field.height"], { exact: true })
      .fill("240")
    await page.getByLabel(t("fit"), { exact: true }).selectOption("contain")
    await expect(image).toHaveCSS("height", "240px")
    await expect(image).toHaveCSS("object-fit", "contain")
    await page
      .getByLabel(dict["admin.studio.field.height"], { exact: true })
      .fill("")
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render("image-controls", rtl, 440, false),
      rtl
    )
    await expect(page.getByLabel(t("fit"), { exact: true })).toHaveValue(
      "contain"
    )
    await expect(
      page.getByLabel(dict["admin.studio.field.height"], { exact: true })
    ).toHaveValue("")
    await page.getByRole("button", { name: t("remove"), exact: true }).click()
    await expect(page.locator("#preview img")).toHaveCount(0)
  }
})

test("Video and YouTube elements use supported players and preserve their options", async ({
  page,
}) => {
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.abort()
  )
  for (const rtl of [false, true]) {
    const dict = rtl ? ar : en
    const t = (key: string) =>
      dict[`admin.studio.video.${key}` as keyof typeof dict]
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("video-controls", rtl, 500),
      rtl
    )
    await page.getByRole("button", { name: t("select"), exact: true }).click()
    await page
      .getByRole("button", { name: "Fixture select", exact: true })
      .click()
    const video = page.locator("#preview video")
    await expect(video).toHaveAttribute("src", "/uploads/fixture.mp4")
    await expect(video).toHaveAttribute("preload", "none")
    await expect(page.locator("#preview iframe")).toHaveCount(0)
    await page.getByRole("button", { name: t("poster"), exact: true }).click()
    await page
      .getByRole("button", { name: "Fixture select", exact: true })
      .click()
    await expect(video).toHaveAttribute(
      "poster",
      "https://fixture-images.test/picked.svg"
    )
    await page.getByLabel(t("ratio"), { exact: true }).selectOption("4/3")
    await expect(video.locator("..")).toHaveCSS("aspect-ratio", "4 / 3")
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render("video-controls", rtl, 500, false),
      rtl
    )
    await expect(page.getByLabel(t("ratio"), { exact: true })).toHaveValue(
      "4/3"
    )
    await page.evaluate(
      (rtl) => window.StudioDesignFixture.render("youtube-controls", rtl, 500),
      rtl
    )
    await page
      .getByLabel(dict["admin.studio.field.video_url"], { exact: true })
      .fill("https://youtu.be/4vOhXPaGsH0")
    await page.getByLabel(t("videoStart"), { exact: true }).fill("12")
    await page.getByLabel(t("videoEnd"), { exact: true }).fill("35")
    await page
      .getByRole("switch", { name: t("videoLoop"), exact: true })
      .check()
    await page
      .getByRole("switch", { name: t("videoControls"), exact: true })
      .uncheck()
    const iframe = page.locator("#preview iframe")
    await expect(iframe).toHaveAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-presentation"
    )
    const url = new URL((await iframe.getAttribute("src"))!)
    expect(url.hostname).toBe("www.youtube-nocookie.com")
    expect(url.searchParams.get("start")).toBe("12")
    expect(url.searchParams.get("end")).toBe("35")
    expect(url.searchParams.get("loop")).toBe("1")
    expect(url.searchParams.get("controls")).toBe("0")
    await page.evaluate(
      (rtl) =>
        window.StudioDesignFixture.render("youtube-controls", rtl, 500, false),
      rtl
    )
    await expect(
      page.getByRole("switch", { name: t("videoLoop"), exact: true })
    ).toBeChecked()
  }
})
