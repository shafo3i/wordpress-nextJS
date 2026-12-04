import { describe, expect, it } from "vitest"
import { trustedArticleHtml, trustedStudioHtml, trustedStudioSvg } from "@/lib/security/trusted-html"

describe("server fallback for Trusted HTML boundaries", () => {
  it("still sanitizes when the browser Trusted Types API is unavailable", () => {
    const input = '<p>Safe <strong>formatting</strong><img src=x onerror="alert(1)"></p><script>alert(1)</script><iframe src="https://evil.test"></iframe>'
    for (const sanitize of [trustedArticleHtml, trustedStudioHtml]) {
      const result = String(sanitize(input))
      expect(result).toContain("<strong>formatting</strong>")
      expect(result).not.toMatch(/onerror|<script|evil\.test/)
    }
    expect(String(trustedStudioSvg('<svg><circle r="2" onload="alert(1)"/><foreignObject><script>alert(1)</script></foreignObject></svg>'))).not.toMatch(/onload|script|foreignObject/)
  })
})
