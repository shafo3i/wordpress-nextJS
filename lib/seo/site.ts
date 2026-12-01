import { localizedSiteOptions } from "@/lib/site-identity"
import { indexingAllowed } from "./metadata"
import { mediaUrl } from "./urls"

type Site = {
  base: string
  defaultLocale: string
  options: Record<string, string>
  languages: Array<{ code: string }>
  logo?: { url: string } | null
}

export function siteSchema(site: Site) {
  if (!indexingAllowed(site.options)) return null
  const identity = localizedSiteOptions(
    site.options,
    site.defaultLocale,
    site.defaultLocale
  )
  const alternateName = [
    ...new Set(
      site.languages.map(
        (language) =>
          localizedSiteOptions(site.options, language.code, site.defaultLocale)
            .blogname
      )
    ),
  ].filter((name) => name && name !== identity.blogname)
  const logo = mediaUrl(site.logo?.url || "", site.base)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${site.base}/#website`,
        url: site.base,
        name: identity.blogname,
        ...(alternateName.length ? { alternateName } : {}),
        inLanguage: site.languages.map((language) => language.code),
        publisher: { "@id": `${site.base}/#publisher` },
      },
      {
        "@type": "Organization",
        "@id": `${site.base}/#publisher`,
        url: site.base,
        name: identity.blogname,
        ...(logo ? { logo: { "@type": "ImageObject", url: logo } } : {}),
      },
    ],
  }
}
