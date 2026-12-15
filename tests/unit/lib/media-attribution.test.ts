import { describe, it, expect } from "vitest"
import {
  parseMediaAttributions,
  resolveMediaAttribution,
} from "@/lib/media-attribution"
import { mediaDetailsPatchSchema } from "@/db/schema/cms-media-details"

describe("localized photo attribution", () => {
  const media = {
    credit: "المصدر القديم",
    caption: "التسمية القديمة",
    attributions: {
      ar: { credit: "المصور", caption: "الصورة" },
      en: { credit: "Photographer", caption: "Photo caption" },
    },
  }
  it("resolves only the requested language, including intentionally empty translations", () => {
    expect(resolveMediaAttribution(media, "en", "ar")).toEqual(
      media.attributions.en
    )
    expect(resolveMediaAttribution(media, "ar", "ar")).toEqual(
      media.attributions.ar
    )
    expect(resolveMediaAttribution(media, "fr", "ar")).toEqual({
      credit: "",
      caption: "",
    })
    expect(
      resolveMediaAttribution(
        { ...media, attributions: { ar: { credit: "", caption: "" } } },
        "ar",
        "ar"
      )
    ).toEqual({ credit: "", caption: "" })
  })
  it("keeps unlocalized existing text in the default language", () => {
    expect(
      resolveMediaAttribution(
        { credit: media.credit, caption: media.caption },
        "ar",
        "ar"
      ).credit
    ).toBe(media.credit)
    expect(
      resolveMediaAttribution(
        { credit: media.credit, caption: media.caption },
        "en",
        "ar"
      )
    ).toEqual({ credit: "", caption: "" })
  })
  it("bounds the stored translations and safely reads malformed metadata", () => {
    expect(parseMediaAttributions(JSON.stringify(media.attributions))).toEqual(
      media.attributions
    )
    expect(parseMediaAttributions("invalid")).toEqual({})
    expect(
      parseMediaAttributions('{"__proto__":{"credit":"bad","caption":"bad"}}')
    ).toEqual({})
    expect(
      mediaDetailsPatchSchema.safeParse({
        attributions: { en: { credit: "x".repeat(1001), caption: "" } },
      }).success
    ).toBe(false)
  })
})
