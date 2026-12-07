# Article sharing, sessions and post recovery

## Sharing controls

Customizer > Single Article controls whether sharing is shown and which destinations appear: Facebook, X, WhatsApp, Telegram, LinkedIn, email, device sharing and copy link. These links share the current article automatically; no social account URL is required.

Customizer > Site Identity > Social Profiles manages the publication's own social profile URLs. Those are separate from article sharing.

## Sessions

The previous session expired after one hour but inherited a one-day renewal interval. Active use therefore could not renew it before expiry. The reported approximate ten-minute timeout was not independently reproduced.

Sessions now last eight hours and become eligible for renewal every five minutes. The admin checks the real session endpoint every four minutes while the tab is visible and recently active, and on focus. Inactive tabs do not continually extend sessions. Sensitive actions retain a thirty-minute freshness requirement.

If a session expires, the admin offers sign-in in another tab rather than automatically navigating away from unsaved work. An account change blocks uploading the previous account's recovery data. Existing expired sessions still require sign-in.

## Post recovery

Adding and editing posts saves changed form content in browser storage after approximately one second and backs up changed content to the server approximately every thirty seconds. The visual editor's buffered content is included. Recovery covers title, content, excerpt, image, categories, tags, language, status, slug, template, ordering and SEO fields.

Server copies are private to the authenticated account in the existing wp_usermeta table. Autosaving never changes the published post. On reopening a document, choose Restore or Keep current before saving. New posts have a draft identity in their editor URL; retain that URL to reopen the same draft.

Failed saves, lost connections and expired sessions retain browser recovery data. Browser storage availability is reported in the editor. Copies are eligible for recovery for seven days; this is not a guarantee of physical deletion at seven days. The server limits abandoned new-post copies to thirty per account.

Manual post writes use transactions and check the source modification token. Recovery writes check versions so an older tab cannot silently replace a newer server copy. If another tab saved the post, reload and explicitly reconcile the recoverable changes. Recovery requests are limited to 4 MiB, and content to two million characters.

Browser copies belong to the current browser and account. Server copies require authenticated access. This feature cannot recover text lost before recovery was implemented. It currently applies to Posts, not the separate Pages editor.

## Release and validation

### Private post preview (4 December 2026)

The Posts editor's Preview button immediately saves its current snapshot through the existing authenticated autosave endpoint, then opens `/editor-preview?document=...`. New and existing drafts use the normal draft autosave behavior; published posts receive a private recovery copy without changing the published article. A failed save closes the preview tab and retains editor content.

The preview validates the document key and reads only the signed-in admin/editor's recovery record. It uses the article template, active theme, selected featured media, content filters, sidebar and footer widgets. It is dynamically rendered with the existing private/no-store CSP headers, marked noindex, and does not count article views. It does not make public permalink queries return drafts. Pages preview is unchanged.

No database migration or seed is required. Deploy the code and sign in again if necessary.

Tests live under tests/. Validation includes session renewal/expiry, sharing links, authorization and origin checks, failed-save recovery, Arabic and English editor recovery, account changes, and concurrent writes. PostgreSQL integration tests use connection-local temporary tables and do not modify real posts or accounts. Production webpack build, TypeScript and targeted lint checks passed.
