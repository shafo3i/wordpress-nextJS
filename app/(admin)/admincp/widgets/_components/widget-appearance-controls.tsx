"use client"
import type { WidgetAdminFormProps } from "@/widgets/types"
import type { WidgetAppearance } from "@/db/schema/cms-widget-appearance"

export function WidgetAppearanceControls({
  item,
  onChange,
  dict,
}: WidgetAdminFormProps) {
  const value = item.appearance || {}
  const t = (key: string) => dict?.[`admin.widgets.appearance.${key}`] || ""
  const update = (patch: Partial<WidgetAppearance>) =>
    onChange({ appearance: { ...value, ...patch } })
  const input =
    "h-[30px] w-full rounded-[3px] border border-[#8c8f94] bg-white px-2 text-[13px] text-[#2c3338]"
  const select = (
    key: "hoverStyle" | "borderStyle" | "titleDivider" | "postDividers",
    options: string[]
  ) => (
    <label className="block space-y-1" key={key}>
      <span>{t(key)}</span>
      <select
        className={input}
        value={value[key] === undefined ? "" : String(value[key])}
        onChange={(event) =>
          update({
            [key]:
              event.target.value === ""
                ? undefined
                : ["titleDivider", "postDividers"].includes(key)
                  ? event.target.value === "true"
                  : event.target.value,
          })
        }
      >
        <option value="">{t("default")}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {t(option)}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <details className="border-t border-[#dcdcde] pt-3">
      <summary className="cursor-pointer font-semibold">{t("title")}</summary>
      <div className="grid gap-3 pt-3 sm:grid-cols-2">
        {(
          [
            "background",
            "textColor",
            "titleColor",
            "linkColor",
            "hoverColor",
            "borderColor",
            "dividerColor",
          ] as const
        ).map((key) => (
          <label className="block space-y-1" key={key}>
            <span>{t(key)}</span>
            <input
              className={input}
              value={value[key] || ""}
              placeholder={t("default")}
              maxLength={120}
              onChange={(event) =>
                update({ [key]: event.target.value || undefined })
              }
            />
          </label>
        ))}
        {select("hoverStyle", [
          "none",
          "underline",
          "color",
          "underline-color",
        ])}
        {select("borderStyle", ["none", "solid", "dashed", "dotted"])}
        {(
          [
            "borderTop",
            "borderRight",
            "borderBottom",
            "borderLeft",
            "radius",
          ] as const
        ).map((key) => (
          <label className="block space-y-1" key={key}>
            <span>{t(key)}</span>
            <input
              className={input}
              type="number"
              min={0}
              max={key === "radius" ? 200 : 20}
              value={value[key] ?? ""}
              placeholder={t("default")}
              onChange={(event) =>
                update({
                  [key]:
                    event.target.value === ""
                      ? undefined
                      : Number(event.target.value),
                })
              }
            />
          </label>
        ))}
        {select("titleDivider", ["true", "false"])}
        {select("postDividers", ["true", "false"])}
      </div>
      <button
        className="mt-3 text-[#2271b1] underline"
        type="button"
        onClick={() => onChange({ appearance: undefined })}
      >
        {t("reset")}
      </button>
    </details>
  )
}
