# Jubrakanews: newsroom sustainability plan

Prepared: 7 December 2026

Status: strategy proposal with an initial bilingual information-page implementation on staging. Payment collection and recurring membership are not implemented.

## Purpose

Build reliable income to keep Jubrakanews operating while keeping essential journalism freely accessible. Readers should not have to watch advertisements to access reporting.

The recommended model combines voluntary reader support, selected sponsorships and, later, paid services. Grants can support the transition, but the newsroom should reduce dependence on any single funder over time.

## 1. Voluntary reader contributions

Create a **Support independent journalism** page offering one-time and recurring monthly contributions.

- Test suggested amounts such as £3, £5 and £10, alongside a custom amount. These are illustrative starting points, not validated prices.
- Explore support from the Sudanese diaspora while keeping articles accessible to readers unable to contribute.
- Explain how contributions support reporting, editing, hosting and journalist payments.
- Use a header link and a modest invitation below articles.
- Avoid blocking articles, repeated pop-ups and forced video advertisements.
- Make recurring payment terms and cancellation straightforward.

Recurring contributions can help the newsroom plan its budget, but income must be measured rather than assumed.

## 2. Supporter membership

Offer supporters a closer relationship with the newsroom without placing essential reporting behind a paywall.

Possible benefits:

- A monthly behind-the-scenes newsletter.
- Online discussions with editors.
- Invitations to community events.
- An annual report explaining the newsroom's work, impact and use of funds.

Start with benefits the team can deliver consistently. Avoid promising additional daily content that costs more to produce than membership earns. Support does not provide editorial influence.

## Planned monthly support: Better Auth and Stripe

Decision recorded 7 December 2026: use the existing Better Auth account system with the official `@better-auth/stripe` plugin for recurring monthly reader support. Stripe processes payments; Better Auth connects billing to the supporter account. This is planned work, not an installed or operating checkout.

The official plugin provides customer/subscription integration, signed webhook handling and subscription data. It requires the Stripe SDK, server/client configuration and database schema changes. Checkout redirects to Stripe. Verify compatible package versions against the project's installed Better Auth version before installation. [Official Better Auth Stripe documentation](https://better-auth.com/docs/plugins/stripe)

### Intended reader journey

1. A reader visits Support us and sees clearly stated monthly amounts, currency and cancellation terms.
2. The reader signs in or creates an ordinary reader account through the existing authentication flow.
3. The reader chooses a server-approved support plan and continues to Stripe-hosted Checkout. Card details are not entered into a newsroom enquiry form or stored in the CMS.
4. After checkout, show a pending state if necessary; confirm support from verified billing state, never just a success URL or browser parameter.
5. A supporter account screen shows the current plan and billing state, with a secure link to billing management and cancellation.
6. Essential news remains freely accessible. Supporting the newsroom does not grant editorial or administrator permissions.

Start with a small set of fixed monthly support tiers. The earlier £3/£5/£10 figures remain examples until pricing and currency are agreed. Custom recurring amounts, annual billing and one-time contributions require separately specified behavior; do not assume the subscription integration implements all of them automatically.

### Implementation requirements

- Reuse existing reader accounts; do not build a second login system or change staff permissions.
- Keep plan identifiers, prices and currency under server control. Never accept a browser-provided amount or billing owner without validation.
- Require ownership checks for every billing operation. Users must not view, change or cancel another user's support.
- Store Stripe identifiers and the billing state needed by the application; do not store payment card data or expose secret keys to the browser.
- Review and generate schema changes through the project's existing Drizzle migration process. Test and back up before production migration; do not run a schema-writing command against production as an exploratory step.
- Verify webhook signatures and handle duplicate/retried and delayed/out-of-order events safely. Keep database updates consistent with confirmed Stripe state.
- Prevent duplicate checkout sessions or unintended duplicate subscriptions. Test repeat clicks, refreshes and an already subscribed user changing plans.
- Show accurate pending, active, failed-payment and cancelled states; define end-of-period cancellation and any immediate cancellation/refund behavior before launch.
- Provide Arabic/English descriptions, understandable billing terms, cancellation access and accessible error states.
- Keep enquiries email-only. Hosted Checkout and account billing controls are separate from a public contact form.
- Review Stripe account eligibility, supported currencies, applicable billing/tax obligations and the organisation's legal identity before taking real money. Do not promise tax-deductible donations without establishing eligibility.
- Review only the specific CSP origins and redirects required by the chosen hosted flow; do not relax the entire site's policy to make payments work.

### Staging and verification

Use Stripe test mode with staging-only keys, webhook signing secret, callback URLs, database and Redis. Production uses its own live configuration for `jubrakanews.com`. Never reuse live billing credentials or real transactions in automated tests.

Required scenarios include successful checkout, user cancellation, payment failure, renewal, cancellation at period end, duplicate checkout attempts, delayed/repeated webhooks, invalid signatures, ownership violations and expired login sessions. Confirm that no billing change affects staff access, article editing or ad placement.

The webhook path and required event subscriptions must be checked against the installed plugin and the application's actual auth base path during implementation. Document deployment configuration, reconciliation/monitoring and a rollback plan before enabling live payments.

### Relationship to advertising

Reader support and sponsor advertising are separate revenue streams. Reader billing does not book an ad. Sponsorship enquiries remain manual initially, and creative management belongs in the shared Ads library with Studio placement blocks. See [AD-MANAGER-PLAN.md](AD-MANAGER-PLAN.md).

## 3. Selected sponsorships

Offer a small number of clearly labelled placements without intrusive advertising technology.

Examples:

- A modest static website banner.
- A newsletter acknowledgement: “This newsletter is supported by…”
- A podcast sponsor acknowledgement without autoplay.
- Sponsorship of a community discussion or event.

Initially, consider fixed monthly packages based on the audience reached and the value provided. Do not invent audience numbers or promise results that cannot be measured.

Editorial safeguards:

- Label sponsorship clearly and distinguish it from independent reporting.
- Sponsors and donors must not control coverage, approve stories or purchase favourable reporting.
- Establish a written sponsorship acceptance policy and disclose relevant conflicts.
- Review potential funders for conflicts with the newsroom's mission and credibility.

## 4. Paid services to test later

Choose one service initially, using skills and reporting the newsroom already has.

| Service | Potential customers | Main consideration |
| --- | --- | --- |
| Job and opportunity listings | Employers, universities and NGOs | Clearly distinguish paid listings from editorial recommendations. |
| Licensing original reporting or photography | Other publishers | Confirm that Jubrakanews holds the necessary rights. |
| Specialist briefings based on public reporting | Researchers and organisations | Protect editorial independence and avoid selling confidential source information. |
| Ticketed discussions or sponsored events | Readers and community partners | Account for preparation, staffing and event costs. |

Evaluate each service by net income and staff effort, not revenue alone.

## Financial planning

First calculate the actual monthly cost of running the newsroom, including:

- Journalists, editors and contributors.
- Hosting, storage, domain, backups and maintenance.
- Reporting expenses, communications and equipment.
- Administration, payment processing and applicable taxes or professional services.
- A contingency reserve.

Illustrative calculation: **300 supporters × £5 per month = £1,500 per month before payment fees and other costs.** This is a planning example, not an audience conversion forecast or a commitment.

Set income targets only after reviewing the budget, audience size, payment accessibility and supporters' willingness to contribute. Payment options should be checked against the organisation's registration, operating country and target supporters before selecting a provider.

## Phased action plan

### Phase 1: establish the foundations

1. Confirm monthly operating costs and the funding gap.
2. Speak with readers, including diaspora readers, about willingness and ability to support the newsroom.
3. Prepare a support page with a clear explanation of the newsroom's mission and use of funds.
4. Select an appropriate payment provider and define recurring payment and cancellation terms.
5. Launch or strengthen a free newsletter to build a direct relationship with readers.
6. Prepare a simple sponsorship offer and editorial independence policy.

### Phase 2: test and learn over the first six months

1. Invite voluntary contributions through modest website and newsletter messages.
2. Test a small number of suitable sponsor relationships.
3. Deliver a manageable supporter benefit, such as a monthly newsroom update.
4. Review results monthly and adjust the offer using actual evidence.
5. Share progress and reporting impact with supporters and funders.

### Phase 3: expand what proves sustainable

1. Improve supporter retention and recurring income.
2. Test one paid service with a defined budget and staff allocation.
3. Retain services that produce worthwhile net income without weakening reporting.
4. Review dependence on individual donors, sponsors and grants.

## Measures to track

| Measure | Why it matters |
| --- | --- |
| Recurring monthly reader income | Predictability of reader funding. |
| Number of active recurring supporters | Size of the continuing support base. |
| Supporter retention and cancellations | Whether support lasts beyond the initial campaign. |
| Newsletter subscriptions and engagement | Strength of the direct reader relationship. |
| Sponsorship income and renewals | Whether sponsors see continuing value. |
| Net income and staff hours per activity | Whether fundraising is worth its operating cost. |
| Share of revenue from each funding source | Exposure to losing a major source of support. |
| Progress toward covering operating costs | Whether the model is closing the actual funding gap. |

## Suggested statement for funders

> Our sustainability plan is to keep essential journalism freely accessible while building recurring reader contributions, carefully selected sponsorships and paid services. Grant funding will help us develop these income streams and reduce dependence on any single funder. Sponsors and donors will have no control over editorial coverage.

## Website work to consider after approval

These are proposed capabilities, not an instruction to implement them:

- A bilingual support page and a modest support link or article invitation.
- Secure one-time and recurring contributions through an appropriate payment provider.
- Newsletter sign-up and clear subscription preferences.
- Clearly labelled sponsor placements.
- A public funding/editorial independence statement.
- Basic reporting on contributions and sponsorship performance, with appropriate privacy controls.

Test future implementation in the isolated staging environment before merging and deploying to production.

## Implemented information pages

- `/support`: reader support information, editorial independence and an email contact link.
- `/sponsor`: website advertising/sponsorship information and email enquiries.
- Both routes support active language prefixes, for example `/en/support` and `/en/sponsor` when English is not the default language. A default-language prefix redirects to the unprefixed route.
- These are ordinary CMS pages using the existing page renderer, header, footer, theme and SEO. Their titles, content, email links, status and slugs are edited through **Pages**, including **Studio**. English and Arabic wording is copied once into database content; public rendering no longer reads funding dictionary keys.
- Existing article banners and Studio ad widgets are unchanged. No scheduling, audience guarantees or automated ad booking has been added.
- No enquiry form, submission endpoint, payment collection or automatic email sending is included. The email link opens the visitor's email application.

### Contact configuration

Edit the contact email link inside each CMS page, including its translated version. The former global email setting is no longer displayed. Migration preserves the previously saved address (including an intentionally empty value), or the original test address when no setting existed.

Create and test `sponsor@jubrakanews.com` before replacing the test address for production. Public email addresses can still receive spam; use mailbox filtering.

Select the actual pages in the existing menu editor. Existing `/support` and `/sponsor` links keep working with the migrated slugs. Pages can be renamed, unpublished or deleted normally. Fresh installations do not automatically receive organisation-specific support pages. Opening the support page does not provide a functioning donation or membership checkout.

### One-time migration before deploying the route removal

Run from `news` with the destination environment configured:

```sh
pnpm exec tsx scripts/migrate-funding-pages.ts
pnpm exec tsx scripts/migrate-funding-pages.ts --apply --expect-host HOST --expect-database DATABASE
```

The first command previews changes. The second creates missing published pages for active languages in one transaction, preserving existing pages at those slugs regardless of status. It copies database translation overrides and the existing contact address, links translations, and can be rerun without overwriting editorial changes. Run separately against staging and production before deploying the removed fixed routes. No schema migration is required. Afterward, manage all wording through Pages rather than translation settings.

### Verification

Focused tests cover email validation, rejection of header/query injection, administrator settings regressions, Arabic/English content, mobile overflow, switching addresses and hiding an empty address. Browser layout tests use the real content component and generated Tailwind styles; the deployed header/footer and actual mail-client handoff still need a staging check. No production deployment or database writes were performed for this implementation.

## Sources and further reading

- [Institute for Nonprofit News: strategic priorities through 2028](https://inn.org/news/where-is-inn-headed-strategic-priorities-through-2028/) — diversification of financial support.
- [Institute for Nonprofit News: membership standards](https://inn.org/inn-network/membership-standards/) — editorial independence, transparency and distinguishing contributed material from reporting. These standards are a reference, not a claim that Jubrakanews is an INN member.
- [Institute for Nonprofit News: startup guide](https://inn.org/resource/inn-startup-guide/) — earned revenue options, including events and sponsorship.

The recommended prices, phases and initial priorities above are planning proposals tailored to this discussion, not findings established by these sources.
