"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  adCreativeSchema,
  type AdCreative,
  type AdRecord,
} from "@/db/schema/cms-ads"
import { MediaSelectModal } from "@/components/admin/media-select-modal"
import { AdBanner } from "@/components/site/ad-banner"
import { saveAdAction } from "../action"
import { AdsRemovalActions } from "./ads-removal-actions"

export function AdsForm({
  item,
  languages,
  dict,
  initialSaved = false,
}: {
  item?: AdRecord | null
  languages: { code: string; name: string }[]
  dict: Record<string, string>
  initialSaved?: boolean
}) {
  const router = useRouter()
  const [ad, setAd] = useState<AdCreative>(
    item
      ? adCreativeSchema.strip().parse(item)
      : {
          name: "",
          sponsorName: "",
          imageId: "",
          imageUrl: "",
          altText: "",
          targetUrl: "",
          languageCode: "all",
          disclosure: "sponsored",
          status: "paused",
          startsAt: "",
          endsAt: "",
        }
  )
  const [busy, setBusy] = useState(false)
  const [picker, setPicker] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(initialSaved)
  const update = <K extends keyof AdCreative>(key: K, value: AdCreative[K]) => {
    setSaved(false)
    setAd((current) => ({ ...current, [key]: value }))
  }
  const input =
    "mt-1 h-[30px] w-full border border-[#8c8f94] bg-white px-2 text-[13px]"
  return (
    <section className="my-4 border border-[#c3c4c7] bg-white p-5">
      <h2 className="mb-4 text-lg font-semibold">
        {dict[item ? "admin.ads.edit" : "admin.ads.add"]}
      </h2>
      {saved && (
        <p
          role="status"
          className="mb-4 border-s-4 border-[#00a32a] bg-[#f0f6f0] p-3 text-[13px] text-[#1d2327]"
        >
          {dict["admin.ads.ad_saved"]}
        </p>
      )}
      <form
        aria-busy={busy}
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          setError("")
          setSaved(false)
          try {
            const result = await saveAdAction({
              id: item?.id,
              version: item?.version || 0,
              ad,
            })
            if (result.item) {
              setSaved(true)
              router.replace(
                `/admincp/ads?edit=${result.item.id}&saved=${result.item.version}`
              )
            } else setError(result.error || "admin.ads.error")
          } catch {
            setError("admin.ads.error")
          } finally {
            setBusy(false)
          }
        }}
      >
        <fieldset disabled={busy} className="grid gap-4 md:grid-cols-2">
          {["name", "sponsorName", "altText", "targetUrl"].map((key) => (
            <label key={key} className="text-[13px] font-medium">
              {dict[`admin.ads.${key}`]}
              <input
                className={input}
                required={["name", "altText"].includes(key)}
                maxLength={
                  key === "altText" ? 1000 : key === "targetUrl" ? 2048 : 200
                }
                value={
                  ad[key as "name" | "sponsorName" | "altText" | "targetUrl"]
                }
                onChange={(event) =>
                  update(
                    key as "name" | "sponsorName" | "altText" | "targetUrl",
                    event.target.value
                  )
                }
              />
            </label>
          ))}
          <label className="flex items-center gap-2 text-[13px] md:col-span-2">
            <input
              type="checkbox"
              checked={ad.showSponsorName !== false}
              onChange={(event) =>
                update("showSponsorName", event.target.checked)
              }
            />
            {dict["admin.ads.showSponsorName"]}
          </label>
          <label className="text-[13px]">
            {dict["admin.ads.language"]}
            <select
              className={input}
              value={ad.languageCode}
              onChange={(event) => update("languageCode", event.target.value)}
            >
              <option value="all">{dict["admin.ads.all_languages"]}</option>
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[13px]">
            {dict["admin.ads.status"]}
            <select
              aria-label={dict["admin.ads.status"]}
              className={input}
              value={ad.status}
              onChange={(event) =>
                update("status", event.target.value as AdCreative["status"])
              }
            >
              {["paused", "active", "archived"].map((status) => (
                <option key={status} value={status}>
                  {dict[`admin.ads.${status}`]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[13px]">
            {dict["admin.ads.disclosure"]}
            <select
              className={input}
              value={ad.disclosure}
              onChange={(event) =>
                update(
                  "disclosure",
                  event.target.value as AdCreative["disclosure"]
                )
              }
            >
              {["sponsored", "advertisement"].map((value) => (
                <option key={value} value={value}>
                  {dict[`admin.ads.${value}`]}
                </option>
              ))}
            </select>
          </label>
          {["startsAt", "endsAt"].map((key) => (
            <label key={key} className="text-[13px]">
              {dict[`admin.ads.${key}`]}
              <input
                type="datetime-local"
                className={input}
                value={ad[key as "startsAt" | "endsAt"].slice(0, 16)}
                onChange={(event) =>
                  update(
                    key as "startsAt" | "endsAt",
                    event.target.value
                      ? new Date(`${event.target.value}:00Z`).toISOString()
                      : ""
                  )
                }
              />
            </label>
          ))}
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setPicker(true)}
              className="h-[30px] border border-[#2271b1] px-3 text-[13px] text-[#2271b1]"
            >
              {dict["admin.ads.choose_image"]}
            </button>
            {ad.imageUrl && (
              <div className="mt-4 max-w-xl">
                <AdBanner
                  ad={{ ...ad, id: item?.id || "preview" }}
                  dict={dict}
                />
              </div>
            )}
          </div>
          {error && (
            <p role="alert" className="text-[#b32d2e] md:col-span-2">
              {dict[error]}
            </p>
          )}
          <div>
            <button className="h-[30px] border border-[#2271b1] bg-[#2271b1] px-3 text-[13px] text-white">
              {dict[busy ? "admin.ads.saving" : "admin.ads.save"]}
            </button>
            <Link
              href="/admincp/ads"
              className="ms-4 text-[13px] text-[#2271b1]"
            >
              {dict["common.cancel"]}
            </Link>
          </div>
        </fieldset>
      </form>
      {item && <AdsRemovalActions ad={item} dict={dict} />}
      <MediaSelectModal
        isOpen={picker}
        onClose={() => setPicker(false)}
        onSelect={(media) => {
          setSaved(false)
          setAd((current) => ({
            ...current,
            imageId: String(media.id),
            imageUrl: media.url,
            altText: current.altText || media.altText || media.title,
          }))
        }}
        dict={dict}
      />
    </section>
  )
}
