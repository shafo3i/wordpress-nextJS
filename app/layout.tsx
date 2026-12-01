import type { Metadata } from "next"
import { BASE_FONT_STYLESHEETS } from "@/lib/customizer/fonts"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toast"
import { getSiteMetadata } from "@/services/settings.service"
import { getActiveFaviconUrl } from "@/lib/themes/customizer"
import TanStackProvider from "../components/providers/tanstack-provider"
import { headers, cookies } from "next/headers"
import { SiteAnalytics } from "@/components/site/site-analytics"
import { getPublicLanguageContext } from "@/lib/public-language"
import { getSeoSite } from "@/lib/seo/data"
import { ErrorPageProvider } from "@/components/site/error-page/context"
import { errorPageCopy } from "@/lib/error-page"
import { getTranslations } from "@/services/language.service"
import { siteSchema } from "@/lib/seo/site"
import { serializeJsonLd } from "@/lib/seo/urls"

export async function generateMetadata(): Promise<Metadata> {
  const [metadata, favicon] = await Promise.all([
    getSiteMetadata(),
    getActiveFaviconUrl(),
  ])
  return favicon ? { ...metadata, icons: { icon: favicon } } : metadata
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [site, requestHeaders, cookieStore] = await Promise.all([
    getSeoSite(),
    headers(),
    cookies(),
  ])
  const hint = requestHeaders.get("x-cms-pathname")?.startsWith("/admincp")
    ? cookieStore.get("admin_lang")?.value
    : requestHeaders.get("x-cms-locale")
  const publicLanguage = await getPublicLanguageContext()
  const language =
    site.languages.find((language) => language.code === hint) ||
    site.languages.find((language) => language.code === site.defaultLocale)
  const admin = requestHeaders.get("x-cms-pathname")?.startsWith("/admincp")
  const pathname = requestHeaders.get("x-cms-pathname") || "/"
  const homepage = pathname === "/" || site.languages.some(language => pathname === `/${language.code}` || pathname === `/${language.code}/`)
  const schema = homepage ? siteSchema(site) : null
  const errorLocale = admin ? language?.code || site.defaultLocale : publicLanguage.code
  const errorDirection = admin ? language?.direction === "rtl" ? "rtl" : "ltr" : publicLanguage.direction
  const errorDict = admin ? await getTranslations(errorLocale) : publicLanguage.dict
  return (
    <html
      lang={
        requestHeaders.get("x-cms-pathname")?.startsWith("/admincp")
          ? language?.code || site.defaultLocale
          : publicLanguage.code
      }
      dir={
        requestHeaders.get("x-cms-pathname")?.startsWith("/admincp")
          ? language?.direction === "rtl"
            ? "rtl"
            : "ltr"
          : publicLanguage.direction
      }
      suppressHydrationWarning
      className="antialiased font-sans"
    >
      <head>
        {BASE_FONT_STYLESHEETS.map(href => <link key={href} rel="stylesheet" href={href} precedence="fonts" />)}
      </head>
      <body>
        {schema && <script type="application/ld+json" nonce={requestHeaders.get("x-nonce") || undefined} dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />}
        <ErrorPageProvider value={{ locale: errorLocale, direction: errorDirection, home: errorLocale === site.defaultLocale ? "/" : `/${errorLocale}`, copy: errorPageCopy(errorLocale, errorDict) }}>
        <ThemeProvider nonce={requestHeaders.get("x-nonce") || undefined}>
          <TanStackProvider>{children}</TanStackProvider>
        </ThemeProvider>
        <Toaster />
        {!/^\/(?:admincp|cms-login|cms-admin|forgot-password|password-reset|magic-link|email-otp|verify-email|email-verified|verify-2fa)(?:\/|$)/.test(
          requestHeaders.get("x-cms-pathname") || "/"
        ) && <SiteAnalytics measurementId={site.options.google_analytics_id} nonce={requestHeaders.get("x-nonce") || undefined} />}
        </ErrorPageProvider>
      </body>
    </html>
  )
}
