import type { AdCreative, AdRecord, PublicAd } from "@/db/schema/cms-ads"

export function eligibleAd(
  ad: AdCreative,
  locale: string,
  now = new Date()
): boolean {
  return (
    ad.status === "active" &&
    (ad.languageCode === "all" || ad.languageCode === locale) &&
    (!ad.startsAt || Date.parse(ad.startsAt) <= now.getTime()) &&
    (!ad.endsAt || now.getTime() < Date.parse(ad.endsAt))
  )
}
export function publicAd(ad: AdRecord): PublicAd {
  const {
    id,
    sponsorName,
    showSponsorName,
    imageUrl,
    altText,
    targetUrl,
    disclosure,
    endsAt,
  } = ad
  return {
    id,
    sponsorName,
    showSponsorName,
    imageUrl,
    altText,
    targetUrl,
    disclosure,
    endsAt,
  }
}
