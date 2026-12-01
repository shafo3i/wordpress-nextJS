import { StudioControlHelp } from "./studio-control-help"
import { useState } from "react"
import type { StudioDesign } from "@/db/schema/cms-studio-design"

type Borders = NonNullable<StudioDesign["borders"]>
type Target = keyof Borders
type Border = NonNullable<Borders[Target]>

export function StudioBorderControls({
  design,
  update,
  dict,
  editorial,
  image,
  columns,
  button = false,
}: {
  design: StudioDesign
  update: (patch: Partial<StudioDesign>) => void
  dict?: Record<string, string>
  editorial: boolean
  image: boolean
  columns: boolean
  button?: boolean
}) {
  const [target, setTarget] = useState<Target>(button ? "button" : "wrapper")
  const [linked, setLinked] = useState(false)
  const targets: Target[] = [
    "wrapper",
    ...(button ? (["button"] as Target[]) : []),
    ...(editorial
      ? (["card", "postDivider", "sectionHeading"] as Target[])
      : []),
    ...(columns ? (["columnDivider"] as Target[]) : []),
    ...(image || editorial ? (["image"] as Target[]) : []),
  ]
  const active = targets.includes(target) ? target : "wrapper"
  const border = design.borders?.[active] || {}
  const t = (key: string) => dict?.[`admin.studio.design.border.${key}`] || ""
  const inherit = dict?.["admin.studio.design.inherit"] || ""
  const input = "w-full rounded border border-slate-300 bg-white px-2 py-1.5"
  const change = (patch: Partial<Border>) =>
    update({
      borders: { ...design.borders, [active]: { ...border, ...patch } },
    })
  return (
    <details className="space-y-3">
      <summary className="cursor-pointer font-semibold">{t("title")}</summary>
      <label className="block space-y-1">
        <span>{t("target")}</span>
        <select
          aria-label={t("target")}
          className={input}
          value={active}
          onChange={(e) => setTarget(e.target.value as Target)}
        >
          {targets.map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </select>
      </label>
      <StudioControlHelp dict={dict}>{t("help")}</StudioControlHelp>
      <label className="block space-y-1">
        <span>{t("style")}</span>
        <select
          aria-label={t("style")}
          className={input}
          value={border.style || ""}
          onChange={(e) =>
            change({ style: (e.target.value || undefined) as Border["style"] })
          }
        >
          <option value="">{inherit}</option>
          {(["none", "solid", "dashed", "dotted"] as const).map((value) => (
            <option key={value} value={value}>
              {dict?.[`admin.studio.design.${value}`] || ""}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span>{t("color")}</span>
        <input
          className={input}
          value={border.color ?? ""}
          placeholder={inherit}
          onChange={(e) => change({ color: e.target.value || undefined })}
        />
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={linked}
          onChange={(e) => setLinked(e.target.checked)}
        />
        {t("linked")}
      </label>
      <div className="grid grid-cols-2 gap-2">
        {(["top", "right", "bottom", "left"] as const).map((side) => (
          <label key={side} className="block space-y-1">
            <span>{t(side)}</span>
            <input
              className={input}
              type="number"
              min={0}
              max={20}
              value={border.widths?.[side] ?? ""}
              placeholder={inherit}
              onChange={(e) => {
                const value =
                  e.target.value === "" ? undefined : Number(e.target.value)
                change({
                  widths: linked
                    ? { top: value, right: value, bottom: value, left: value }
                    : { ...border.widths, [side]: value },
                })
              }}
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        className="text-blue-700 underline"
        onClick={() =>
          update({ borders: { ...design.borders, [active]: undefined } })
        }
      >
        {t("reset")}
      </button>
    </details>
  )
}
