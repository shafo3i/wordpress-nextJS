# Security header status

Updated 4 December 2026. Production nonce CSP is **enforced**. Trusted Types has a separate **report-only migration policy**, not enforcement. These headers do not replace sanitization or authorization and this is not a whole-site security clearance.

For each page response the proxy generates a cryptographically random 128-bit nonce, replaces caller-supplied nonce/CSP request headers, and supplies matching internal request CSP plus `x-nonce` to Next's renderer. Production sends `Content-Security-Policy`; development keeps the script policy report-only. `next.config.ts` retains the baseline security headers and the separate enforced upload sandbox.

Next applies the request nonce to its framework/stream scripts. The root layout passes it to next-themes and analytics; article JSON-LD reads it from the server request. Script policy includes `strict-dynamic` and excludes `unsafe-inline`. Development alone allows `unsafe-eval`; production does not. Editable CSS/style attributes still require `style-src 'unsafe-inline'` in this phase. Fonts are same-origin after the local-font change.

Nonce-bearing documents use `Cache-Control: private, no-store, max-age=0`; do not apply Cloudflare cache-everything rules to them. The root layout already uses request headers/cookies and dynamic rendering. This does not disable database/query caches. APIs, Next assets, uploads, fonts, feeds, sitemaps, social images and static files do not receive page nonces or this cache directive. Upload sandbox protections remain separate.

## Verification

- Unit tests check entropy, header spoof rejection, request/response matching, production/development differences, application script props, safe JSON-LD serialization and asset exclusions.
- Browser checks verify matching scripts run, unapproved inline scripts are reported without being blocked, same-origin previews work, and validation does not need eval.
- An isolated production Next.js 16.4.1 fixture using the real proxy and theme provider verified all framework/application script nonces and hydration on public, login, admin, Studio and preview paths without the CMS database. It is not a complete production CMS workflow test.

## Deployment review and remaining Trusted Types enforcement

After deployment, load public pages, articles, authentication, admin and Studio; test navigation, editor saves, uploads, preview frames, videos, selected S3 media and enabled analytics. Review browser CSP messages and the bounded `/api/security/csp-report` diagnostics. Reports are untrusted diagnostics, not proof of an attack; log summaries deliberately omit script contents, URLs and tokens.

Do not suppress reports by adding script `unsafe-inline` or production `unsafe-eval`. The Lighthouse suggestion to add `unsafe-inline` is a legacy-browser compatibility recommendation; we deliberately retain the stricter fallback.

## HSTS

Production uses `max-age=31536000; includeSubDomains; preload` following the owner's confirmation that the hostname and its descendants will remain HTTPS-only. It does not apply to siblings of that hostname. The header does not register a domain in the browser preload list: submission and verification are separate deployment work. Do not deploy this policy to a hostname whose descendants require HTTP.

## Trusted Types: remaining migration

Production sends a separate `Content-Security-Policy-Report-Only` with `require-trusted-types-for 'script'` and a diagnostic policy-name allowlist for Next and DOMPurify. This neither replaces nor weakens the enforced script CSP. Development combines the two diagnostic policies.

The bounded, rate-limited report endpoint now accepts Trusted Types reports. Logs retain disposition, redacted page path, known DOM sink names and safe same-origin script paths, never HTML/script samples, query strings or tokens. Reports are untrusted diagnostics.

Before enforcement:

1. Exercise real client navigation, article/page HTML, Studio HTML/SVG, TinyMCE editing/pasting, previews and enabled analytics. Collect sink and policy-name reports.
2. Finish adapting remaining string HTML insertions and verify framework/editor compatibility. Article/page HTML and Studio HTML/SVG now use named sanitizing policies; see below. Do not add a pass-through default policy to silence reports.
3. Test those workflows under enforcement and prove unsafe strings are rejected while legitimate content works; only then move Trusted Types into the enforced policy.

Lighthouse will still report missing **enforced** Trusted Types during this migration. Diagnostics are not completion. Browser fixtures test header separation and reporting, not every real CMS workflow.

### Application HTML boundaries (4 December 2026)

`lib/security/trusted-html.ts` provides `pressforge-article`, `pressforge-studio` and `pressforge-svg` policies. Each createHTML callback runs the existing context-specific sanitizer before returning TrustedHTML. The server and browsers without Trusted Types still receive sanitized strings. Policies are reused across client renders/hot reloads; there is no default policy or unsanitized conversion function. Article/page templates and Studio HTML/SVG rendering use these boundaries. Theme CSS now uses a style text child instead of HTML insertion.

Media conversion replaces nodes with sanitized DOM fragments rather than assigning generated strings to innerHTML. Tests enforce Trusted Types in an isolated browser fixture, verify direct strings are rejected, verify sanitized Arabic/English HTML and SVG render, verify React receives TrustedHTML, and verify approved video embeds still work. This does **not** establish that the entire Next.js/TinyMCE application is ready for global enforcement. Framework script loading, JSON-LD/analytics and TinyMCE/editor internals remain to be verified/adapted.

### TinyMCE compatibility finding (4 December 2026)

The actual self-hosted TinyMCE 8.9.3 assets reproduce the deployed reports: raw DOMParser/innerHTML sinks and a `dompurify` policy-name collision when the application sanitizer has already registered that name. The browser regression verifies the editor loads, preserves legitimate formatting and strips an injected event handler while these reports remain diagnostic. This is not a comprehensive editor XSS audit.

Adding `data-tt-policy-suffix` to the TinyMCE script did not resolve the collision in reproduction: the bundled library creates further sanitizer instances during later parsing. Do not deploy that unverified workaround, enable a global pass-through policy, or enable Trusted Types globally on this evidence. TinyMCE's parser/UI integration and application HTML sinks still require a compatible implementation before enforcement. The policy allowlist and enforced CSP have not been relaxed.

Editable styles still use style `unsafe-inline`; narrowing that policy and external media origins requires separate compatibility work. HSTS preload registration and deployed verification remain operational tasks.

## Next-session handover (4 December 2026)

Security is **not declared complete**. TinyMCE is not the only outstanding item. Keep changes scoped and work through the following order:

1. **Trusted Types compatibility:** reproduce the known TinyMCE parser/UI sinks and DOMPurify policy collision. Verify the remaining Next.js script-loading, JSON-LD and enabled analytics paths. Preserve sanitization and enforced nonce CSP; do not add a pass-through default policy, global `allow-duplicates`, script `unsafe-inline` or production `unsafe-eval`. Ask before replacing/upgrading the editor or expanding architecture. Enable global Trusted Types enforcement only after representative real CMS workflows pass under enforcement.
2. **CSP tightening:** review the inline CSS required by Studio, Customizer and TinyMCE before narrowing `style-src`. Inventory actual local/S3 images, video/audio and embed providers before restricting broad HTTPS media origins. Keep legitimate uploads, Wasabi media, approved embeds and editable styles working. These are open compatibility tasks, not grounds for claiming a demonstrated exploit.
3. **Deployed verification:** on `https://jubrakanews.hookbase.dev`, inspect actual response headers and test Arabic/English public pages, login/logout, editor roles, saves/autosaves, private post Preview, uploads, Studio, navigation, video and enabled plugins/analytics. Distinguish enforced violations from report-only diagnostics and browser-extension messages. Local tests do not prove the deployed image or edge configuration is correct.
4. **Final domain and HSTS:** repeat verification after switching to `https://jubrakanews.com`, including runtime URLs, redirects and HTTPS-only behavior. Headers follow the serving hostname; do not hardcode either domain. Sending `preload` does not register the domain. Before a separate preload submission, verify eligibility and HTTPS coverage for the final hostname and its descendants. No registration is recorded as completed.
5. **Final application security recheck:** revisit previously reviewed admin modules and public output after subsequent feature changes. Verify server-side authorization and role restrictions, input validation and context-specific sanitization, sensitive-operation rate limits and failure handling, secrets exposure, and dependency findings. Record evidence and unresolved limitations rather than treating earlier module reviews as a permanent clearance.

### Latest completed work and evidence

- Article/page and Studio HTML/SVG boundaries use named sanitizing Trusted Types policies; isolated browser tests passed with enforcement, including rejection of raw HTML strings. Global Trusted Types remains report-only because application-wide compatibility has not been established.
- Post Preview no longer opens a draft's public permalink. It saves the current editor snapshot through the existing authenticated autosave endpoint and renders only the signed-in editor's recovery data with the real article template. Published content is not changed by preview, views are not counted, and the preview is noindex/private/no-store. Pages preview is unchanged. See `docs/POST-RECOVERY-AND-SHARING.md`.
- Latest local preview validation: 1,340 unit tests passed (19 skipped); the editor browser regression suite passed, followed by four focused preview scenarios covering new drafts, existing drafts, published edits and save failure. TypeScript and targeted lint passed. No production verification of this latest preview change is recorded here.
- No new table, migration, seed, security-policy relaxation or deployment was performed for the preview fix.
