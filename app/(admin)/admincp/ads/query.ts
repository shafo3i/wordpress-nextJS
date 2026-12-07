import { verifyPluginAdministrator } from "@/lib/plugins/authorization"
import { listAds, getAd } from "@/services/ads.service"
export async function getAdsQuery(input: unknown) {
  await verifyPluginAdministrator()
  return listAds(input)
}
export async function getAdQuery(id: string) {
  await verifyPluginAdministrator()
  return getAd(id)
}
