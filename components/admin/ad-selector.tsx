"use client"
import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import type { AdRecord } from "@/db/schema/cms-ads"

export function AdSelector({
  value,
  onChange,
  dict,
  showManageLink = true,
}: {
  value: string
  onChange: (id: string) => void
  dict: Record<string, string>
  showManageLink?: boolean
}) {
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ["ad-choices", search, page],
    queryFn: async ({ signal }) => {
      const response = await fetch(
        `/api/admin/ads?${new URLSearchParams({ search, page: String(page) })}`,
        { signal, cache: "no-store" }
      )
      if (!response.ok) throw new Error("admin.ads.error")
      return response.json() as Promise<{ items: AdRecord[]; total: number }>
    },
  })
  return (
    <div className="space-y-2">
      <label className="block text-xs">
        {dict["admin.ads.search"]}
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          className="mt-1 h-[30px] w-full border border-[#8c8f94] bg-white px-2"
        />
      </label>
      <label className="block text-xs">
        {dict["admin.ads.select"]}
        <select
          aria-label={dict["admin.ads.select"]}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="mt-1 h-[30px] w-full border border-[#8c8f94] bg-white px-2"
        >
          <option value="">{dict["admin.ads.none"]}</option>
          {value && !query.data?.items.some((ad) => ad.id === value) && (
            <option value={value}>
              {dict["admin.ads.selected"]} #{value}
            </option>
          )}
          {query.data?.items.map((ad) => (
            <option key={ad.id} value={ad.id}>
              {ad.name} · {dict[`admin.ads.${ad.status}`]} · {ad.languageCode}
            </option>
          ))}
        </select>
      </label>
      {(query.data?.total || 0) > 20 && (
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            aria-label={dict["admin.ads.previous"]}
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            ‹
          </button>
          <span>
            {page} / {Math.max(1, Math.ceil((query.data?.total || 0) / 20))}
          </span>
          <button
            type="button"
            aria-label={dict["admin.ads.next"]}
            disabled={page * 20 >= (query.data?.total || 0)}
            onClick={() => setPage(page + 1)}
          >
            ›
          </button>
        </div>
      )}
      {query.isError && <p role="alert">{dict["admin.ads.error"]}</p>}
      {showManageLink && (
        <Link
          href="/admincp/ads"
          target="_blank"
          rel="noopener noreferrer"
          className="block text-xs text-[#2271b1] underline"
        >
          {dict["admin.ads.manage"]}
        </Link>
      )}
    </div>
  )
}
