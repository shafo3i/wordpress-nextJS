import type { PluginContext } from "@/lib/plugins/types"
import { addFilter } from "@/lib/plugins/hooks"
import { getPluginConfig } from "@/lib/plugins/config"
import { escapeMediaHtml as escape } from "@/lib/post-media"
export function init() {
  addFilter(
    "the_content",
    async (content: string, context?: PluginContext) => {
      const config = await getPluginConfig("ad-manager")
      if (
        !content ||
        !config.enabled ||
        (!config.beforeAdId && !config.afterAdId)
      )
        return content
      const { resolvePublicAd } = await import("@/services/ads.service")
      const locale =
        context?.theme?.locale || context?.theme?.defaultLocale || ""
      const render = async (id?: string) => {
        if (!id) return ""
        const ad = await resolvePublicAd(id, locale)
        if (!ad) return ""
        const label = context?.theme?.dict?.[`admin.ads.${ad.disclosure}`] || ""
        const image = `<img src="${escape(ad.imageUrl)}" alt="${escape(ad.altText)}" loading="lazy" class="max-h-72 w-full object-contain" />`
        const linked = ad.targetUrl
          ? `<a href="${escape(ad.targetUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer">${image}</a>`
          : image
        return `<aside data-ad-id="${escape(ad.id)}" class="wp-plugin-ad-manager not-prose my-6 text-center"><p class="text-xs text-theme-muted">${escape(label)} ${escape(ad.sponsorName)}</p>${linked}</aside>`
      }
      const [before, after] = await Promise.all([
        render(config.beforeAdId),
        render(config.afterAdId === config.beforeAdId ? "" : config.afterAdId),
      ])
      return before + content + after
    },
    15
  )
}
