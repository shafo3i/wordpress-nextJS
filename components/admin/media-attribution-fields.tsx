"use client"
import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { fetchMediaAttributionLanguagesAction } from "@/app/(admin)/admincp/media/actions"
import type { MediaAttributions } from "@/db/schema/cms-media-details"
import { resolveMediaAttribution } from "@/lib/media-attribution"

export function MediaAttributionFields({
  credit,
  caption,
  attributions,
  onChange,
  onBlur,
  dict,
}: {
  credit?: string
  caption?: string
  attributions: MediaAttributions
  onChange: (value: MediaAttributions) => void
  onBlur?: () => void
  dict: Record<string, string>
}) {
  const [selected, setSelected] = useState("")
  const query = useQuery({
    queryKey: ["media-attribution-languages"],
    queryFn: fetchMediaAttributionLanguagesAction,
    staleTime: 30000,
  })
  if (query.isError)
    return <p role="alert">{dict["admin.media.details_load_failed"]}</p>
  if (!query.data)
    return <p role="status">{dict["admin.media.details_loading"]}</p>
  const locale = selected || query.data.defaultLocale
  const language = query.data.languages.find(
    (language) => language.code === locale
  )
  const value = resolveMediaAttribution(
    { credit, caption, attributions },
    locale,
    query.data.defaultLocale
  )
  const update = (key: "credit" | "caption", text: string) =>
    onChange({ ...attributions, [locale]: { ...value, [key]: text } })
  const input =
    "mt-1 h-[30px] w-full border border-[#8c8f94] bg-white px-2 font-normal"
  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold">
        {dict["admin.media.attribution_language"]}
        <select
          aria-label={dict["admin.media.attribution_language"]}
          className={input}
          value={locale}
          onChange={(event) => setSelected(event.target.value)}
        >
          {query.data.languages.map((language) => (
            <option key={language.code} value={language.code}>
              {language.name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-[#646970]">
        {dict["admin.media.attribution_language_help"]}
      </p>
      <label className="block text-xs font-semibold">
        {dict["admin.media.credit"]}
        <input
          aria-label={dict["admin.media.credit"]}
          className={input}
          dir={language?.direction}
          value={value.credit}
          maxLength={1000}
          onChange={(event) => update("credit", event.target.value)}
          onBlur={onBlur}
        />
      </label>
      <label className="block text-xs font-semibold">
        {dict["admin.media.caption"]}
        <textarea
          aria-label={dict["admin.media.caption"]}
          className="mt-1 w-full border border-[#8c8f94] bg-white p-2 font-normal"
          rows={3}
          dir={language?.direction}
          value={value.caption}
          maxLength={20000}
          onChange={(event) => update("caption", event.target.value)}
          onBlur={onBlur}
        />
      </label>
    </div>
  )
}
