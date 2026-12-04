# Security header status

Updated 3 December 2026. Production nonce CSP is **enforced**. Trusted Types has a separate **report-only migration policy**, not enforcement. These headers do not replace sanitization or authorization and this is not a whole-site security clearance.

For each page response the proxy generates a cryptographically random 128-bit nonce, replaces caller-supplied nonce/CSP request headers, and supplies matching internal request CSP plus `x-nonce` to Next's renderer. Production sends `Content-Security-Policy`; development keeps the script policy report-only. `next.config.ts` retains the baseline security headers and the separate enforced upload sandbox.

Next applies the request nonce to its framework/stream scripts. The root layout passes it to next-themes and analytics; article JSON-LD reads it from the server request. Script policy includes `strict-dynamic` and excludes `unsafe-inline`. Development alone allows `unsafe-eval`; production does not. Editable CSS/style attributes still require `style-src 'unsafe-inline'` in this phase. Fonts are same-origin after the local-font change.

Nonce-bearing documents use `Cache-Control: private, no-store, max-age=0`; do not apply Cloudflare cache-everything rules to them. The root layout already uses request headers/cookies and dynamic rendering. This does not disable database/query caches. APIs, Next assets, uploads, fonts, feeds, sitemaps, social images and static files do not receive page nonces or this cache directive. Upload sandbox protections remain separate.

## Verification

- Unit tests check entropy, header spoof rejection, request/response matching, production/development differences, application script props, safe JSON-LD serialization and asset exclusions.
- Browser checks verify matching scripts run, unapproved inline scripts are reported without being blocked, same-origin previews work, and validation does not need eval.
- An isolated production Next.js 16.4.1 fixture using the real proxy and theme provider verified all framework/application script nonces and hydration on public, login, admin, Studio and preview paths without the CMS database. It is not a complete production CMS workflow test.

## Deployment review before enforcement

After deployment, load public pages, articles, authentication, admin and Studio; test navigation, editor saves, uploads, preview frames, videos, selected S3 media and enabled analytics. Review browser CSP messages and the bounded `/api/security/csp-report` diagnostics. Reports are untrusted diagnostics, not proof of an attack; log summaries deliberately omit script contents, URLs and tokens.

Do not suppress reports by adding script `unsafe-inline` or production `unsafe-eval`. The Lighthouse suggestion to add `unsafe-inline` is a legacy-browser compatibility recommendation; we deliberately retain the stricter fallback.

## HSTS

Production uses `max-age=31536000; includeSubDomains; preload` following the owner's confirmation that the hostname and its descendants will remain HTTPS-only. It does not apply to siblings of that hostname. The header does not register a domain in the browser preload list: submission and verification are separate deployment work. Do not deploy this policy to a hostname whose descendants require HTTP.

## Trusted Types: remaining migration

Production sends a separate `Content-Security-Policy-Report-Only` with `require-trusted-types-for 'script'` and a diagnostic policy-name allowlist for Next and DOMPurify. This neither replaces nor weakens the enforced script CSP. Development combines the two diagnostic policies.

The bounded, rate-limited report endpoint now accepts Trusted Types reports. Logs retain disposition, redacted page path, known DOM sink names and safe same-origin script paths, never HTML/script samples, query strings or tokens. Reports are untrusted diagnostics.

Before enforcement:

1. Exercise real client navigation, article/page HTML, Studio HTML/SVG, TinyMCE editing/pasting, previews and enabled analytics. Collect sink and policy-name reports.
2. Adapt string HTML insertions to audited sanitizing named policies and verify framework/editor compatibility. Do not add a pass-through default policy to silence reports.
3. Test those workflows under enforcement and prove unsafe strings are rejected while legitimate content works; only then move Trusted Types into the enforced policy.

Lighthouse will still report missing **enforced** Trusted Types during this migration. Diagnostics are not completion. Browser fixtures test header separation and reporting, not every real CMS workflow.

Editable styles still use style `unsafe-inline`; narrowing that policy and external media origins requires separate compatibility work. HSTS preload registration and deployed verification remain operational tasks.
