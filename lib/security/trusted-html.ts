import { renderPostMedia } from "@/lib/post-content-media"
import { sanitizeStudioMarkup } from "@/lib/studio/sanitize"

type HtmlPolicy = { createHTML(input: string): TrustedHTML }
const policyCacheKey = Symbol.for("pressforge.sanitizing-html-policies")
type TrustedHtmlWindow = Window & {
  trustedTypes?: { createPolicy(name: string, rules: { createHTML(input: string): string }): HtmlPolicy }
  [policyCacheKey]?: Map<string, HtmlPolicy>
}

// Policies are private and cached per browser realm. Their callbacks always run
// the existing sanitizer; no default policy or unsanitized conversion is exposed.
function sanitizeForDom(
  name: string,
  value: string,
  sanitize: (input: string) => string
): string | TrustedHTML {
  if (typeof window === "undefined") return sanitize(value)
  // Reuse the same policies after development hot reloads too. Every exposed
  // policy still sanitizes; the cache cannot convert arbitrary HTML unchanged.
  const realm = window as TrustedHtmlWindow
  if (!realm.trustedTypes) return sanitize(value)
  const policies = realm[policyCacheKey] ||= new Map()
  let policy = policies.get(name)
  if (!policy) {
    policy = realm.trustedTypes.createPolicy(name, { createHTML: sanitize })
    policies.set(name, policy)
  }
  return policy.createHTML(value)
}

export function trustedArticleHtml(value: string): string | TrustedHTML {
  return sanitizeForDom("pressforge-article", value, renderPostMedia)
}
export function trustedStudioHtml(value: string | undefined): string | TrustedHTML {
  return sanitizeForDom("pressforge-studio", value || "", sanitizeStudioMarkup)
}
export function trustedStudioSvg(value: string | undefined): string | TrustedHTML {
  return sanitizeForDom("pressforge-svg", value || "", input => sanitizeStudioMarkup(input, true))
}
