import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { getPublicLanguageContext } from "@/lib/public-language"
import { getFrontEndThemeContext } from "@/lib/site-theme"
import { getOption } from "@/services/settings.service"
import { getAllWidgetAreas } from "@/lib/widgets/db"
import { ThemeDynamicStyles } from "@/components/site/theme-dynamic-styles"
import { SiteHeader } from "@/components/site/header/site-header"
import { SiteFooter } from "@/components/site/footer/site-footer"
import { localizePath } from "@/components/site/utils"
import { FundingContent, type FundingKind } from "./funding-content"

async function fundingLanguage(kind: FundingKind, locale?: string) {
  const language = await getPublicLanguageContext(locale)
  if (locale && !language.languages.some(item => item.code === locale)) notFound()
  if (locale === language.defaultCode) redirect(`/${kind}`)
  return language
}

export async function fundingMetadata(kind: FundingKind, locale?: string): Promise<Metadata> {
  const { dict, code, defaultCode, languages } = await fundingLanguage(kind, locale)
  return { title: dict[`site.funding.${kind}.title`], description: dict[`site.funding.${kind}.intro`],
    alternates: { canonical: localizePath(`/${kind}`, code, defaultCode),
      languages: Object.fromEntries(languages.map(language => [language.code, localizePath(`/${kind}`, language.code, defaultCode)])) } }
}

export async function FundingPage({ kind, locale }: { kind: FundingKind; locale?: string }) {
  const { dict, code, defaultCode } = await fundingLanguage(kind, locale)
  const path = localizePath(`/${kind}`, code, defaultCode)
  const [theme, email, areas] = await Promise.all([
    getFrontEndThemeContext({ locale: code, currentPath: path }),
    getOption("sponsorship_contact_email"), getAllWidgetAreas(),
  ])
  if (theme.languages) theme.languages = theme.languages.map(language => ({ ...language, url: localizePath(`/${kind}`, language.code, defaultCode) }))
  const footerWidgets = Object.fromEntries([1, 2, 3, 4].map(column => [`col${column}`, areas.find(area => area.id === `footer_${column}`)?.items || []]))
  return <div dir={theme.direction} lang={code} className="min-h-screen bg-theme-bg text-theme-text">
    {theme.mods && <ThemeDynamicStyles mods={theme.mods} themeSlug={theme.themeSlug} />}
    <SiteHeader theme={theme} />
    <FundingContent kind={kind} dict={dict} email={email} supportUrl={localizePath("/support", code, defaultCode)} sponsorUrl={localizePath("/sponsor", code, defaultCode)} />
    <SiteFooter theme={theme} footerWidgets={footerWidgets} />
  </div>
}
