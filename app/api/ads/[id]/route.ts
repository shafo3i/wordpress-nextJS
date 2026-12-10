import { NextRequest } from "next/server"
import { resolvePublicAd } from "@/services/ads.service"
import { getActiveLanguages } from "@/services/language.service"
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const locale = request.nextUrl.searchParams.get("locale") || ""
  const headers = { "Cache-Control": "no-store" }
  if (
    !(await getActiveLanguages()).some((language) => language.code === locale)
  )
    return Response.json({ ad: null }, { status: 400, headers })
  return Response.json(
    { ad: await resolvePublicAd((await params).id, locale) },
    { headers }
  )
}
