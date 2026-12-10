import { NextRequest } from "next/server"
import { verifyAdmin } from "@/lib/authMIddleware"
import { listAds } from "@/services/ads.service"
import { adListSchema } from "@/db/schema/cms-ads"
export async function GET(request: NextRequest) {
  await verifyAdmin()
  const parsed = adListSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams)
  )
  if (!parsed.success)
    return Response.json({ error: "admin.ads.error" }, { status: 400 })
  return Response.json(await listAds(parsed.data), {
    headers: { "Cache-Control": "private, no-store" },
  })
}
