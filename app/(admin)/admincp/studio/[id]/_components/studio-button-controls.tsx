import { StudioControlHelp } from "./studio-control-help"
import { useState } from "react"
import type { StudioDesign } from "@/db/schema/cms-studio-design"
import type { StudioInspectorProps } from "./studio-panel-types"

const inputClass = "w-full rounded border border-slate-300 bg-white px-2 py-1.5"

export function StudioButtonContentControls({
  selectedElement,
  onUpdateSettings,
  dict,
}: Pick<
  StudioInspectorProps,
  "selectedElement" | "onUpdateSettings" | "dict"
>) {
  const settings = selectedElement.settings
  const t = (key: string) => dict?.[`admin.studio.button.${key}`] || ""
  return (
    <div className="space-y-3">
      {(["buttonText", "buttonUrl", "buttonAriaLabel"] as const).map((key) => (
        <label key={key} className="block space-y-1">
          <span>{t(key)}</span>
          <input
            className={inputClass}
            maxLength={
              key === "buttonAriaLabel"
                ? 300
                : key === "buttonUrl"
                  ? 2000
                  : 100000
            }
            value={settings[key] || ""}
            onChange={(e) =>
              onUpdateSettings(selectedElement.id, { [key]: e.target.value })
            }
          />
        </label>
      ))}
      <StudioControlHelp dict={dict}>{t("link_help")}</StudioControlHelp>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={settings.linkTarget === "_blank"}
          onChange={(e) =>
            onUpdateSettings(selectedElement.id, {
              linkTarget: e.target.checked ? "_blank" : "_self",
            })
          }
        />
        {t("new_tab")}
      </label>
      {(["buttonNoFollow", "buttonSponsored"] as const).map((key) => (
        <label key={key} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings[key] ?? false}
            onChange={(e) =>
              onUpdateSettings(selectedElement.id, { [key]: e.target.checked })
            }
          />
          {t(key)}
        </label>
      ))}
      <label className="block space-y-1">
        <span>{t("preset")}</span>
        <select
          aria-label={t("preset")}
          className={inputClass}
          value={settings.buttonVariant || "primary"}
          onChange={(e) =>
            onUpdateSettings(selectedElement.id, {
              buttonVariant: e.target.value as typeof settings.buttonVariant,
            })
          }
        >
          {(["primary", "secondary", "outline", "dark"] as const).map(
            (value) => (
              <option key={value} value={value}>
                {dict?.[`admin.studio.control.${value}`] || ""}
              </option>
            )
          )}
        </select>
      </label>
      <label className="block space-y-1">
        <span>{t("size")}</span>
        <select
          aria-label={t("size")}
          className={inputClass}
          value={settings.buttonSize || "md"}
          onChange={(e) =>
            onUpdateSettings(selectedElement.id, {
              buttonSize: e.target.value as typeof settings.buttonSize,
            })
          }
        >
          {(["sm", "md", "lg"] as const).map((value) => (
            <option key={value} value={value}>
              {t(`size_${value}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span>{dict?.["admin.studio.field.alignment"] || ""}</span>
        <select
          aria-label={dict?.["admin.studio.field.alignment"] || ""}
          className={inputClass}
          value={settings.align || "start"}
          onChange={(e) =>
            onUpdateSettings(selectedElement.id, {
              align: e.target.value as typeof settings.align,
            })
          }
        >
          {(["start", "center", "end", "justify"] as const).map((value) => (
            <option key={value} value={value}>
              {dict?.[`admin.studio.design.${value}`] || ""}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

export function StudioButtonStyleControls({
  design,
  update,
  dict,
}: {
  design: StudioDesign
  update: (patch: Partial<StudioDesign>) => void
  dict?: Record<string, string>
}) {
  const [state, setState] = useState<"normal" | "hover" | "focus">("normal")
  const button = design.button || {}
  const t = (key: string) => dict?.[`admin.studio.button.${key}`] || ""
  const inherit = dict?.["admin.studio.design.inherit"] || ""
  const change = (patch: Partial<NonNullable<StudioDesign["button"]>>) =>
    update({ button: { ...button, ...patch } })
  return (
    <details className="space-y-3" open>
      <summary className="cursor-pointer font-semibold">
        {t("appearance")}
      </summary>
      <label className="block space-y-1">
        <span>{t("state")}</span>
        <select
          aria-label={t("state")}
          className={inputClass}
          value={state}
          onChange={(e) => setState(e.target.value as typeof state)}
        >
          {(["normal", "hover", "focus"] as const).map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </select>
      </label>
      {(state === "normal"
        ? (["background"] as const)
        : (["background", "color", "borderColor"] as const)
      ).map((property) => (
        <label key={property} className="block space-y-1">
          <span>{t(property)}</span>
          <input
            className={inputClass}
            value={
              (state === "normal"
                ? button.background
                : button[state]?.[property]) ?? ""
            }
            placeholder={inherit}
            onChange={(e) => {
              const value = e.target.value || undefined
              change(
                state === "normal"
                  ? { background: value }
                  : { [state]: { ...button[state], [property]: value } }
              )
            }}
          />
        </label>
      ))}
      <button
        type="button"
        className="text-blue-700 underline"
        onClick={() =>
          change(
            state === "normal"
              ? { background: undefined }
              : { [state]: undefined }
          )
        }
      >
        {t("reset_state")}
      </button>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend>{t("padding")}</legend>
        {(["top", "right", "bottom", "left"] as const).map((side) => (
          <label key={side} className="block space-y-1">
            <span>{t(`padding_${side}`)}</span>
            <input
              type="number"
              className={inputClass}
              min={0}
              max={120}
              value={button.padding?.[side] ?? ""}
              placeholder={inherit}
              onChange={(e) =>
                change({
                  padding: {
                    ...button.padding,
                    [side]:
                      e.target.value === ""
                        ? undefined
                        : Number(e.target.value),
                  },
                })
              }
            />
          </label>
        ))}
      </fieldset>
      <label className="block space-y-1">
        <span>{t("radius")}</span>
        <input
          type="number"
          className={inputClass}
          min={0}
          max={200}
          value={button.radius ?? ""}
          placeholder={inherit}
          onChange={(e) =>
            change({
              radius:
                e.target.value === "" ? undefined : Number(e.target.value),
            })
          }
        />
      </label>
      <label className="block space-y-1">
        <span>{t("width")}</span>
        <select
          aria-label={t("width")}
          className={inputClass}
          value={button.width || ""}
          onChange={(e) =>
            change({
              width: (e.target.value || undefined) as typeof button.width,
            })
          }
        >
          <option value="">{inherit}</option>
          <option value="auto">{t("auto")}</option>
          <option value="full">{t("full")}</option>
        </select>
      </label>
      <button
        type="button"
        className="text-blue-700 underline"
        onClick={() => update({ button: undefined })}
      >
        {t("reset_surface")}
      </button>
    </details>
  )
}
