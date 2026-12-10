"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import type { AdRecord } from "@/db/schema/cms-ads"
import { changeAdLifecycleAction } from "../action"

export function AdsRemovalActions({
  ad,
  dict,
}: {
  ad: Pick<AdRecord, "id" | "version" | "status">
  dict: Record<string, string>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const run = async (operation: "trash" | "restore" | "delete") => {
    if (
      operation === "delete" &&
      !window.confirm(dict["admin.ads.confirm_delete"])
    )
      return
    setBusy(true)
    setError("")
    try {
      const result = await changeAdLifecycleAction({
        id: ad.id,
        version: ad.version,
        operation,
      })
      if (result.operation)
        router.replace(
          `/admincp/ads?notice=${result.operation}${operation === "delete" ? "&status=trash" : ""}`
        )
      else setError(result.error || "admin.ads.error")
    } catch {
      setError("admin.ads.error")
    } finally {
      setBusy(false)
    }
  }
  return (
    <div aria-busy={busy} className="mt-2 space-y-2 text-xs">
      <div className="flex flex-wrap gap-3">
        {ad.status === "trash" ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => run("restore")}
              className="text-[#2271b1] underline"
            >
              {dict["admin.ads.restore"]}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => run("delete")}
              className="text-[#b32d2e] underline"
            >
              {dict["admin.ads.delete"]}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => run("trash")}
            className="text-[#b32d2e] underline"
          >
            {dict["admin.ads.move_trash"]}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-[#b32d2e]">
          {dict[error]}
        </p>
      )}
      {busy && <p role="status">{dict["admin.ads.updating"]}</p>}
    </div>
  )
}
