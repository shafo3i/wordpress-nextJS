import { useState } from "react"
import { ImageIcon } from "lucide-react"
import { MediaSelectModal } from "@/components/admin/media-select-modal"
import { getSafeStudioUrl } from "@/lib/studio/urls"
import type { StudioInspectorProps } from "./studio-panel-types"
import chrome from "./studio-chrome.module.css"

export function StudioImageControls({
  selectedElement,
  onUpdateSettings,
  dict,
}: Pick<
  StudioInspectorProps,
  "selectedElement" | "onUpdateSettings" | "dict"
>) {
  const [open, setOpen] = useState(false)
  const settings = selectedElement.settings
  const src = getSafeStudioUrl(settings.imageUrl, true)
  const t = (key: string) => dict?.[`admin.studio.image.${key}`] || ""
  return (
    <div>
      <button
        type="button"
        className={chrome.mediaPicker}
        onClick={() => setOpen(true)}
        aria-label={t("select")}
      >
        {src ? (
          <img src={src} alt="" />
        ) : (
          <ImageIcon aria-hidden="true" size={42} strokeWidth={1} />
        )}
        <span>{t(src ? "change" : "select")}</span>
      </button>
      {settings.imageUrl && (
        <button
          type="button"
          className={chrome.mediaRemove}
          onClick={() =>
            onUpdateSettings(selectedElement.id, { imageUrl: "", imageAlt: "" })
          }
        >
          {t("remove")}
        </button>
      )}
      <details>
        <summary>{dict?.["admin.studio.field.image_url"]}</summary>
        <input
          aria-label={dict?.["admin.studio.field.image_url"]}
          type="text"
          inputMode="url"
          dir="ltr"
          spellCheck={false}
          maxLength={2000}
          value={settings.imageUrl || ""}
          aria-invalid={Boolean(settings.imageUrl && !src)}
          onChange={(event) =>
            onUpdateSettings(selectedElement.id, {
              imageUrl: event.target.value,
            })
          }
        />
      </details>
      <label>
        <span>{t("alt")}</span>
        <input
          type="text"
          maxLength={100000}
          value={settings.imageAlt || ""}
          onChange={(event) =>
            onUpdateSettings(selectedElement.id, {
              imageAlt: event.target.value,
            })
          }
        />
      </label>
      <label>
        <span>{dict?.["admin.studio.field.height"]}</span>
        <input
          type="number"
          min={1}
          max={2000}
          placeholder={t("natural")}
          value={settings.imageHeight ?? ""}
          onChange={(event) =>
            onUpdateSettings(selectedElement.id, {
              imageHeight:
                event.target.value === ""
                  ? undefined
                  : Math.max(1, Math.min(2000, Number(event.target.value))),
            })
          }
        />
      </label>
      <label>
        <span>{t("fit")}</span>
        <select
          aria-label={t("fit")}
          value={settings.objectFit || "cover"}
          onChange={(event) =>
            onUpdateSettings(selectedElement.id, {
              objectFit: event.target.value as "cover" | "contain" | "fill",
            })
          }
        >
          {(["cover", "contain", "fill"] as const).map((fit) => (
            <option key={fit} value={fit}>
              {t(fit)}
            </option>
          ))}
        </select>
      </label>
      {open && (
        <MediaSelectModal
          isOpen
          onClose={() => setOpen(false)}
          mediaType="image"
          dict={dict}
          onSelect={(item) => {
            const url = getSafeStudioUrl(item.url, true)
            if (!item.mimeType.startsWith("image/") || !url) return
            onUpdateSettings(selectedElement.id, {
              imageUrl: url,
              imageAlt: item.altText || "",
            })
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
