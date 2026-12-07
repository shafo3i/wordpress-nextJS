import Link from "next/link"
export function AdsPagination({
  total,
  page,
  query,
  dict,
}: {
  total: number
  page: number
  query: Record<string, string>
  dict: Record<string, string>
}) {
  const pages = Math.max(1, Math.ceil(total / 20))
  const link = (target: number) =>
    `/admincp/ads?${new URLSearchParams({ ...query, page: String(target) })}`
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 py-3 text-xs">
      <span>
        {dict["admin.ads.items"]}: {total}
      </span>
      {[
        [1, "«", "first"],
        [Math.max(1, page - 1), "‹", "previous"],
        [Math.min(pages, page + 1), "›", "next"],
        [pages, "»", "last"],
      ].map(([target, label, key]) => (
        <Link
          key={key}
          aria-label={dict[`admin.ads.${key}`]}
          href={link(Number(target))}
          className="flex size-[26px] items-center justify-center border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1]"
        >
          {label}
        </Link>
      ))}
      <span>
        {page} / {pages}
      </span>
    </div>
  )
}
