"use client"
import { useState } from "react"
import { AdSelector } from "@/components/admin/ad-selector"
import type { PluginConfigMap } from "@/db/schema/cms-plugins"
import { saveAdPlacementsAction } from "../action"

export function AdsPlacements({
  config,
  dict,
}: {
  config: PluginConfigMap["ad-manager"]
  dict: Record<string, string>
}) {
  const [enabled, setEnabled] = useState(config.enabled !== false)
  const [beforeAdId, setBefore] = useState(config.beforeAdId || "")
  const [afterAdId, setAfter] = useState(config.afterAdId || "")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  return (
    <section className="my-5 max-w-4xl border border-[#c3c4c7] bg-white p-5">
      <h2 className="text-lg font-semibold">{dict["admin.ads.placements"]}</h2>
      <fieldset disabled={busy} className="mt-4 space-y-5">
        <label className="flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          {dict["admin.ads.enabled"]}
        </label>
        <div className="grid gap-6 md:grid-cols-2">
          <section>
            <h3 className="mb-2 text-sm font-semibold">
              {dict["admin.ads.before"]}
            </h3>
            <AdSelector
              value={beforeAdId}
              onChange={setBefore}
              dict={dict}
              showManageLink={false}
            />
          </section>
          <section>
            <h3 className="mb-2 text-sm font-semibold">
              {dict["admin.ads.after"]}
            </h3>
            <AdSelector
              value={afterAdId}
              onChange={setAfter}
              dict={dict}
              showManageLink={false}
            />
          </section>
        </div>
        <button
          type="button"
          onClick={async () => {
            setBusy(true)
            setMessage("")
            try {
              const result = await saveAdPlacementsAction({
                enabled,
                beforeAdId,
                afterAdId,
              })
              setMessage(result.error || "admin.ads.saved")
            } catch {
              setMessage("admin.ads.error")
            } finally {
              setBusy(false)
            }
          }}
          className="h-[30px] border border-[#2271b1] bg-[#2271b1] px-3 text-[13px] text-white"
        >
          {dict["admin.ads.save_placements"]}
        </button>
        {message && (
          <p role="status" className="text-sm">
            {dict[message]}
          </p>
        )}
      </fieldset>
    </section>
  )
}
