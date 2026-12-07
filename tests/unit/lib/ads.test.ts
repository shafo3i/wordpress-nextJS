import { expect, it } from "vitest"
import { adCreativeSchema, adInputSchema } from "@/db/schema/cms-ads"
import { eligibleAd } from "@/lib/ads"

const creative = {
  name: "Sponsor banner",
  sponsorName: "Sponsor",
  imageId: "12",
  imageUrl: "/uploads/banner.png",
  altText: "Sponsor offer",
  targetUrl: "https://example.com/offer",
  languageCode: "ar",
  disclosure: "sponsored" as const,
  status: "active" as const,
  startsAt: "2026-12-07T12:00:00.000Z",
  endsAt: "2026-12-08T12:00:00.000Z",
}
it("enforces start-inclusive/end-exclusive eligibility, status and language", () => {
  expect(eligibleAd(creative, "ar", new Date(creative.startsAt))).toBe(true)
  expect(eligibleAd(creative, "ar", new Date(creative.endsAt))).toBe(false)
  expect(eligibleAd(creative, "en", new Date(creative.startsAt))).toBe(false)
  expect(
    eligibleAd(
      { ...creative, languageCode: "all" },
      "en",
      new Date(creative.startsAt)
    )
  ).toBe(true)
  for (const status of ["paused", "archived"] as const)
    expect(
      eligibleAd({ ...creative, status }, "ar", new Date(creative.startsAt))
    ).toBe(false)
})
it("rejects unsafe URLs, invalid schedules and unbounded input", () => {
  expect(adInputSchema.safeParse(creative).success).toBe(true)
  for (const targetUrl of [
    "javascript:alert(1)",
    "//evil.test",
    "https://user:pass@example.com",
    "https://example.com/\r\nx",
  ])
    expect(adInputSchema.safeParse({ ...creative, targetUrl }).success).toBe(
      false
    )
  expect(
    adInputSchema.safeParse({ ...creative, endsAt: creative.startsAt }).success
  ).toBe(false)
  expect(
    adInputSchema.safeParse({
      ...creative,
      customHtml: "<script>bad()</script>",
    }).success
  ).toBe(false)
  expect(adInputSchema.safeParse({ ...creative, imageId: "" }).success).toBe(
    false
  )
  expect(adCreativeSchema.safeParse({ ...creative, imageId: "" }).success).toBe(
    true
  )
})
