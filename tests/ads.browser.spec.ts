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
    import React from 'react';import {createRoot} from 'react-dom/client';import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
    import {AdsForm} from './app/(admin)/admincp/ads/_components/ads-form';
    import {AdsPlacements} from './app/(admin)/admincp/ads/_components/ads-placements';
    import {AdManagerAdminForm,AdManagerRender} from './widgets/ad-manager';
    import {AdminNav} from './components/admin/admin-nav';
    import {AdsRemovalActions} from './app/(admin)/admincp/ads/_components/ads-removal-actions';
    const root=createRoot(document.getElementById('root'));const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
    window.renderAds=(mode,dict,item)=>root.render(<QueryClientProvider client={client}>{mode==='remove'?<AdsRemovalActions ad={item} dict={dict}/>:mode==='nav'?<AdminNav userRole={item||'admin'} dict={dict}/>:mode==='form'?<AdsForm key={String(item?.version)+Boolean(item?.saved)} initialSaved={Boolean(item?.saved)} item={item} dict={dict} languages={[{code:'en',name:'English'},{code:'ar',name:'Arabic'}]}/>:mode==='placements'?<AdsPlacements config={{enabled:true}} dict={dict}/>:mode==='selector'?<AdManagerAdminForm item={item} dict={dict} onChange={value=>window.selectedAd=value}/>:<AdManagerRender item={item} theme={{locale:document.documentElement.lang,dict}}/>}</QueryClientProvider>);
  `,
    },
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    plugins: [
      {
        name: "ad-fixture",
        setup(builder) {
          builder.onResolve(
            {
              filter:
                /^(next\/(navigation|link)|@\/components\/(admin\/media-select-modal|site\/content-image)|@\/app\/\(admin\)\/admincp\/ads\/action)$|^\.\.\/action$/,
            },
            ({ path }) => ({ path, namespace: "fixture" })
          )
          builder.onLoad(
            { filter: /.*/, namespace: "fixture" },
            ({ path }) => ({
              resolveDir: process.cwd(),
              loader: "jsx",
              contents:
                path === "next/navigation"
                  ? "export const usePathname=()=>'/admincp/ads';export const useRouter=()=>({replace(url){window.adNavigation=url},refresh(){}})"
                  : path === "next/link"
                    ? "import React from 'react';export default props=><a {...props}/>"
                    : path.includes("media-select")
                      ? "import React from 'react';export const MediaSelectModal=({isOpen,onSelect,onClose})=>isOpen?<button type='button' onClick={()=>{onSelect({id:12,url:'/uploads/banner.png',altText:'Banner offer'});onClose()}}>Fixture image</button>:null"
                      : path.includes("content-image")
                        ? "import React from 'react';export const ContentImage=props=><img {...props}/>"
                        : "export async function saveAdAction(input){window.savedAd=input;return window.adFailure?{error:'admin.ads.conflict'}:{item:{...input.ad,id:input.id||'1',version:1}}};export async function saveAdPlacementsAction(input){window.savedPlacements=input;return {success:true}};export async function changeAdLifecycleAction(input){window.removedAd=input;return window.adFailure?{error:'admin.ads.conflict'}:{operation:input.operation}}",
            })
          )
        },
      },
    ],
  })
  bundle = result.outputFiles[0].text
  const require = createRequire(import.meta.url)
  const tailwindRequire = createRequire(require.resolve("@tailwindcss/postcss"))
  css = (
    await tailwindRequire("postcss")([
      require("@tailwindcss/postcss")(),
    ]).process(
      '@import "tailwindcss" source(none); @source "./app/(admin)/admincp/ads"; @source "./components/admin/ad-selector.tsx"; @source "./components/site/ad-banner.tsx";',
      { from: path.resolve("ads-test.css") }
    )
  ).css
})

const item = {
  id: "1",
  version: 2,
  updatedAt: "2026-12-07T12:00:00Z",
  name: "Sponsor A",
  sponsorName: "Partner",
  imageId: "12",
  imageUrl: "/uploads/banner.png",
  altText: "Banner offer",
  targetUrl: "https://example.com",
  languageCode: "all",
  disclosure: "sponsored",
  status: "active",
  startsAt: "",
  endsAt: "",
}
async function mount(page: import("@playwright/test").Page, locale: string) {
  await page.route("http://ads.test/**", (route) =>
    route.request().url().endsWith(".png")
      ? route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="180"><rect width="900" height="180" fill="#dce9ee"/><rect x="50" y="50" width="800" height="80" fill="#35566b"/></svg>',
        })
      : route.request().url().includes("/api/admin/ads")
        ? route.fulfill({
            json: {
              items: [item, { ...item, id: "2", name: "Sponsor B" }],
              total: 2,
            },
          })
        : route.request().url().includes("/api/ads/")
          ? route.fulfill({ json: { ad: item } })
          : route.fulfill({
              contentType: "text/html",
              body: `<html lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}"><body><div id="root"></div></body></html>`,
            })
  )
  await page.goto("http://ads.test/")
  await page.addStyleTag({ content: css })
  await page.addScriptTag({ content: bundle })
}
for (const locale of ["en", "ar"] as const) {
  test(`ad form saves library metadata and preserves errors (${locale})`, async ({
    page,
  }, testInfo) => {
    const dict = locale === "ar" ? ar : en
    await mount(page, locale)
    await page.evaluate(
      ({ dict, item }) =>
        (
          window as unknown as {
            renderAds: (mode: string, dict: unknown, item?: unknown) => void
          }
        ).renderAds("form", dict, item),
      { dict, item }
    )
    await page
      .getByLabel(dict["admin.ads.name"], { exact: true })
      .fill("Updated sponsor banner")
    const preview = page.locator("[data-ad-id]")
    await expect(preview).toContainText(item.sponsorName)
    await page.getByLabel(dict["admin.ads.showSponsorName"]).uncheck()
    await expect(preview).not.toContainText(item.sponsorName)
    await expect(preview).toContainText(dict["admin.ads.sponsored"])
    const image = preview.locator("img")
    await image.evaluate((node) => (node as HTMLImageElement).decode())
    const bounds = await image.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.width / bounds!.height).toBeCloseTo(5, 1)
    expect(await image.getAttribute("width")).toBeNull()
    await page
      .getByLabel(dict["admin.ads.status"], { exact: true })
      .selectOption("paused")
    await page
      .getByLabel(dict["admin.ads.startsAt"], { exact: true })
      .fill("2026-12-10T09:00")
    await page
      .getByRole("button", { name: dict["admin.ads.save"], exact: true })
      .click()
    const saved = await page.evaluate(
      () =>
        (
          window as unknown as {
            savedAd: {
              id: string
              version: number
              ad: Record<string, unknown>
            }
          }
        ).savedAd
    )
    expect(saved).toMatchObject({
      id: "1",
      version: 2,
      ad: {
        name: "Updated sponsor banner",
        showSponsorName: false,
        status: "paused",
        startsAt: "2026-12-10T09:00:00.000Z",
      },
    })
    expect(saved.ad).not.toHaveProperty("updatedAt")
    expect(saved.ad).not.toHaveProperty("id")
    await expect(page.getByRole("status")).toHaveText(
      dict["admin.ads.ad_saved"]
    )
    // A server revalidation/remount must preserve the confirmed save notice.
    await page.evaluate(
      ({ dict, item }) =>
        (
          window as unknown as {
            renderAds: (mode: string, dict: unknown, item: unknown) => void
          }
        ).renderAds("form", dict, item),
      { dict, item: { ...item, ...saved.ad, version: 3, saved: true } }
    )
    await expect(page.getByRole("status")).toHaveText(
      dict["admin.ads.ad_saved"]
    )
    await page
      .getByLabel(dict["admin.ads.sponsorName"], { exact: true })
      .fill("Updated sponsor")
    await expect(page.getByRole("status")).toHaveCount(0)
    await page.evaluate(() => {
      ;(window as unknown as { adFailure: boolean }).adFailure = true
    })
    await page
      .getByRole("button", { name: dict["admin.ads.save"], exact: true })
      .click()
    await expect(page.getByRole("alert")).toHaveText(dict["admin.ads.conflict"])
    await expect(page.getByRole("status")).toHaveCount(0)
    await expect(
      page.getByLabel(dict["admin.ads.name"], { exact: true })
    ).toHaveValue("Updated sponsor banner")
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 1000 })
      expect(
        await page
          .locator("body")
          .evaluate((body) => body.scrollWidth <= innerWidth)
      ).toBe(true)
      await page.screenshot({
        path: testInfo.outputPath(`ad-form-${width}.png`),
        fullPage: true,
      })
    }
  })
  test(`placements select different library ads and public banners use sponsored links (${locale})`, async ({
    page,
  }) => {
    const dict = locale === "ar" ? ar : en
    await mount(page, locale)
    await page.evaluate(
      (dict) =>
        (
          window as unknown as {
            renderAds: (mode: string, dict: unknown, item?: unknown) => void
          }
        ).renderAds("placements", dict),
      dict
    )
    await expect(page.getByRole("checkbox")).toHaveCount(1)
    await expect(page.locator("body")).not.toContainText(/legacy|import/i)
    const selects = page.getByLabel(dict["admin.ads.select"], { exact: true })
    await selects.nth(0).selectOption("1")
    await selects.nth(1).selectOption("2")
    await page
      .getByRole("button", { name: dict["admin.ads.save_placements"] })
      .click()
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { savedPlacements: unknown }).savedPlacements
      )
    ).toMatchObject({ beforeAdId: "1", afterAdId: "2" })
    await page.evaluate(
      ({ dict }) =>
        (
          window as unknown as {
            renderAds: (mode: string, dict: unknown, item?: unknown) => void
          }
        ).renderAds("public", dict, {
          id: "widget-1",
          type: "plugin_ad",
          title: "",
          config: { adId: "1", adSource: "library" },
        }),
      { dict }
    )
    await expect(page.locator('[data-ad-id="1"]')).toBeVisible()
    await expect(
      page.locator('a[href="https://example.com/"]')
    ).toHaveAttribute("rel", "sponsored nofollow noopener noreferrer")
    await page.unroute("http://ads.test/**")
    await page.route("http://ads.test/**", (route) =>
      route.fulfill({ json: { ad: null } })
    )
    await page.evaluate(
      ({ dict }) =>
        (
          window as unknown as {
            renderAds: (mode: string, dict: unknown, item?: unknown) => void
          }
        ).renderAds("public", dict, {
          id: "widget-1",
          type: "plugin_ad",
          title: "",
          config: { adId: "2", adSource: "library" },
        }),
      { dict }
    )
    await expect(page.locator("[data-ad-id]")).toHaveCount(0)
  })
  test(`ads support trash, restore and confirmed deletion (${locale})`, async ({
    page,
  }) => {
    const dict = locale === "ar" ? ar : en
    await mount(page, locale)
    const render = async (ad: unknown) =>
      page.evaluate(
        ({ dict, ad }) => {
          ;(
            window as unknown as {
              renderAds: (mode: string, dict: unknown, item: unknown) => void
            }
          ).renderAds("remove", dict, ad)
        },
        { dict, ad }
      )
    await render(item)
    await page
      .getByRole("button", { name: dict["admin.ads.move_trash"], exact: true })
      .click()
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { adNavigation: string }).adNavigation
        )
      )
      .toBe("/admincp/ads?notice=trash")
    await render({ ...item, status: "trash", version: 3 })
    await page
      .getByRole("button", { name: dict["admin.ads.restore"], exact: true })
      .click()
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { removedAd: unknown }).removedAd
        )
      )
      .toEqual({ id: "1", version: 3, operation: "restore" })
    await page.evaluate(() => {
      ;(window as unknown as { removedAd: unknown }).removedAd = null
    })
    page.once("dialog", (dialog) => dialog.dismiss())
    await page
      .getByRole("button", { name: dict["admin.ads.delete"], exact: true })
      .click()
    expect(
      await page.evaluate(
        () => (window as unknown as { removedAd: unknown }).removedAd
      )
    ).toBeNull()
    page.once("dialog", (dialog) => dialog.accept())
    await page
      .getByRole("button", { name: dict["admin.ads.delete"], exact: true })
      .click()
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { adNavigation: string }).adNavigation
        )
      )
      .toBe("/admincp/ads?notice=delete&status=trash")
    await page.evaluate(() => {
      ;(window as unknown as { adFailure: boolean }).adFailure = true
    })
    await page
      .getByRole("button", { name: dict["admin.ads.restore"], exact: true })
      .click()
    await expect(page.getByRole("alert")).toHaveText(dict["admin.ads.conflict"])
  })
  test(`Ads has direct sidebar navigation for administrators (${locale})`, async ({
    page,
  }) => {
    const dict = locale === "ar" ? ar : en
    await mount(page, locale)
    await page.evaluate(
      (dict) =>
        (
          window as unknown as {
            renderAds: (mode: string, dict: unknown, item?: unknown) => void
          }
        ).renderAds("nav", dict),
      dict
    )
    await expect(
      page.getByRole("link", { name: dict["admin.ads.menu"], exact: true })
    ).toHaveAttribute("href", "/admincp/ads")
    await expect(
      page.getByRole("link", {
        name: dict["admin.ads.placements"],
        exact: true,
      })
    ).toHaveAttribute("href", "/admincp/ads/placements")
    await page.evaluate(
      (dict) =>
        (
          window as unknown as {
            renderAds: (mode: string, dict: unknown, item?: unknown) => void
          }
        ).renderAds("nav", dict, "editor"),
      dict
    )
    await expect(
      page.getByRole("link", { name: dict["admin.ads.menu"], exact: true })
    ).toHaveCount(0)
  })
}
