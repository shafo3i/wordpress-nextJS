import { test, expect } from "@playwright/test"
import { build } from "esbuild"
import { createRequire } from "node:module"
import path from "node:path"
import en from "../templates/language/en.json" with { type: "json" }
import ar from "../templates/language/ar.json" with { type: "json" }

let bundle: string
let css: string
test.beforeAll(async () => {
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "tsx",
      contents: `
    import React from 'react';import {createRoot} from 'react-dom/client';
    import {fundingPageContent} from './lib/funding-page-migration';
    const root=createRoot(document.getElementById('root'));
    window.renderFunding=props=>{const page=fundingPageContent(props.kind,props.dict,props.email,'');root.render(<main><h1>{page.title}</h1><article dangerouslySetInnerHTML={{__html:page.content}}/></main>)};
  `,
    },
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    plugins: [
      {
        name: "link",
        setup(builder) {
          builder.onResolve({ filter: /^next\/link$/ }, () => ({
            path: "link",
            namespace: "fixture",
          }))
          builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
            resolveDir: process.cwd(),
            loader: "jsx",
            contents:
              "import React from 'react';export default props=><a {...props}/>",
          }))
        },
      },
    ],
  })
  bundle = result.outputFiles[0].text
  const require = createRequire(import.meta.url)
  const tailwindRequire = createRequire(require.resolve("@tailwindcss/postcss"))
  const postcss = tailwindRequire("postcss")
  const tailwind = require("@tailwindcss/postcss")
  css = (
    await postcss([tailwind()]).process('@import "tailwindcss" source(none);', {
      from: path.resolve("funding-test.css"),
    })
  ).css
})

for (const locale of ["en", "ar"] as const)
  for (const kind of ["support", "sponsor"] as const) {
    test(`email-only ${kind} page works on mobile and desktop (${locale})`, async ({
      page,
    }, testInfo) => {
      const dict = locale === "ar" ? ar : en
      await page.setContent(
        `<html lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}"><body><div id="root"></div></body></html>`
      )
      await page.addStyleTag({ content: css })
      await page.addScriptTag({ content: bundle })
      const render = (email: string) =>
        page.evaluate(
          (props) =>
            (
              window as unknown as { renderFunding: (props: unknown) => void }
            ).renderFunding(props),
          { kind, dict, email, supportUrl: "/support", sponsorUrl: "/sponsor" }
        )
      await render("shafei@hookbase.dev")
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        dict[`site.funding.${kind}.title`]
      )
      await expect(
        page.getByRole("link", { name: "shafei@hookbase.dev" })
      ).toHaveAttribute("href", "mailto:shafei@hookbase.dev")
      await expect(page.locator("form, input, iframe")).toHaveCount(0)
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 1000 })
        expect(
          await page
            .locator("body")
            .evaluate((body) => body.scrollWidth <= window.innerWidth)
        ).toBe(true)
        await page.screenshot({
          path: testInfo.outputPath(`funding-${width}.png`),
          fullPage: true,
        })
      }
      await render("sponsor@jubrakanews.com")
      await expect(
        page.getByRole("link", { name: "sponsor@jubrakanews.com" })
      ).toHaveAttribute("href", "mailto:sponsor@jubrakanews.com")
      await render("")
      await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0)
      await expect(
        page.getByText(dict["site.funding.unavailable"])
      ).toBeVisible()
    })
  }
