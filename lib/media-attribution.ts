import {
  mediaAttributionsSchema,
  type MediaAttributions,
} from "@/db/schema/cms-media-details"

export function parseMediaAttributions(
  value?: string | null
): MediaAttributions {
  try {
    const parsed = mediaAttributionsSchema.safeParse(JSON.parse(value || "{}"))
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

/** Untranslated attachment text belongs to the site's default language only. */
export function resolveMediaAttribution(
  media: {
    credit?: string
    caption?: string
    attributions?: MediaAttributions
  },
  locale?: string,
  defaultLocale?: string
) {
  const localized = locale ? media.attributions?.[locale] : undefined
  if (localized) return localized
  return locale && locale === defaultLocale
    ? { credit: media.credit || "", caption: media.caption || "" }
    : { credit: "", caption: "" }
}

