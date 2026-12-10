import { verifyAdmin } from "@/lib/authMIddleware"
import { listAds, getAd } from "@/services/ads.service"
export async function getAdsQuery(input: unknown) {
  await verifyAdmin()
  return listAds(input)
}
export async function getAdQuery(id: string) {
  await verifyAdmin()
  return getAd(id)
}
