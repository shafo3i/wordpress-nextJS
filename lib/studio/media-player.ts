import type { StudioElementSettings } from "./types"
import { featuredVideoUrl } from "@/lib/featured-video"
import { safeMediaUrl } from "@/lib/post-media"

/** Pure validation; no remote fetching or user-supplied embed markup. */
export function studioPlayerSource(
  type: string,
  value: unknown
): string | null {
  if (typeof value !== "string" || value.length > 2000) return null
  const source =
    type === "video_player"
      ? featuredVideoUrl(value)
      : safeMediaUrl(value.trim())
  if (!source || (!source.startsWith("/") && !source.startsWith("https://")))
    return null
  if (type === "video_player") return source
  return source &&
    /\.(?:mp3|m4a|aac|wav|ogg|oga|opus|flac)(?:[?#]|$)/i.test(source)
    ? source
    : null
}

/** Element videos reuse the block's trusted source policy; arbitrary frame URLs are never rendered. */
export function studioElementVideoSource(
  type: string,
  settings: StudioElementSettings
): string | null {
  const source = studioPlayerSource("video_player", settings.videoUrl)
  if (!source) return null
  const youtube =
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})(?:\?|$)/.exec(
      source
    )
  if (type === "youtube" && !youtube) return null
  if (!youtube) return source
  const url = new URL(source)
  for (const [field, param] of [
    ["videoStart", "start"],
    ["videoEnd", "end"],
  ] as const) {
    const value = settings[field]
    if (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 604800
    ) {
      if (field === "videoEnd" && value <= (settings.videoStart ?? 0)) continue
      url.searchParams.set(param, String(value))
    }
  }
  if (settings.videoLoop) {
    url.searchParams.set("loop", "1")
    url.searchParams.set("playlist", youtube[1])
  }
  if (settings.videoMuted) url.searchParams.set("mute", "1")
  if (settings.videoControls === false) url.searchParams.set("controls", "0")
  if (settings.videoCaptions) url.searchParams.set("cc_load_policy", "1")
  return url.href
}
