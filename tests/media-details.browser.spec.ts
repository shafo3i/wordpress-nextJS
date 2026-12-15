import { test, expect } from "@playwright/test"
import { build } from "esbuild"
import en from "../templates/language/en.json" with { type: "json" }
import ar from "../templates/language/ar.json" with { type: "json" }
let bundle: string
test("picker upload retains the post draft and selects the uploaded image", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", error => errors.push(error.message))
  const result = await build({
    stdin: { resolveDir: process.cwd(), loader: "tsx", contents: `
      import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
      import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
      import {MediaSelectModal} from './components/admin/media-select-modal';
      import dict from './templates/language/en.json';
      function App(){const [open,setOpen]=useState(true),[image,setImage]=useState('');return <form onSubmit={e=>{e.preventDefault();window.submitted=true}}><input aria-label="Draft title" defaultValue="Unsaved story"/><output>{image}</output><MediaSelectModal isOpen={open} onClose={()=>setOpen(false)} onSelect={item=>setImage(String(item.id))} dict={dict}/></form>}
      createRoot(document.getElementById('root')).render(<QueryClientProvider client={new QueryClient()}><App/></QueryClientProvider>);
    ` }, bundle: true, write: false, platform: "browser", format: "iife",
    plugins: [{ name: "picker-actions", setup(builder) {
      builder.onResolve({ filter: /^@\/app\/\(admin\)\/admincp\/media\/actions$/ }, () => ({ path: "actions", namespace: "picker" }))
      builder.onLoad({ filter: /.*/, namespace: "picker" }, () => ({ loader: "js", contents: `
        const item={id:12,title:'Uploaded photo',filename:'photo.png',url:'/uploads/photo.png',mimeType:'image/png',uploadedAt:'2026-12-07'};
        let uploaded=false;
        export async function uploadMediaAction(){throw Error('Route-refreshing action must not be used')}
        export async function uploadMediaForPickerAction(){uploaded=true;return {success:true,items:[item]}}
        export async function fetchMediaItemsAction(){return {success:true,data:{items:uploaded?[item]:[],total:uploaded?1:0,totalPages:1}}}
        export async function fetchMediaAttributionLanguagesAction(){return {defaultLocale:'en',languages:[{code:'en',name:'English',direction:'ltr'},{code:'ar',name:'Arabic',direction:'rtl'}]}};export async function fetchMediaItemAction(){return {success:true,item}}
        export async function updateMediaAction(){return {success:true,item}}
      ` }))
    } }],
  })
  await page.setContent('<html lang="en"><body><div id="root"></div></body></html>')
  await page.addScriptTag({ content: result.outputFiles[0].text })
  await page.getByRole("button", { name: en["admin.menu.add_new_media"], exact: true }).click()
  await page.locator('input[type="file"]').setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from([137, 80, 78, 71]) })
  await expect.poll(async () => ({ errors, dialog: await page.getByRole("dialog").count() })).toEqual({ errors: [], dialog: 1 })
  await expect(page.getByRole("button", { name: en["admin.media.select"], exact: true })).toBeEnabled()
  await page.getByRole("button", { name: en["admin.media.select"], exact: true }).click()
  await expect(page.locator("output")).toHaveText("12")
  await expect(page.getByLabel("Draft title")).toHaveValue("Unsaved story")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { submitted?: boolean }).submitted)).toBeUndefined()
})
test.beforeAll(async () => {
  const result = await build({
    entryPoints: ["tests/fixtures/media-details.fixture.tsx"],
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    globalName: "MediaFixture",
    plugins: [
      {
        name: "mock-actions",
        setup(builder) {
          builder.onResolve(
            {
              filter:
                /^@\/(app\/\(admin\)\/admincp\/media\/actions|components\/admin\/media-select-modal)$/,
            },
            (args) => ({ path: args.path, namespace: "mock" })
          )
          builder.onLoad({ filter: /.*/, namespace: "mock" }, (args) => ({
            contents: args.path.includes("media-select")
              ? "export const MediaSelectModal=()=>null"
              : "export async function fetchMediaAttributionLanguagesAction(){return {defaultLocale:'en',languages:[{code:'en',name:'English',direction:'ltr'},{code:'ar',name:'Arabic',direction:'rtl'}]}};export async function fetchMediaItemAction(){return {success:true,item:window.mediaItem}};export async function updateMediaAction(id,data){window.savedDetails=data;return {success:true,item:{...window.mediaItem,...data}}}",
            loader: "js",
          }))
        },
      },
    ],
  })
  bundle = result.outputFiles[0].text
})
for (const locale of ["en", "ar"] as const)
  test(`attachment preview and editable fields (${locale})`, async ({
    page,
  }) => {
    const dict: Record<string, string> = locale === "ar" ? ar : en
    const item = {
      id: 28004,
      title: "Original title",
      url: "/uploads/photo.jpg",
      thumbnailUrl: "/uploads/missing-thumbnail.jpg",
      filename: "photo.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 0,
      width: 1536,
      height: 1024,
      altText: "Original alt",
      caption: "Original caption",
      description: "Original description",
      uploadedAt: "2026-11-09T12:00:00Z",
      authorName: "Editor",
    }
    await page.route("http://media.test/**", (route) =>
      route.request().url().endsWith("photo.jpg")
        ? route.fulfill({
            contentType: "image/svg+xml",
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="blue"/></svg>',
          })
        : route.request().url().includes("thumbnail")
          ? route.fulfill({ status: 404 })
          : route.fulfill({
              contentType: "text/html",
              body: '<div id="fixture"></div>',
            })
    )
    await page.goto("http://media.test/")
    await page.evaluate((item) => {
      Object.assign(window, { mediaItem: item })
    }, item)
    await page.addScriptTag({ content: bundle })
    await page.evaluate((locale) => {
      ;(
        window as unknown as {
          MediaFixture: { render: (locale: string, item: unknown) => void }
          mediaItem: unknown
        }
      ).MediaFixture.render(
        locale,
        (window as unknown as { mediaItem: unknown }).mediaItem
      )
    }, locale)
    await expect(
      page
        .getByRole("button", {
          name: dict["admin.editor.change_image"],
          exact: true,
        })
        .first()
        .locator("img")
    ).toHaveAttribute("src", "/uploads/photo.jpg")
    await expect(
      page.getByText(dict["admin.media.unknown"], { exact: true })
    ).toBeVisible()
    for (const [key, value] of [
      ["title_label", "New title"],
      ["alt_text", "New alt"],
      ["credit", "Photo Agency / Photographer"],
      ["caption", "New caption"],
      ["description", "New description"],
    ])
      await page
        .getByLabel(dict[`admin.media.${key}`], { exact: true })
        .fill(value)
    const language = page.getByLabel(dict["admin.media.attribution_language"], { exact: true })
    await language.selectOption("ar")
    await expect(page.getByLabel(dict["admin.media.credit"], { exact: true })).toHaveValue("")
    await expect(page.getByLabel(dict["admin.media.caption"], { exact: true })).toHaveValue("")
    await page.getByLabel(dict["admin.media.credit"], { exact: true }).fill("المصدر العربي")
    await page.getByLabel(dict["admin.media.caption"], { exact: true }).fill("التسمية العربية")
    await language.selectOption("en")
    await expect(page.getByLabel(dict["admin.media.credit"], { exact: true })).toHaveValue("Photo Agency / Photographer")
    await page
      .getByRole("button", {
        name: dict["admin.media.details_save"],
        exact: true,
      })
      .click()
    await expect(page.getByRole("status")).toHaveText(
      dict["admin.media.details_saved"]
    )
    expect(
      await page.evaluate(
        () => (window as unknown as { savedDetails: unknown }).savedDetails
      )
    ).toEqual({
      title: "New title",
      altText: "New alt",
      credit: "",
      caption: "Original caption",
      attributions: {
        en: { credit: "Photo Agency / Photographer", caption: "New caption" },
        ar: { credit: "المصدر العربي", caption: "التسمية العربية" },
      },
      description: "New description",
    })
  })
