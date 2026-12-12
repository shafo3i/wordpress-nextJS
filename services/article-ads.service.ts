import "server-only"
import { getAdsSettings } from "./ads-settings.service"
import { resolvePublicAd } from "./ads.service"
import { escapeMediaHtml as escape, safeMediaUrl } from "@/lib/post-media"
import type { FrontEndThemeContext } from "@/lib/site-theme"

export async function renderArticleAds(
  content: string,
  {
    theme,
  }: {
    theme?: Pick<FrontEndThemeContext, "locale" | "defaultLocale" | "dict">
  } = {}
) {
  if (!content) return content
  try {
    const config = await getAdsSettings()
    if (!config.enabled || (!config.beforeAdId && !config.afterAdId))
      return content
    const locale = theme?.locale || theme?.defaultLocale || ""
    const render = async (id: string) => {
      if (!id) return ""
      const ad = await resolvePublicAd(id, locale)
      if (!ad) return ""
      const imageUrl = safeMediaUrl(ad.imageUrl)
      if (!imageUrl) return ""
      const targetUrl = safeMediaUrl(ad.targetUrl)
      const label = theme?.dict?.[`admin.ads.${ad.disclosure}`] || ""
      const image = `<img src="${escape(imageUrl)}" alt="${escape(ad.altText)}" loading="lazy" class="mx-auto block h-auto max-h-72 w-auto max-w-full object-contain" />`
      const linked = targetUrl
        ? `<a href="${escape(targetUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer">${image}</a>`
        : image
      const sponsor = ad.showSponsorName !== false ? escape(ad.sponsorName) : ""
      return `<aside data-ad-id="${escape(ad.id)}" class="not-prose my-6 text-center"><p class="mb-2 text-xs text-theme-muted">${escape(label)} ${sponsor}</p>${linked}</aside>`
    }
    const [before, after] = await Promise.all([
      render(config.beforeAdId),
      render(config.afterAdId === config.beforeAdId ? "" : config.afterAdId),
    ])
    return before + content + after
  } catch {
    console.error("Unable to render article ad placements")
    return content
  }
}
