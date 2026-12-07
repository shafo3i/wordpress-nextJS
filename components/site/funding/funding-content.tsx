import Link from "next/link"
import { Mail, Newspaper, ShieldCheck } from "lucide-react"
import { fundingContact } from "@/lib/funding-contact"

export type FundingKind = "support" | "sponsor"

export function FundingContent({ kind, dict, email, supportUrl, sponsorUrl }: {
  kind: FundingKind; dict: Record<string, string>; email: string; supportUrl: string; sponsorUrl: string
}) {
  const contact = fundingContact(email)
  const prefix = `site.funding.${kind}`
  return <main className="mx-auto w-full max-w-4xl px-5 py-12 text-start md:px-8 md:py-16">
    <header className="border-b border-theme-border pb-8">
      <p className="mb-3 text-sm font-semibold text-theme-muted">{dict["site.funding.kicker"]}</p>
      <h1 className="text-3xl font-bold leading-tight text-theme-heading md:text-5xl">{dict[`${prefix}.title`]}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8">{dict[`${prefix}.intro`]}</p>
    </header>
    <div className="grid gap-8 py-9 md:grid-cols-2">
      <section aria-labelledby="funding-offer">
        <Newspaper aria-hidden="true" className="mb-3 size-6 text-theme-heading" />
        <h2 id="funding-offer" className="text-xl font-bold text-theme-heading">{dict[`${prefix}.offer_title`]}</h2>
        <p className="mt-3 leading-7">{dict[`${prefix}.offer_body`]}</p>
        <ul className="mt-4 list-disc space-y-2 ps-5 leading-7">{[1, 2, 3].map(item => <li key={item}>{dict[`${prefix}.item_${item}`]}</li>)}</ul>
      </section>
      <section aria-labelledby="funding-independence">
        <ShieldCheck aria-hidden="true" className="mb-3 size-6 text-theme-heading" />
        <h2 id="funding-independence" className="text-xl font-bold text-theme-heading">{dict["site.funding.independence_title"]}</h2>
        <p className="mt-3 leading-7">{dict["site.funding.independence_body"]}</p>
      </section>
    </div>
    <section aria-labelledby="funding-contact" className="border-y border-theme-border py-8">
      <h2 id="funding-contact" className="text-2xl font-bold text-theme-heading">{dict[`${prefix}.contact_title`]}</h2>
      <p className="mt-3 leading-7">{dict[`${prefix}.contact_body`]}</p>
      {contact ? <a href={contact.href} className="mt-5 inline-flex max-w-full items-center gap-3 text-lg font-semibold text-theme-link underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
        <Mail aria-hidden="true" className="size-5 shrink-0" /><span dir="ltr" className="break-all">{contact.email}</span>
      </a> : <p className="mt-4 text-theme-muted">{dict["site.funding.unavailable"]}</p>}
      <p className="mt-3 text-sm leading-6 text-theme-muted">{dict["site.funding.email_note"]}</p>
    </section>
    <nav aria-label={dict["site.funding.navigation"]} className="flex flex-wrap gap-6 pt-6 text-theme-link underline underline-offset-4">
      <Link href={supportUrl} aria-current={kind === "support" ? "page" : undefined}>{dict["site.funding.support.title"]}</Link>
      <Link href={sponsorUrl} aria-current={kind === "sponsor" ? "page" : undefined}>{dict["site.funding.sponsor.title"]}</Link>
    </nav>
  </main>
}
