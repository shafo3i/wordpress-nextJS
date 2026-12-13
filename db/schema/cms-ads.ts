import { z } from "zod"

export const adIdSchema = z
  .string()
  .regex(/^[1-9]\d{0,18}$/)
  .refine((value) => BigInt(value) <= BigInt("9223372036854775807"))
const webUrl = z
  .string()
  .max(2048)
  .refine((value) => {
    if (!value) return true
    if (/[\u0000-\u0020\\]/.test(value) || value.startsWith("//")) return false
    try {
      if (value.startsWith("/")) return true
      const url = new URL(value)
      return (
        ["http:", "https:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      )
    } catch {
      return false
    }
  })
const date = z.union([z.literal(""), z.iso.datetime({ offset: true })])
export const adCreativeSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    sponsorName: z.string().trim().max(200),
    showSponsorName: z.boolean().optional(),
    imageId: z.union([z.literal(""), adIdSchema]),
    imageUrl: webUrl.refine(Boolean),
    altText: z.string().trim().min(1).max(1000),
    targetUrl: webUrl,
    languageCode: z
      .string()
      .regex(/^(?:all|[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})*)$/)
      .max(40),
    disclosure: z.enum(["advertisement", "sponsored"]),
    status: z.enum(["active", "paused", "archived", "trash"]),
    startsAt: date,
    endsAt: date,
  })
  .strict()
  .refine(
    (value) =>
      !value.startsAt ||
      !value.endsAt ||
      Date.parse(value.endsAt) > Date.parse(value.startsAt),
    { path: ["endsAt"] }
  )
export const adInputSchema = adCreativeSchema.refine(
  (value) => !!value.imageId,
  { path: ["imageId"] }
)
export const adSaveSchema = z
  .object({
    id: adIdSchema.optional(),
    version: z.number().int().nonnegative(),
    ad: adCreativeSchema,
  })
  .strict()
  .refine((value) => value.ad.status !== "trash")
export const adListSchema = z
  .object({
    search: z.string().max(200).default(""),
    language: z.string().max(40).default("all"),
    status: z
      .enum(["all", "active", "paused", "archived", "trash"])
      .default("all"),
    page: z.coerce.number().int().min(1).max(100000).default(1),
  })
  .strict()
export const adLifecycleSchema = z
  .object({
    id: adIdSchema,
    version: z.number().int().positive(),
    operation: z.enum(["trash", "restore", "delete"]),
  })
  .strict()
export const adPlacementSchema = z
  .object({
    enabled: z.boolean(),
    beforeAdId: z.union([z.literal(""), adIdSchema]),
    afterAdId: z.union([z.literal(""), adIdSchema]),
  })
  .strict()
  .refine((value) => !value.beforeAdId || value.beforeAdId !== value.afterAdId)
export const adSettingsSchema = z
  .object({
    enabled: z.boolean().default(true),
    beforeAdId: z.union([z.literal(""), adIdSchema]).default(""),
    afterAdId: z.union([z.literal(""), adIdSchema]).default(""),
  })
  .strip()
export type AdSettings = z.infer<typeof adSettingsSchema>
export type AdCreative = z.infer<typeof adCreativeSchema>
export type AdRecord = AdCreative & {
  id: string
  version: number
  updatedAt: string
}
export type PublicAd = Pick<
  AdRecord,
  | "id"
  | "sponsorName"
  | "showSponsorName"
  | "imageUrl"
  | "altText"
  | "targetUrl"
  | "disclosure"
  | "endsAt"
>
