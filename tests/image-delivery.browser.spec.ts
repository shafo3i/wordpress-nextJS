import { test, expect } from "@playwright/test"
import { build } from "esbuild"

test("browser selects small thumbnail and logo resources while prioritizing the lead image", async ({
  page,
}) => {
  page.on("pageerror", (error) => console.error(error.message))
  page.on("requestfailed", (request) =>
    console.error(request.url(), request.failure()?.errorText)
  )
  const result = await build({
    entryPoints: ["tests/fixtures/image-delivery.fixture.tsx"],
    bundle: true,
    write: false,
    outdir: "fixture",
    platform: "browser",
    format: "iife",
    globalName: "ImageFixture",
    plugins: [
      {
        name: "next-image-export",
        setup(builder) {
          builder.onResolve({ filter: /^next\/image$/ }, () => ({
            path: "next-image",
            namespace: "fixture",
          }))
          builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
            contents:
              'export {Image as default} from "next/dist/client/image-component"',
            loader: "js",
            resolveDir: process.cwd(),
          }))
        },
      },
    ],
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.__NEXT_IMAGE_OPTS": "undefined",
    },
  })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.route("http://images.test/**", (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === "/_next/image") {
      const width = Number(url.searchParams.get("w"))
      return route.fulfill({
        contentType: "image/svg+xml",
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.round(width * 0.5625)}"><rect width="100%" height="100%" fill="navy"/></svg>`,
      })
    }
    return route.fulfill({
      contentType: "text/html",
      body: '<div id="fixture"></div>',
    })
  })
  await page.goto("http://images.test/")
  for (const file of result.outputFiles) {
    if (file.path.endsWith(".css"))
      await page.addStyleTag({ content: file.text })
  }
  await page.addStyleTag({ content: ".thumb{width:64px;height:36px}" })
  await page.addScriptTag({
    content: result.outputFiles.find((file) => file.path.endsWith(".js"))!.text,
  })
  await page.evaluate(() =>
    (
      window as unknown as {
        ImageFixture: typeof import("./fixtures/image-delivery.fixture")
      }
    ).ImageFixture.render()
  )
  for (const [alt, maximum] of [
    ["Small thumbnail", 96],
    ["Logo", 128],
    ["Lead image", 750],
  ] as const) {
    const image = page.getByAltText(alt)
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => ({
          loaded: element.complete && element.naturalWidth > 0,
          src: element.currentSrc,
          width: element.width,
          height: element.height,
        }))
      )
      .toMatchObject({ loaded: true })
    const selected = await image.evaluate(
      (element: HTMLImageElement) => element.currentSrc
    )
    expect(Number(new URL(selected).searchParams.get("w"))).toBeLessThanOrEqual(
      maximum
    )
  }
  await expect(page.getByAltText("Lead image")).toHaveAttribute(
    "fetchpriority",
    "high"
  )
})
