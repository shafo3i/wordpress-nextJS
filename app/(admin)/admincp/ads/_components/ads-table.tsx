import Link from "next/link"
import type { AdRecord } from "@/db/schema/cms-ads"
import { AdsRemovalActions } from "./ads-removal-actions"
export function AdsTable({
  items,
  dict,
  timeZone,
  locale,
}: {
  items: AdRecord[]
  dict: Record<string, string>
  timeZone: string
  locale: string
}) {
  const date = (value: string) =>
    value ? new Date(value).toLocaleString(locale, { timeZone }) : "—"
  return (
    <div className="overflow-x-auto">
      <table className="w-full border border-[#c3c4c7] bg-white text-start text-[13px]">
        <thead className="bg-[#f6f7f7]">
          <tr>
            {["name", "sponsor", "status", "language", "starts", "ends"].map(
              (key) => (
                <th
                  key={key}
                  className="border-b border-[#c3c4c7] p-3 text-start font-semibold"
                >
                  {dict[`admin.ads.${key}`]}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {items.length ? (
            items.map((ad) => (
              <tr key={ad.id} className="border-b border-[#dcdcde]">
                <td className="p-3">
                  {ad.status === "trash" ? (
                    <strong>{ad.name}</strong>
                  ) : (
                    <Link
                      href={`/admincp/ads?edit=${ad.id}`}
                      className="font-semibold text-[#2271b1] underline"
                    >
                      {ad.name}
                    </Link>
                  )}
                  <AdsRemovalActions ad={ad} dict={dict} />
                </td>
                <td className="p-3">{ad.sponsorName}</td>
                <td className="p-3">{dict[`admin.ads.${ad.status}`]}</td>
                <td className="p-3">
                  {ad.languageCode === "all"
                    ? dict["admin.ads.all_languages"]
                    : ad.languageCode}
                </td>
                <td className="p-3">{date(ad.startsAt)}</td>
                <td className="p-3">{date(ad.endsAt)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="p-5">
                {dict["admin.ads.empty"]}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
