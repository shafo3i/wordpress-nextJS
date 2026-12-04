import { describe, expect, it, vi, afterEach } from "vitest"
import { NextRequest } from "next/server"
import { proxy } from "@/proxy"
import { buildCsp, createCspNonce } from "@/lib/security/csp"
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
describe("report-only nonce CSP", () => {
  it("enforces nonce CSP in production while development remains diagnostic", async () => {
    vi.stubEnv("NODE_ENV", "production")
    const response = await proxy(new NextRequest("https://site.test/admincp/posts"))
    expect(response.headers.get("content-security-policy")).toContain("'strict-dynamic'")
    expect(response.headers.get("content-security-policy-report-only")).toContain("require-trusted-types-for 'script'")
    expect(response.headers.get("content-security-policy")).not.toContain("require-trusted-types-for")
    expect(response.headers.has("content-security-policy-report-only")).toBe(true)
    expect(response.headers.get("content-security-policy")).not.toContain("unsafe-eval")
    vi.stubEnv("NODE_ENV", "development")
    const dev = await proxy(new NextRequest("http://localhost:3000/admincp/posts"))
    expect(dev.headers.get("content-security-policy-report-only")).toContain("unsafe-eval")
    expect(dev.headers.get("content-security-policy-report-only")!.match(/report-uri/g)).toHaveLength(1)
    expect(dev.headers.has("content-security-policy")).toBe(false)
  })
  it("generates unpredictable 128-bit nonces and rejects malformed policy input", () => {
    const values = Array.from({ length: 30 }, createCspNonce)
    expect(new Set(values).size).toBe(30)
    for (const value of values)
      expect(Buffer.from(value, "base64").byteLength).toBe(16)
    expect(() => buildCsp("bad'; script-src *")).toThrow()
  })
  it("uses a strict production script policy while retaining editable styles and local fonts", () => {
    const policy = buildCsp(createCspNonce())
    expect(policy).toContain("'strict-dynamic'")
    expect(policy).not.toMatch(
      /unsafe-inline.*script|unsafe-eval|fonts\.googleapis|fonts\.gstatic/
    )
    expect(policy).toContain("style-src 'self' 'unsafe-inline'")
    expect(policy).toContain("font-src 'self' data:")
    expect(policy).toContain("object-src 'none'")
    expect(policy).toContain("script-src-attr 'none'")
    expect(policy).toContain("frame-ancestors 'self'")
    expect(policy).toContain("report-uri /api/security/csp-report")
    expect(buildCsp(createCspNonce(), true)).toContain(
      "'unsafe-eval'"
    )
  })
  it.each([
    "/",
    "/admincp/posts",
    "/admincp/studio/1",
    "/cms-admin",
    "/customize-preview?theme=pressforge-newsroom",
  ])(
    "replaces untrusted request CSP/nonce and sends only diagnostics for %s",
    async (path) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(Response.json({ matched: false }))
      )
      const request = () =>
        new NextRequest(`https://site.test${path}`, {
          headers: {
            "x-nonce": "attacker",
            "content-security-policy": "script-src 'nonce-attacker'",
            "content-security-policy-report-only": "script-src *",
          },
        })
      const first = await proxy(request())
      const nonce = first.headers.get("x-middleware-request-x-nonce")!
      expect(nonce).not.toBe("attacker")
      const policy = first.headers.get("content-security-policy-report-only")!
      expect(policy).toContain(`'nonce-${nonce}'`)
      expect(
        first.headers.get("x-middleware-request-content-security-policy")
      ).toBe(policy.split("; require-trusted-types-for", 1)[0])
      expect(first.headers.has("content-security-policy")).toBe(false)
      expect(first.headers.get("cache-control")).toContain("no-store")
      expect(
        (await proxy(request())).headers.get("x-middleware-request-x-nonce")
      ).not.toBe(nonce)
    }
  )
  it.each([
    "/api/media",
    "/uploads/image.jpg",
    "/_next/static/chunk.js",
    "/fonts/inter/font.css",
    "/opengraph-image",
  ])(
    "does not attach page nonces or disable asset caching on %s",
    async (path) => {
      const result = await proxy(
        new NextRequest(`https://site.test${path}`, {
          headers: { "x-nonce": "attacker" },
        })
      )
      expect(result.headers.has("content-security-policy-report-only")).toBe(
        false
      )
      expect(result.headers.has("cache-control")).toBe(false)
      expect(result.headers.get("x-middleware-request-x-nonce")).not.toBe(
        "attacker"
      )
    }
  )
})
