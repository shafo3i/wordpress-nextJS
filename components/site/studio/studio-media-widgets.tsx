import { studioElementVideoSource } from "@/lib/studio/media-player"
import { videoEmbedUrl, safeMediaUrl } from "@/lib/post-media"
import { featuredVideoThumbnail } from "@/lib/featured-video"
import { LocalVideoPlayer } from "@/components/site/video-player"
import mediaStyles from "./studio-media.module.css"
import { getSafeStudioUrl } from "@/lib/studio/urls"

import { Star } from "lucide-react"

import type { StudioWidgetProps } from "./studio-widget-types"

export function StudioMediaWidgets({
  element: el,
  isEditor = false,
  dict,
}: StudioWidgetProps) {
  const s = el.settings
  const alignClass =
    s.align === "center"
      ? "text-center"
      : s.align === "end"
        ? "text-end"
        : s.align === "justify"
          ? "text-justify"
          : "text-start"

  switch (el.widgetType) {
    case "youtube":
    case "video": {
      const source = studioElementVideoSource(el.widgetType, s)
      if (!source) return null
      const title = dict?.["admin.studio.el.video"] || ""
      return (
        <div
          className={mediaStyles.frame}
          style={{
            aspectRatio: s.aspectRatio || "16/9",
            borderRadius:
              s.borderRadius !== undefined ? `${s.borderRadius}px` : "8px",
          }}
        >
          {videoEmbedUrl(source) ? (
            <iframe
              src={source}
              title={title}
              loading="lazy"
              allow="fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              sandbox="allow-scripts allow-same-origin allow-presentation"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <LocalVideoPlayer
              key={source}
              url={source}
              poster={
                safeMediaUrl(s.videoPoster || "") ||
                featuredVideoThumbnail(source) ||
                undefined
              }
              title={title}
              dict={dict || {}}
            />
          )}
        </div>
      )
    }

    case "google_maps": {
      if (!s.mapAddress) return null
      const address = encodeURIComponent(s.mapAddress)
      const zoom = s.mapZoom ?? 12
      return (
        <div
          style={{
            height: `${s.imageHeight || 320}px`,
            borderRadius:
              s.borderRadius !== undefined ? `${s.borderRadius}px` : "8px",
          }}
          className="relative w-full overflow-hidden border border-theme-border bg-slate-100"
        >
          <iframe
            title={dict?.["admin.studio.el.google_maps"]}
            src={`https://maps.google.com/maps?q=${address}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`}
            className="h-full w-full border-0"
            loading="lazy"
          />
        </div>
      )
    }

    case "icon": {
      const size = s.iconSize || 40
      return (
        <div
          className={`flex w-full ${
            s.align === "center"
              ? "justify-center"
              : s.align === "end"
                ? "justify-end"
                : "justify-start"
          }`}
        >
          <div
            style={{ color: s.textColor || "#2563eb" }}
            className="inline-flex items-center justify-center rounded-full bg-blue-500/10 p-3"
          >
            <Star style={{ width: size, height: size }} />
          </div>
        </div>
      )
    }

    case "image_box": {
      const src = getSafeStudioUrl(s.imageUrl, true)
      if (!src) return null
      const title =
        s.text ||
        (isEditor ? dict?.["admin.studio.placeholder.heading"] : "") ||
        ""
      const desc =
        s.subText ||
        (isEditor ? dict?.["admin.studio.placeholder.paragraph"] : "") ||
        ""
      return (
        <div
          className={`space-y-3 overflow-hidden rounded-xl border border-theme-border bg-theme-surface p-5 ${alignClass}`}
        >
          <img
            src={src}
            alt={title}
            className="h-48 w-full rounded-lg object-cover"
          />
          <h3 className="text-lg font-bold text-theme-heading">{title}</h3>
          <p className="text-sm leading-relaxed text-theme-muted">{desc}</p>
        </div>
      )
    }

    case "icon_box": {
      const title =
        s.text ||
        (isEditor ? dict?.["admin.studio.placeholder.heading"] : "") ||
        ""
      const desc =
        s.subText ||
        (isEditor ? dict?.["admin.studio.placeholder.paragraph"] : "") ||
        ""
      return (
        <div
          className={`space-y-3 rounded-xl border border-theme-border bg-theme-surface p-6 ${alignClass}`}
        >
          <div
            className={`inline-flex size-12 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600`}
            style={{ color: s.textColor || undefined }}
          >
            <Star className="size-6" />
          </div>
          <h3 className="text-lg font-bold text-theme-heading">{title}</h3>
          <p className="text-sm leading-relaxed text-theme-muted">{desc}</p>
        </div>
      )
    }

    case "image_carousel":
    case "basic_gallery": {
      const imgs = (s.galleryImages || [])
        .map((url) => getSafeStudioUrl(url, true))
        .filter(Boolean)
      const cols = s.gridColumns || 3
      return (
        <div
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          }}
          className="grid w-full gap-3"
        >
          {imgs.map((url, idx) => (
            <div
              key={idx}
              className="aspect-4/3 overflow-hidden rounded-lg border border-theme-border bg-slate-100"
            >
              <img src={url} alt="" className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
      )
    }
    default:
      return null
  }
}
