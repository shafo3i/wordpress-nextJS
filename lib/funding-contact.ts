import { z } from "zod"

export const fundingEmailSchema = z.union([z.literal(""), z.email().max(254)])

export function fundingContact(value: string) {
  const parsed = fundingEmailSchema.safeParse(value)
  if (!parsed.success || !parsed.data) return null
  return { email: parsed.data, href: `mailto:${parsed.data}` }
}
