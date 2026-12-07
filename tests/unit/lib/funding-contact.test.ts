import { expect, it } from "vitest"
import { fundingContact } from "@/lib/funding-contact"
import { settingsPatchSchema } from "@/db/schema/cms-settings"

it("uses a validated configurable address in an email-only link", () => {
  expect(fundingContact("shafei@hookbase.dev")).toEqual({ email: "shafei@hookbase.dev", href: "mailto:shafei@hookbase.dev" })
  expect(fundingContact("sponsor@jubrakanews.com")?.email).toBe("sponsor@jubrakanews.com")
  for (const input of ["", "javascript:alert(1)", "a@b.com?bcc=other@b.com", "a@b.com\r\nBcc:other@b.com"]) {
    expect(fundingContact(input)).toBeNull()
    if (input) expect(settingsPatchSchema.safeParse({ sponsorship_contact_email: input }).success).toBe(false)
  }
})
