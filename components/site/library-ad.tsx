"use client"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import type { PublicAd } from "@/db/schema/cms-ads"
import { AdBanner } from "./ad-banner"
export function LibraryAd({
  id,
  locale,
  dict,
}: {
  id: string
  locale: string
  dict: Record<string, string>
}) {
  const [now, setNow] = useState(() => Date.now())
  const query = useQuery({
    queryKey: ["public-ad", id, locale],
    staleTime: 0,
    refetchInterval: 30000,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        `/api/ads/${encodeURIComponent(id)}?locale=${encodeURIComponent(locale)}`,
        { signal, cache: "no-store" }
      )
      if (!response.ok) return null
      return (await response.json()).ad as PublicAd | null
    },
  })
  const end = query.data?.endsAt ? Date.parse(query.data.endsAt) : undefined
  useEffect(() => {
    if (!end || now >= end) return
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.min(Math.max(0, end - Date.now()), 2147483647)
    )
    return () => clearTimeout(timer)
  }, [end, now])
  return query.data && (!end || now < end) ? (
    <AdBanner ad={query.data} dict={dict} />
  ) : null
}
