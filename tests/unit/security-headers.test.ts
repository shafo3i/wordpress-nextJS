import { describe, expect, it, vi, afterEach } from "vitest"
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server"
import nextConfig from "../../next.config"
afterEach(() => vi.unstubAllEnvs())

describe("baseline response headers", () => {
  it("requires HTTPS for the hostname and its descendants in production", async () => {
    vi.stubEnv("NODE_ENV", "production")
    const response = await unstable_getResponseFromNextConfig({ url: "https://publication.test/", nextConfig })
    expect(response.headers.get("strict-transport-security")).toBe("max-age=31536000; includeSubDomains; preload")
    expect(response.headers.get("permissions-policy")).toBe("camera=(), microphone=(), geolocation=()")
    expect(nextConfig.poweredByHeader).toBe(false)
  })
  it.each(["/", "/en", "/cms-admin", "/admincp/posts", "/studio", "/api/auth/get-session", "/missing-page"])(
    "protects %s while permitting same-origin previews and outgoing popups",
    async (path) => {
      const response = await unstable_getResponseFromNextConfig({
        url: `https://publication.test${path}`, nextConfig,
      })
      expect(response.headers.get("x-content-type-options")).toBe("nosniff")
      expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin")
      expect(response.headers.get("x-frame-options")).toBe("SAMEORIGIN")
      expect(response.headers.get("cross-origin-opener-policy")).toBe("same-origin-allow-popups")
      expect(response.headers.has("content-security-policy")).toBe(false)
      // The proxy owns the per-request nonce policy; config must not append a stale second one.
      expect(response.headers.has("content-security-policy-report-only")).toBe(false)
      expect(response.headers.has("strict-transport-security")).toBe(false)
    },
  )

  it("keeps the stricter upload policy after the global rules", async () => {
    const response = await unstable_getResponseFromNextConfig({
      url: "https://publication.test/uploads/2026/report.pdf", nextConfig,
    })
    expect(response.headers.get("referrer-policy")).toBe("no-referrer")
    expect(response.headers.get("x-content-type-options")).toBe("nosniff")
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'; sandbox")
  })
})
