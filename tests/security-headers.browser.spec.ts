import { test, expect } from "@playwright/test"
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import path from "node:path"
import type { AddressInfo } from "node:net"
import nextConfig from "../next.config"
import { build } from "esbuild"
import { buildCsp, buildTrustedTypesReportPolicy, createCspNonce } from "../lib/security/csp"

test("application HTML policies sanitize content and reject raw strings under Trusted Types enforcement", async ({ page }) => {
  const bundle = await build({ stdin: { resolveDir: process.cwd(), contents: `
    import { trustedArticleHtml, trustedStudioHtml, trustedStudioSvg } from './lib/security/trusted-html';
    import { createElement } from 'react';
    import { createRoot } from 'react-dom/client';
    window.htmlPolicies = { article: trustedArticleHtml, studio: trustedStudioHtml, svg: trustedStudioSvg };
    const root = createRoot(document.getElementById('react-output'));
    window.renderTrustedArticle = value => root.render(createElement('section', {dangerouslySetInnerHTML: {__html: trustedArticleHtml(value)}}));
  ` }, bundle: true, write: false, platform: "browser", format: "iife" })
  await page.route("http://trusted-html.test/**", route => {
    if (new URL(route.request().url()).pathname === "/fixture.js") return route.fulfill({ contentType: "application/javascript", body: bundle.outputFiles[0].text })
    const nonce = createCspNonce()
    return route.fulfill({ contentType: "text/html", headers: { "Content-Security-Policy": `${buildCsp(nonce)}; require-trusted-types-for 'script'; trusted-types dompurify pressforge-article pressforge-studio pressforge-svg` }, body: `<!doctype html><div id="__pressforgeSanitizingPolicies"></div><div id="output"></div><div id="react-output"></div><script nonce="${nonce}" src="/fixture.js"></script>` })
  })
  await page.goto("http://trusted-html.test/")
  const result = await page.evaluate(() => {
    const policies = (window as unknown as { htmlPolicies: Record<string, (value: string) => TrustedHTML | string> }).htmlPolicies
    const host = document.getElementById("output")!
    let rawRejected = false
    try { host.innerHTML = '<img src=x onerror="alert(1)">' } catch { rawRejected = true }
    const rendered: Record<string, string> = {}
    for (const [kind, sanitize] of Object.entries(policies)) {
      const content = kind === "svg" ? '<svg viewBox="0 0 10 10"><circle r="4" onload="alert(1)"/><script>alert(1)</script></svg>' : '<p>خبر عربي / English <strong>safe</strong><img src=x onerror="alert(1)"></p><iframe src="https://evil.test/"></iframe><script>alert(1)</script>'
      const value = sanitize(content)
      if (!(window as unknown as { trustedTypes: { isHTML(value: unknown): boolean } }).trustedTypes.isHTML(value)) throw new Error('Expected TrustedHTML')
      host.innerHTML = value as unknown as string
      rendered[kind] = host.innerHTML
    }
    host.innerHTML = policies.article('<p>https://youtu.be/4vOhXPaGsH0</p>') as unknown as string
    return { rawRejected, rendered, iframe: host.querySelector('iframe')?.getAttribute('src') }
  })
  expect(result.rawRejected).toBe(true)
  expect(result.rendered.article).toContain("خبر عربي / English")
  expect(result.rendered.studio).toContain("<strong>safe</strong>")
  expect(result.rendered.svg).toContain("<circle")
  for (const html of Object.values(result.rendered)) expect(html).not.toMatch(/onerror|onload|<script|evil\.test/)
  expect(result.iframe).toContain("https://www.youtube-nocookie.com/embed/4vOhXPaGsH0")
  await page.evaluate(() => (window as unknown as { renderTrustedArticle(value: string): void }).renderTrustedArticle('<p>Rendered by React <strong>safe</strong><img src=x onerror="alert(1)"></p>'))
  await expect(page.locator("#react-output strong")).toHaveText("safe")
  await expect(page.locator("#react-output [onerror]")).toHaveCount(0)
})

test("self-hosted TinyMCE sanitizes editing content while its Trusted Types gaps remain diagnostic", async ({ page }) => {
  const events: { directive: string; sample: string }[] = []
  await page.exposeFunction("recordEditorViolation", (directive: string, sample: string) => events.push({ directive, sample }))
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation", event => {
    (window as unknown as { recordEditorViolation: (directive: string, sample: string) => void }).recordEditorViolation(event.effectiveDirective, event.sample)
  }))
  const prelude = await build({ stdin: { contents: "import DOMPurify from 'isomorphic-dompurify'; DOMPurify.sanitize('<p>Application sanitizer</p>');", resolveDir: process.cwd() }, bundle: true, write: false, platform: "browser", format: "iife" })
  const directory = path.resolve("public/tinymce")
  await page.route("http://editor.test/**", async route => {
    const url = new URL(route.request().url())
    if (url.pathname === "/api/security/csp-report") return route.fulfill({ status: 204, body: "" })
    if (url.pathname === "/prelude.js") return route.fulfill({ contentType: "application/javascript", body: prelude.outputFiles[0].text })
    if (url.pathname.startsWith("/tinymce/")) {
      const filename = path.resolve(directory, url.pathname.slice("/tinymce/".length))
      if (!filename.startsWith(directory + path.sep)) return route.abort()
      return route.fulfill({ contentType: filename.endsWith(".js") ? "application/javascript" : "text/css", body: await readFile(filename) })
    }
    const nonce = createCspNonce()
    return route.fulfill({ contentType: "text/html", headers: { "Content-Security-Policy": buildCsp(nonce), "Content-Security-Policy-Report-Only": buildTrustedTypesReportPolicy() }, body: `<!doctype html><textarea id="editor"></textarea><script nonce="${nonce}" src="/prelude.js"></script><script nonce="${nonce}" src="/tinymce/tinymce.min.js"></script><script nonce="${nonce}">tinymce.init({selector:'#editor',license_key:'gpl',promotion:false,skin:false,content_css:false,menubar:false,toolbar:'bold italic',setup:editor=>editor.on('init',()=>{editor.setContent('<p>Editor ready<strong>Safe formatting</strong><img src="/missing.png" onerror="window.editorXss=true"></p>');window.editorReady=true})})</script>` })
  })
  await page.goto("http://editor.test/")
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { editorReady: boolean }).editorReady))).toBe(true)
  await expect(page.frameLocator("iframe.tox-edit-area__iframe").locator("body")).toContainText("Editor ready")
  await expect(page.frameLocator("iframe.tox-edit-area__iframe").locator("strong")).toHaveText("Safe formatting")
  await expect(page.frameLocator("iframe.tox-edit-area__iframe").locator("[onerror]")).toHaveCount(0)
  await expect.poll(() => events.some(event => event.directive === "require-trusted-types-for")).toBe(true)
  // Record the actual policy creation report rather than guessing from minified line numbers.
  expect(events.filter(event => event.directive === "trusted-types")).toContainEqual({ directive: "trusted-types", sample: "dompurify" })
})

test("Trusted Types diagnostics identify HTML sinks without disabling enforced CSP", async ({ page }) => {
  const reports: Record<string, unknown>[] = []
  const server = createServer((request, response) => {
    if (request.url === "/api/security/csp-report") {
      let body = ""
      request.on("data", chunk => { body += chunk })
      request.on("end", () => { reports.push(JSON.parse(body)["csp-report"]); response.writeHead(204).end() })
      return
    }
    const nonce = createCspNonce()
    response.writeHead(200, { "Content-Type": "text/html", "Content-Security-Policy": buildCsp(nonce), "Content-Security-Policy-Report-Only": buildTrustedTypesReportPolicy() })
    response.end(`<!doctype html><div id="article"></div><script nonce="${nonce}">document.getElementById('article').innerHTML='<p>Article remains usable</p>';</script><script>window.unapprovedScriptRan=true</script>`)
  })
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve))
  try {
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`)
    await expect(page.getByText("Article remains usable")).toBeVisible()
    expect(await page.evaluate(() => Boolean((window as unknown as { unapprovedScriptRan: boolean }).unapprovedScriptRan))).toBe(false)
    await expect.poll(() => reports.some(report => report["effective-directive"] === "require-trusted-types-for" && report.disposition === "report")).toBe(true)
    await expect.poll(() => reports.some(report => report["effective-directive"] === "script-src-elem" && report.disposition === "enforce")).toBe(true)
  } finally {
    await page.goto("about:blank")
    server.closeAllConnections()
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  }
})

for (const enforce of [false, true]) test(`nonce CSP ${enforce ? "blocks" : "reports"} unapproved scripts while trusted scripts and previews work`, async ({ page }) => {
  const rules = await nextConfig.headers!()
  const headers = Object.fromEntries(rules.find((rule) => rule.source === "/:path*")!.headers.map(({ key, value }) => [key, value]))
  const reports: string[] = []
  const server = createServer((request, response) => {
    if (request.url === "/api/security/csp-report") {
      let body = ""
      request.on("data", (chunk) => { body += chunk })
      request.on("end", () => { reports.push(body); response.writeHead(204).end() })
      return
    }
    if (request.url === "/fixture.js") {
      response.writeHead(200, { "Content-Type": "text/javascript" }).end("window.externalScriptRan=true")
      return
    }
    const nonce = createCspNonce()
    response.writeHead(200, { ...headers, [enforce ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only"]: buildCsp(nonce), "Content-Type": "text/html" })
    response.end(request.url === "/preview"
      ? "<!doctype html><p>Preview ready</p>"
      : `<!doctype html><script nonce="${nonce}" src="/fixture.js"></script><script nonce="${nonce}">window.inlineScriptRan=true</script><script>window.unapprovedScriptRan=true</script><button onclick="window.eventHandlerRan=true">Untrusted handler</button><iframe title="Preview" src="/preview"></iframe>`)
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  try {
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`)
    expect(await page.evaluate(() => (window as unknown as { inlineScriptRan: boolean }).inlineScriptRan)).toBe(true)
    expect(await page.evaluate(() => (window as unknown as { externalScriptRan: boolean }).externalScriptRan)).toBe(true)
    expect(await page.evaluate(() => Boolean((window as unknown as { unapprovedScriptRan: boolean }).unapprovedScriptRan))).toBe(!enforce)
    await page.getByRole("button", { name: "Untrusted handler" }).click()
    expect(await page.evaluate(() => Boolean((window as unknown as { eventHandlerRan: boolean }).eventHandlerRan))).toBe(!enforce)
    await expect(page.frameLocator('iframe[title="Preview"]').getByText("Preview ready")).toBeVisible()
    await expect.poll(() => reports.some((body) => {
      const report = JSON.parse(body)["csp-report"]
      return report["effective-directive"] === "script-src-elem" && report["blocked-uri"] === "inline" && report.disposition === (enforce ? "enforce" : "report")
    })).toBe(true)
  } finally {
    await page.goto("about:blank")
    server.closeAllConnections()
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})

test("client validation works under an enforced no-eval CSP without violations", async ({ page }) => {
  const result = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      import './instrumentation-client';
      import { z } from 'zod';
      import { postEditorSnapshotSchema } from './db/schema/cms-post-autosave';
      import { editorSnapshot } from './tests/fixtures/post-autosave';
      window.validationFixture = {
        jitless: z.config().jitless,
        valid: postEditorSnapshotSchema.safeParse(editorSnapshot()).success,
        invalid: postEditorSnapshotSchema.safeParse({...editorSnapshot(), authorId:'another-account'}).success,
      };
    ` }, bundle: true, write: false, platform: "browser", format: "iife",
  })
  await page.addInitScript(() => {
    const events: string[] = []
    Object.assign(window, { validationViolations: events })
    document.addEventListener("securitypolicyviolation", (event) => events.push(event.effectiveDirective))
  })
  await page.route("http://validation.test/", (route) => route.fulfill({
    contentType: "text/html", headers: { "Content-Security-Policy": "default-src 'none'; script-src 'self'" },
    body: '<!doctype html><script src="/validation.js"></script>',
  }))
  await page.route("http://validation.test/validation.js", (route) => route.fulfill({ contentType: "text/javascript", body: result.outputFiles[0].text }))
  await page.goto("http://validation.test/")
  expect(await page.evaluate(() => (window as unknown as { validationFixture: unknown }).validationFixture)).toEqual({ jitless: true, valid: true, invalid: false })
  expect(await page.evaluate(() => (window as unknown as { validationViolations: string[] }).validationViolations)).toEqual([])
})
