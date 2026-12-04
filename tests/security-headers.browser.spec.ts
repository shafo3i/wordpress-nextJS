import { test, expect } from "@playwright/test"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import nextConfig from "../next.config"
import { build } from "esbuild"
import { buildCsp, buildTrustedTypesReportPolicy, createCspNonce } from "../lib/security/csp"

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
