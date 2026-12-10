# Ads: shared library and placements

Updated 10 December 2026. Ads is a core CMS module; unrelated plugins retain their existing workflows.

## Agreed interface

Use **Ads** directly in the administrator sidebar:

- **All Ads**: searchable, paginated list with language/status filters.
- **Add Ad**: create a shared image ad using the media picker.
- **Placements**: enable ads and select an ad before and/or after articles.

The list does not include the placements panel. Create/edit forms do not include the list below them. Studio and sidebar Ad widgets select a shared ad and retain their surrounding placement/design controls.

The user explicitly requested one workflow without an old-banner mode or import controls. Those controls and the independent creative renderer have been removed. Old single-banner/widget settings are not deleted automatically, but are no longer displayed or rendered by the Ads module. Set up required ads in the new library and select them in the desired placements.

The old plugin settings URL redirects to Ads so existing bookmarks still reach the correct module. Ads does not require plugin installation or activation. Its plugin catalog entry and hook implementation are removed; the Ad widget is available as a core widget. Automatic placements run through the core article renderer, including localized articles and editor previews.

Settings are saved under `ads_settings` in the existing options table. When this option is absent, the module reads the previous `plugin_config_ad-manager` value and keeps its enabled flag and placement IDs; obsolete creative fields are ignored. Saving writes only core settings. Reads do not modify the database, and no migration, activation step or data reset is required. Ad records, media and saved widget IDs remain intact.

## Ad records

Each record contains:

- Internal ad name and sponsor name.
- A verified image attachment selected through the media picker.
- Required alternative text and an optional validated destination URL.
- A language, or all languages.
- Advertisement or Sponsored disclosure.
- Active, paused or archived status.
- Optional UTC start/end dates, with start inclusive and end exclusive.

Records reuse the existing indexed WordPress content store with the dedicated `pressforge_ad` type. No table migration or new dependency is required. They are separate from normal posts/pages and contain no executable HTML or third-party advertising scripts.

Creates and edits require an administrator, validate server-side, verify the selected image attachment and use the existing write rate limit. Version checks reject stale edits. The service emits bounded management log summaries without creative contents or credentials.

## Shared rendering

Blocks and article slots store ad IDs rather than creative copies. Updating or pausing a record affects its referenced placements when they resolve again.

- Public resolution checks the core enabled setting, ad status, locale and schedule independently of plugin activation.
- Missing/ineligible records render no banner or disclosure.
- Public API responses are not cached and expose only the fields required for rendering.
- Open client widgets refresh eligibility every 30 seconds and hide an expired image at its known end time. Article HTML resolves on a new page request; already open static article HTML does not update itself.
- Links use `sponsored nofollow noopener noreferrer` and URL validation applies at rendering as well as saving.
- Ad widgets do not request an article feed just to display an image.
- Two automatic article slots cannot select the same record. Multiple Studio placements may deliberately reference the same shared record.

Dates are entered in UTC; the list displays them using the site's configured timezone. New ads start paused, so creating a record does not publish it accidentally. Move to Trash is available in the list and edit screen. Trash has Restore and confirmed Delete permanently actions; restoring leaves the ad paused. Permanent deletion retains the image in the media library. Trashing or deleting clears matching automatic article placements; Studio references safely render nothing. Each action displays a success or error notice.

## Sponsorship and reader support

The public Advertise & Sponsor page accepts enquiries by email only. Its configurable test contact is `shafei@hookbase.dev`; the intended production contact is `sponsor@jubrakanews.com` once that inbox/alias works.

Sponsor agreements and invoices remain manual. Reader contributions do not buy ad slots or editorial privileges. Planned monthly support through Better Auth's official Stripe plugin is described in [NEWSROOM-SUSTAINABILITY-PLAN.md](NEWSROOM-SUSTAINABILITY-PLAN.md); payments are not part of this Ads release.

## Deferred features

- Rotation, targeting, bidding, impression/click tracking and automated booking.
- Safe HTML creatives and third-party provider integrations.
- AdSense, including its dedicated validated configuration, consent handling and CSP review.

Do not paste arbitrary JavaScript into ad content or describe deferred capabilities as implemented.

## Verification and rollout

Tests cover schema validation, schedules, language/status eligibility, management authorization, verified image URLs, stale edit rejection, public response boundaries, shared article references, sponsored-link attributes, Arabic/English controls and direct sidebar navigation. Browser fixtures isolate services and use test images rather than generating ad-network traffic.

Before merging to main:

1. Test with an isolated staging database, Redis and media storage.
2. Create at least two test ads; edit, pause and archive them.
3. Select separate article placements and a Studio ad block, then verify public output in both languages.
4. Verify Ads works with no Ad Manager plugin installed, including UTC scheduling, theme styling and media URLs in the deployed environment.
5. Back up the database and record the deployment revision. No automated destructive conversion runs on page load or deployment.

Rollback is a code rollback plus restoration of the backed-up placement/widget configuration if needed. No schema reversal is needed because this release adds no tables. New records can remain archived in the content store. A code rollback to the old implementation can reactivate its old single-banner settings, so review those settings before rolling back.
