import { expect, it } from "vitest"
import { errorPageCopy, errorPageLanguage } from "@/lib/error-page"

it("resolves explicit Arabic/English paths before document or browser hints", () => {
  expect(errorPageLanguage("/en/missing", "ar", "ar")).toBe("en")
  expect(errorPageLanguage("/ar/missing", "en", "en")).toBe("ar")
  expect(errorPageLanguage("/missing", "ar", "en")).toBe("ar")
  expect(errorPageLanguage("/missing", "", "ar-EG")).toBe("ar")
  expect(errorPageLanguage("/missing", "", "de")).toBe("en")
})

it("uses dictionary overrides and bundled translations when keys are absent", () => {
  expect(errorPageCopy("ar").notFoundTitle).not.toBe(errorPageCopy("en").notFoundTitle)
  expect(errorPageCopy("en", { "site.errors.not_found_title": "Custom missing page" }).notFoundTitle).toBe("Custom missing page")
  expect(errorPageCopy("ar", {}).retry).toBeTruthy()
})
