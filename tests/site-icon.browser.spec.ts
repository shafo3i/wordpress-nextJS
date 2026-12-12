import { test, expect } from "@playwright/test"
import { build } from "esbuild"
import sharp from "sharp"
import en from "../templates/language/en.json" with { type: "json" }
import ar from "../templates/language/ar.json" with { type: "json" }

test.use({ channel: process.env.PLAYWRIGHT_CHANNEL })
let bundle: string
let image: Buffer
test.beforeAll(async () => {
  image = await sharp({ create: { width: 32, height: 32, channels: 4, background: "transparent" } }).png().toBuffer()
  const result = await build({
    stdin: { resolveDir: process.cwd(), loader: "tsx", contents: `
      import React from 'react';import {createRoot} from 'react-dom/client';
      import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
      import {SettingsLogo,useSettingsLogo} from './app/(admin)/admincp/settings/_components/settings-logo';
      function Icon({dict}){const controller=useSettingsLogo('',undefined,'icon');return <SettingsLogo controller={controller} dict={dict}/>}
      window.iconCalls=[];const root=createRoot(document.getElementById('root'));
      window.renderIcon=dict=>root.render(<QueryClientProvider client={new QueryClient()}><Icon dict={dict}/></QueryClientProvider>);
    ` },
    bundle: true, write: false, platform: "browser", format: "iife",
    plugins: [{ name: "icon-browser-boundaries", setup(builder) {
      builder.onResolve({ filter: /^(next\/navigation|@\/components\/admin\/media-select-modal|\.\.\/action)$/ }, ({ path }) => ({ path, namespace: "icon-fixture" }))
      builder.onLoad({ filter: /.*/, namespace: "icon-fixture" }, ({ path }) => ({ resolveDir: process.cwd(), loader: "jsx", contents:
        path === "next/navigation" ? "export const useRouter=()=>({refresh(){}})"
        : path.includes("media-select") ? "import React from 'react';export const MediaSelectModal=({isOpen,onSelect,selectButtonText})=>isOpen?<button onClick={()=>onSelect({id:'42'})}>{selectButtonText}</button>:null"
        : "export async function selectSettingsLogoAction(id,target){window.iconCalls.push({id,target});return {success:true,logo:{url:'/uploads/library.png'}}};export async function removeSettingsLogoAction(target){window.iconCalls.push({target,removed:true});return {success:true}}"
      }))
    } }],
  })
  bundle = result.outputFiles[0].text
})

for (const [locale, dict] of [["en", en], ["ar", ar]] as const) {
  test(`site icon upload, preview, removal and library selection (${locale})`, async ({ page }) => {
    let target: FormDataEntryValue | null = null
    await page.route("http://icon.test/**", async route => {
      const request = route.request()
      if (request.url().includes("/api/admin/settings/logo")) {
        const body = await new Request(request.url(), { method: "POST", headers: request.headers(), body: new Uint8Array(request.postDataBuffer()!) }).formData()
        target = body.get("target")
        return route.fulfill({ json: { logo: { id: "900", url: "/uploads/icon.png" } } })
      }
      if (request.url().includes("/uploads/")) return route.fulfill({ contentType: "image/png", body: image })
      return route.fulfill({ contentType: "text/html", body: `<html lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}"><body><div id="root"></div></body></html>` })
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("http://icon.test/")
    await page.addScriptTag({ content: bundle })
    await page.evaluate(dict => (window as unknown as { renderIcon: (dict: Record<string, string>) => void }).renderIcon(dict), dict)
    await page.locator('input[type="file"]').setInputFiles({ name: "brand.png", mimeType: "image/png", buffer: image })
    await expect(page.locator("img")).toHaveAttribute("src", /^blob:/)
    await expect.poll(() => page.locator("img").evaluate(element => (element as HTMLImageElement).naturalWidth)).toBe(32)
    await page.getByRole("button", { name: dict["admin.settings.site_icon.upload"], exact: true }).click()
    await expect(page.getByRole("status")).toHaveText(dict["admin.settings.site_icon.saved"])
    expect(target).toBe("icon")
    await expect(page.locator("img")).toHaveAttribute("src", "/uploads/icon.png")
    await page.getByRole("button", { name: dict["admin.settings.site_icon.remove"], exact: true }).click()
    await expect(page.locator("img")).toHaveCount(0)
    expect(await page.evaluate("window.iconCalls")).toContainEqual({ target: "icon", removed: true })
    await page.getByRole("button", { name: dict["admin.settings.logo.select_library"], exact: true }).click()
    await page.getByRole("button", { name: dict["admin.settings.site_icon.apply_selected"], exact: true }).click()
    await expect(page.locator("img")).toHaveAttribute("src", "/uploads/library.png")
    expect(await page.evaluate("window.iconCalls")).toContainEqual({ id: "42", target: "icon" })
  })
}
