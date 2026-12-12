import type { PublicAd } from "@/db/schema/cms-ads"
import { safeMediaUrl } from "@/lib/post-media"

export function AdBanner({
  ad,
  dict,
}: {
  ad: PublicAd
  dict: Record<string, string>
}) {
  const imageUrl = safeMediaUrl(ad.imageUrl)
  const targetUrl = safeMediaUrl(ad.targetUrl)
  if (!imageUrl) return null
  const image = (
    // Ads use their natural dimensions rather than a generic article image ratio.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt={ad.altText}
      className="mx-auto block h-auto max-h-72 w-auto max-w-full object-contain"
      loading="lazy"
    />
  )
  return (
    <aside
      data-ad-id={ad.id}
      aria-label={dict[`admin.ads.${ad.disclosure}`]}
      className="w-full overflow-hidden text-center"
    >
      <div className="mb-2 flex flex-wrap justify-center gap-2 text-xs text-theme-muted">
        <span>{dict[`admin.ads.${ad.disclosure}`]}</span>
        {ad.showSponsorName !== false && ad.sponsorName && (
          <span>{ad.sponsorName}</span>
        )}
      </div>
      {targetUrl ? (
        <a
          href={targetUrl}
          target="_blank"
          rel="sponsored nofollow noopener noreferrer"
          className="block"
        >
          {image}
        </a>
      ) : (
        image
      )}
    </aside>
  )
}
