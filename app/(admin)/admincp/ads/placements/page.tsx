import Link from "next/link"
import {
  AdminShell,
  getAdminLanguageContext,
} from "@/components/admin/admin-shell"
import { verifyAdmin } from "@/lib/authMIddleware"
import { getAdsSettings } from "@/services/ads-settings.service"
import { AdsPlacements } from "../_components/ads-placements"
export const dynamic = "force-dynamic"
export default async function Page() {
  await verifyAdmin()
  const [context, config] = await Promise.all([
    getAdminLanguageContext(),
    getAdsSettings(),
  ])
  return (
    <AdminShell>
      <div dir={context.direction === "rtl" ? "rtl" : "ltr"}>
        <Link
          href="/admincp/ads"
          className="text-[13px] text-[#2271b1] underline"
        >
          {context.dict["admin.ads.all_ads"]}
        </Link>
        <AdsPlacements config={config} dict={context.dict} />
      </div>
    </AdminShell>
  )
}
