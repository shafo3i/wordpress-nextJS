import Link from "next/link"
import {
  AdminShell,
  getAdminLanguageContext,
} from "@/components/admin/admin-shell"
import { verifyPluginAdministrator } from "@/lib/plugins/authorization"
import { getPluginConfig } from "@/lib/plugins/config"
import { AdsPlacements } from "../_components/ads-placements"
export const dynamic = "force-dynamic"
export default async function Page() {
  await verifyPluginAdministrator()
  const [context, config] = await Promise.all([
    getAdminLanguageContext(),
    getPluginConfig("ad-manager"),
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
