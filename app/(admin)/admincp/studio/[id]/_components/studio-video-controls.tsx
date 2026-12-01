import { useState } from "react"
import { Video } from "lucide-react"
import { MediaSelectModal } from "@/components/admin/media-select-modal"
import {
  studioElementVideoSource,
  studioPlayerSource,
} from "@/lib/studio/media-player"
import { getSafeStudioUrl } from "@/lib/studio/urls"
import type { StudioInspectorProps } from "./studio-panel-types"
import chrome from "./studio-chrome.module.css"

export function StudioVideoControls({
  selectedElement,
  onUpdateSettings,
  dict,
}: Pick<
  StudioInspectorProps,
  "selectedElement" | "onUpdateSettings" | "dict"
>) {
  const [picker, setPicker] = useState<"video" | "image" | null>(null)
  const s = selectedElement.settings
  const youtube = selectedElement.widgetType === "youtube"
  const source = studioElementVideoSource(selectedElement.widgetType, s)
  const t = (key: string) => dict?.[`admin.studio.video.${key}`] || ""
  const poster = getSafeStudioUrl(s.videoPoster, true)
  return (
    <div>
      {!youtube && (
        <button
          type="button"
          className={chrome.mediaPicker}
          aria-label={t("select")}
          onClick={() => setPicker("video")}
        >
          <Video size={42} aria-hidden="true" strokeWidth={1} />
          <span>{t(s.videoUrl ? "change" : "select")}</span>
        </button>
      )}
      <label>
        <span>{dict?.["admin.studio.field.video_url"]}</span>
        <input
          type="text"
          inputMode="url"
          dir="ltr"
          spellCheck={false}
          maxLength={2000}
          value={s.videoUrl || ""}
          aria-invalid={Boolean(s.videoUrl && !source)}
          onChange={(event) =>
            onUpdateSettings(selectedElement.id, {
              videoUrl: event.target.value,
            })
          }
        />
      </label>
      {s.videoUrl && !source && (
        <p role="alert">{dict?.["admin.studio.media.invalid_source"]}</p>
      )}
      {s.videoUrl && (
        <button
          type="button"
          className={chrome.mediaRemove}
          onClick={() => onUpdateSettings(selectedElement.id, { videoUrl: "" })}
        >
          {t("remove")}
        </button>
      )}
      <label>
        <span>{t("ratio")}</span>
        <select
          aria-label={t("ratio")}
          value={s.aspectRatio || "16/9"}
          onChange={(event) =>
            onUpdateSettings(selectedElement.id, {
              aspectRatio: event.target.value as "16/9" | "4/3" | "1/1",
            })
          }
        >
          {(["16/9", "4/3", "1/1"] as const).map((ratio) => (
            <option key={ratio} value={ratio}>
              {ratio.replace("/", ":")}
            </option>
          ))}
        </select>
      </label>
      {youtube ? (
        <>
          {(["videoStart", "videoEnd"] as const).map((key) => (
            <label key={key}>
              <span>{t(key)}</span>
              <input
                type="number"
                min={0}
                max={604800}
                step={1}
                value={s[key] ?? ""}
                onChange={(event) =>
                  onUpdateSettings(selectedElement.id, {
                    [key]:
                      event.target.value === ""
                        ? undefined
                        : Math.max(
                            0,
                            Math.min(
                              604800,
                              Math.floor(Number(event.target.value))
                            )
                          ),
                  })
                }
              />
            </label>
          ))}
          {s.videoEnd !== undefined && s.videoEnd <= (s.videoStart ?? 0) && (
            <p role="alert">{t("invalid_range")}</p>
          )}
          {(
            [
              "videoMuted",
              "videoLoop",
              "videoControls",
              "videoCaptions",
            ] as const
          ).map((key) => (
            <label key={key} className={chrome.switchRow}>
              <span>{t(key)}</span>
              <input
                type="checkbox"
                role="switch"
                checked={s[key] ?? key === "videoControls"}
                onChange={(event) =>
                  onUpdateSettings(selectedElement.id, {
                    [key]: event.target.checked,
                  })
                }
              />
            </label>
          ))}
        </>
      ) : (
        <>
          <button
            type="button"
            className={chrome.mediaPicker}
            aria-label={t("poster")}
            onClick={() => setPicker("image")}
          >
            {poster ? (
              <img src={poster} alt="" />
            ) : (
              <Video size={32} aria-hidden="true" strokeWidth={1} />
            )}
            <span>{t("poster")}</span>
          </button>
          {s.videoPoster && (
            <button
              type="button"
              className={chrome.mediaRemove}
              onClick={() =>
                onUpdateSettings(selectedElement.id, { videoPoster: "" })
              }
            >
              {t("remove_poster")}
            </button>
          )}
        </>
      )}
      {picker && (
        <MediaSelectModal
          isOpen
          mediaType={picker}
          dict={dict}
          onClose={() => setPicker(null)}
          onSelect={(item) => {
            if (picker === "video") {
              const value = studioPlayerSource("video_player", item.url)
              if (!item.mimeType.startsWith("video/") || !value) return
              onUpdateSettings(selectedElement.id, { videoUrl: value })
            } else {
              const value = getSafeStudioUrl(item.url, true)
              if (!item.mimeType.startsWith("image/") || !value) return
              onUpdateSettings(selectedElement.id, { videoPoster: value })
            }
            setPicker(null)
          }}
        />
      )}
    </div>
  )
}
