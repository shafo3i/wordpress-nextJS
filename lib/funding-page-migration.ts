import { fundingContact } from "./funding-contact"

// Used only by the one-time content migration, never by public rendering.
export function fundingPageContent(
  kind: "support" | "sponsor",
  dict: Record<string, string>,
  email: string,
  basePath: string
) {
  const escape = (value: string) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;")
  const text = (key: string) => {
    if (!dict[key]) throw new Error(`Missing migration content: ${key}`)
    return escape(dict[key])
  }
  const prefix = `site.funding.${kind}`
  const contact = fundingContact(email)
  return {
    title: dict[`${prefix}.title`],
    excerpt: dict[`${prefix}.intro`],
    content: [
      `<p>${text("site.funding.kicker")}</p>`,
      `<p>${text(`${prefix}.intro`)}</p>`,
      `<h2>${text(`${prefix}.offer_title`)}</h2>`,
      `<p>${text(`${prefix}.offer_body`)}</p>`,
      `<ul>${[1, 2, 3].map((i) => `<li>${text(`${prefix}.item_${i}`)}</li>`).join("")}</ul>`,
      `<h2>${text("site.funding.independence_title")}</h2>`,
      `<p>${text("site.funding.independence_body")}</p>`,
      `<h2>${text(`${prefix}.contact_title`)}</h2>`,
      `<p>${text(`${prefix}.contact_body`)}</p>`,
      contact
        ? `<p><a href="${escape(contact.href)}">${escape(contact.email)}</a></p>`
        : `<p>${text("site.funding.unavailable")}</p>`,
      `<p>${text("site.funding.email_note")}</p>`,
      `<p><a href="${escape(basePath)}/support">${text("site.funding.support.title")}</a> | <a href="${escape(basePath)}/sponsor">${text("site.funding.sponsor.title")}</a></p>`,
    ].join("\n"),
  }
}
