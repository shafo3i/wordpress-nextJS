export function AdsFilter({
  search,
  language,
  status,
  languages,
  dict,
}: {
  search: string
  language: string
  status: string
  languages: { code: string; name: string }[]
  dict: Record<string, string>
}) {
  return (
    <form
      action="/admincp/ads"
      className="flex flex-wrap items-end gap-3 py-3 text-[13px]"
    >
      <label>
        {dict["admin.ads.language"]}
        <select
          name="language"
          defaultValue={language}
          className="ms-2 h-[30px] border border-[#8c8f94] bg-white px-2"
        >
          <option value="all">{dict["admin.ads.all_languages"]}</option>
          {languages.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {dict["admin.ads.status"]}
        <select
          name="status"
          defaultValue={status}
          className="ms-2 h-[30px] border border-[#8c8f94] bg-white px-2"
        >
          {["all", "active", "paused", "archived", "trash"].map((value) => (
            <option key={value} value={value}>
              {dict[`admin.ads.${value}`]}
            </option>
          ))}
        </select>
      </label>
      <label className="ms-auto">
        {dict["admin.ads.search"]}
        <input
          name="search"
          type="search"
          defaultValue={search}
          className="ms-2 h-[30px] border border-[#8c8f94] bg-white px-2"
        />
      </label>
      <button className="h-[30px] border border-[#2271b1] bg-[#f6f7f7] px-3 text-[#2271b1]">
        {dict["admin.ads.filter"]}
      </button>
    </form>
  )
}
