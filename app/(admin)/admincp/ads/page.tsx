import Link from "next/link"
import { notFound } from "next/navigation"
import {
  AdminShell,
  getAdminLanguageContext,
} from "@/components/admin/admin-shell"
import { verifyPluginAdministrator } from "@/lib/plugins/authorization"
import { getAdsQuery, getAdQuery } from "./query"
import { adIdSchema, adListSchema } from "@/db/schema/cms-ads"
import { getOption } from "@/services/settings.service"
import { AdsFilter } from "./_components/ads-filter"
import { AdsPagination } from "./_components/ads-pagination"
import { AdsTable } from "./_components/ads-table"
import { AdsForm } from "./_components/ads-form"

export const dynamic = "force-dynamic"
export default async function AdsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  await verifyPluginAdministrator()
  const params = await searchParams
  const input = adListSchema.safeParse({
    search: params.search || "",
    language: params.language || "all",
    status: params.status || "all",
    page: params.page || "1",
  })
  if (
    !input.success ||
    (params.edit &&
      params.edit !== "new" &&
      !adIdSchema.safeParse(params.edit).success)
  )
    notFound()
  const [context, data, timeZone, selected] = await Promise.all([
    getAdminLanguageContext(),
    getAdsQuery(input.data),
    getOption("timezone_string", "UTC"),
    params.edit && params.edit !== "new" ? getAdQuery(params.edit) : null,
  ])
  if (params.edit && params.edit !== "new" && !selected) notFound()
  if (selected?.status === "trash") notFound()
  const { dict } = context
  const languages = context.allLanguages.map((language) => ({
    code: language.code,
    name: language.nativeName || language.name,
  }))
  const query = {
    search: input.data.search,
    language: input.data.language,
    status: input.data.status,
  }
  return (
    <AdminShell>
      <div
        dir={context.direction === "rtl" ? "rtl" : "ltr"}
        className="text-[#1d2327]"
      >
        <div className="flex items-center gap-3">
          <h1 className="text-[23px] font-normal">{dict["admin.ads.title"]}</h1>
          <Link
            href="/admincp/ads?edit=new"
            className="border border-[#2271b1] bg-[#f6f7f7] px-2 py-1 text-[13px] text-[#2271b1]"
          >
            {dict["admin.ads.add"]}
          </Link>
          <Link
            href="/admincp/ads/placements"
            className="text-[13px] text-[#2271b1] underline"
          >
            {dict["admin.ads.placements"]}
          </Link>
        </div>
        {["trash", "restore", "delete"].includes(params.notice || "") && (
          <p
            role="status"
            className="my-4 border-s-4 border-[#00a32a] bg-[#f0f6f0] p-3 text-[13px]"
          >
            {dict[`admin.ads.notice_${params.notice}`]}
          </p>
        )}
        {!params.edit && (
          <div className="my-4 flex gap-3 text-[13px]">
            <Link href="/admincp/ads" className="text-[#2271b1] underline">
              {dict["admin.ads.all_ads"]}
            </Link>
            <span>|</span>
            <Link
              href="/admincp/ads?status=trash"
              className="text-[#2271b1] underline"
            >
              {dict["admin.ads.trash"]}
            </Link>
          </div>
        )}
        {params.edit && (
          <AdsForm
            key={`${selected?.id || "new"}:${selected?.version || 0}:${!!selected && params.saved === String(selected.version)}`}
            item={selected}
            initialSaved={
              !!selected && params.saved === String(selected.version)
            }
            languages={languages}
            dict={dict}
          />
        )}
        {!params.edit && (
          <>
            <AdsFilter {...query} languages={languages} dict={dict} />
            <AdsPagination
              total={data.total}
              page={data.page}
              query={query}
              dict={dict}
            />
            <AdsTable
              items={data.items}
              dict={dict}
              timeZone={timeZone}
              locale={context.code}
            />
            <AdsPagination
              total={data.total}
              page={data.page}
              query={query}
              dict={dict}
            />
          </>
        )}
      </div>
    </AdminShell>
  )
}
