import "server-only"
import { randomUUID } from "node:crypto"
import { and, count, desc, eq, ilike, ne, or, sql } from "drizzle-orm"
import { db, type DB } from "@/db"
import { wpPosts, wpOptions } from "@/db/schema"
import {
  adCreativeSchema,
  adIdSchema,
  adListSchema,
  adLifecycleSchema,
  adPlacementSchema,
  adSaveSchema,
  type AdRecord,
} from "@/db/schema/cms-ads"
import { verifyPluginAdministrator } from "@/lib/plugins/authorization"
import { checkCmsRateLimit } from "@/lib/rate-limit"
import { getActiveLanguages } from "@/services/language.service"
import { getMediaItemDetails } from "@/services/media-details.service"
import { getPluginConfig } from "@/lib/plugins/config"
import { getActivePluginSlugs } from "@/lib/plugins/loader"
import { eligibleAd, publicAd } from "@/lib/ads"

// Dedicated custom content records reuse WordPress storage and its existing index.
const type = "pressforge_ad"
function decode(row: typeof wpPosts.$inferSelect): AdRecord {
  if (row.postContent.length > 30000) throw new Error("admin.ads.error")
  const parsed = JSON.parse(row.postContent)
  const ad = adCreativeSchema.parse(parsed.ad)
  if (!Number.isSafeInteger(parsed.version) || parsed.version < 1)
    throw new Error("admin.ads.error")
  return {
    ...ad,
    id: String(row.id),
    version: parsed.version,
    updatedAt: row.postModified.toISOString(),
  }
}
async function language(code: string) {
  if (
    code !== "all" &&
    !(await getActiveLanguages()).some((item) => item.code === code)
  )
    throw new Error("admin.ads.error")
}
export async function listAds(raw: unknown, database: DB = db) {
  await verifyPluginAdministrator()
  const input = adListSchema.parse(raw)
  const search = `%${input.search.replace(/[\\%_]/g, "\\$&")}%`
  const condition = and(
    eq(wpPosts.postType, type),
    input.status === "all"
      ? ne(wpPosts.postStatus, "trash")
      : eq(wpPosts.postStatus, input.status),
    input.language === "all"
      ? undefined
      : eq(wpPosts.postContentFiltered, input.language),
    input.search
      ? or(ilike(wpPosts.postTitle, search), ilike(wpPosts.postExcerpt, search))
      : undefined
  )
  const [rows, totals] = await Promise.all([
    database
      .select()
      .from(wpPosts)
      .where(condition)
      .orderBy(desc(wpPosts.id))
      .limit(20)
      .offset((input.page - 1) * 20),
    database.select({ total: count() }).from(wpPosts).where(condition),
  ])
  return {
    items: rows.map(decode),
    total: totals[0]?.total || 0,
    page: input.page,
  }
}
async function read(id: string, database: DB) {
  const [row] = await database
    .select()
    .from(wpPosts)
    .where(
      and(
        eq(wpPosts.id, BigInt(adIdSchema.parse(id))),
        eq(wpPosts.postType, type)
      )
    )
    .limit(1)
  return row ? decode(row) : null
}
export async function getAd(id: string, database: DB = db) {
  await verifyPluginAdministrator()
  return read(id, database)
}
export async function saveAd(raw: unknown, database: DB = db) {
  const actor = await verifyPluginAdministrator()
  await checkCmsRateLimit(actor.user.id, "write")
  const input = adSaveSchema.parse(raw)
  await language(input.ad.languageCode)
  if (!input.ad.imageId || !Number.isSafeInteger(Number(input.ad.imageId)))
    throw new Error("admin.ads.image_required")
  const media = await getMediaItemDetails(Number(input.ad.imageId), database)
  if (!media?.mimeType.startsWith("image/"))
    throw new Error("admin.ads.image_required")
  const ad = adCreativeSchema.parse({ ...input.ad, imageUrl: media.url })
  return database.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('pressforge:ads'))`
    )
    const existing = input.id ? await read(input.id, tx as unknown as DB) : null
    if (input.id && (!existing || existing.version !== input.version))
      throw new Error("admin.ads.conflict")
    if (existing?.status === "trash") throw new Error("admin.ads.restore_first")
    if (!input.id && input.version !== 0) throw new Error("admin.ads.conflict")
    const now = new Date()
    const values = {
      postTitle: ad.name,
      postExcerpt: ad.sponsorName,
      postStatus: ad.status,
      postContentFiltered: ad.languageCode,
      postContent: JSON.stringify({
        version: (existing?.version || 0) + 1,
        ad,
      }),
      postModified: now,
      postModifiedGmt: now,
    }
    const [row] = input.id
      ? await tx
          .update(wpPosts)
          .set(values)
          .where(
            and(eq(wpPosts.id, BigInt(input.id)), eq(wpPosts.postType, type))
          )
          .returning()
      : await tx
          .insert(wpPosts)
          .values({
            ...values,
            postType: type,
            postName: `ad-${randomUUID()}`,
            postAuthor: actor.user.id,
            commentStatus: "closed",
            pingStatus: "closed",
          })
          .returning()
    console.info("Ad management", {
      action: input.id ? "update" : "create",
      adId: String(row.id),
      version: (existing?.version || 0) + 1,
      actorId: actor.user.id,
    })
    return decode(row)
  })
}
export async function saveAdPlacements(raw: unknown, database: DB = db) {
  const actor = await verifyPluginAdministrator()
  await checkCmsRateLimit(actor.user.id, "write")
  const input = adPlacementSchema.parse(raw)
  await database.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('pressforge:ads'))`
    )
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('cms-plugin-config'), hashtext('ad-manager'))`
    )
    for (const id of [input.beforeAdId, input.afterAdId]) {
      if (!id) continue
      const ad = await read(id, tx as unknown as DB)
      if (!ad || ad.status === "trash") throw new Error("admin.ads.error")
    }
    const config = await getPluginConfig("ad-manager", tx as unknown as DB)
    const serialized = JSON.stringify({ ...config, ...input })
    await tx
      .insert(wpOptions)
      .values({
        optionName: "plugin_config_ad-manager",
        optionValue: serialized,
        autoload: "yes",
      })
      .onConflictDoUpdate({
        target: wpOptions.optionName,
        set: { optionValue: serialized },
      })
    console.info("Ad management", {
      action: "placements",
      actorId: actor.user.id,
    })
  })
}
export async function changeAdLifecycle(raw: unknown, database: DB = db) {
  const actor = await verifyPluginAdministrator()
  await checkCmsRateLimit(actor.user.id, "write")
  const input = adLifecycleSchema.parse(raw)
  return database.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('pressforge:ads'))`
    )
    const existing = await read(input.id, tx as unknown as DB)
    if (!existing || existing.version !== input.version)
      throw new Error("admin.ads.conflict")
    const condition = and(
      eq(wpPosts.id, BigInt(input.id)),
      eq(wpPosts.postType, type)
    )
    if (input.operation === "delete") {
      if (existing.status !== "trash") throw new Error("admin.ads.trash_first")
      await tx
        .delete(wpPosts)
        .where(and(condition, eq(wpPosts.postStatus, "trash")))
    } else {
      if (input.operation === "restore" && existing.status !== "trash")
        throw new Error("admin.ads.error")
      if (input.operation === "trash" && existing.status === "trash")
        throw new Error("admin.ads.error")
      const ad = adCreativeSchema.strip().parse(existing)
      ad.status = input.operation === "restore" ? "paused" : "trash"
      const now = new Date()
      await tx
        .update(wpPosts)
        .set({
          postStatus: ad.status,
          postContent: JSON.stringify({ version: existing.version + 1, ad }),
          postModified: now,
          postModifiedGmt: now,
        })
        .where(condition)
    }
    if (input.operation !== "restore") {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext('cms-plugin-config'), hashtext('ad-manager'))`
      )
      const config = await getPluginConfig("ad-manager", tx as unknown as DB)
      if (config.beforeAdId === input.id || config.afterAdId === input.id) {
        const value = JSON.stringify({
          ...config,
          beforeAdId:
            config.beforeAdId === input.id ? "" : config.beforeAdId || "",
          afterAdId:
            config.afterAdId === input.id ? "" : config.afterAdId || "",
        })
        await tx
          .insert(wpOptions)
          .values({
            optionName: "plugin_config_ad-manager",
            optionValue: value,
            autoload: "yes",
          })
          .onConflictDoUpdate({
            target: wpOptions.optionName,
            set: { optionValue: value },
          })
      }
    }
    console.info("Ad management", {
      action: input.operation,
      adId: input.id,
      actorId: actor.user.id,
    })
    return { operation: input.operation }
  })
}
export async function resolvePublicAd(
  id: string,
  locale: string,
  database: DB = db
) {
  if (!adIdSchema.safeParse(id).success) return null
  try {
    if (!(await getActivePluginSlugs()).includes("ad-manager")) return null
    const config = await getPluginConfig("ad-manager", database)
    if (!config.enabled) return null
    const ad = await read(id, database)
    return ad && eligibleAd(ad, locale) ? publicAd(ad) : null
  } catch {
    console.error("Unable to resolve public ad")
    return null
  }
}
export const adsService = {
  list: listAds,
  get: getAd,
  save: saveAd,
  placements: saveAdPlacements,
  resolve: resolvePublicAd,
  lifecycle: changeAdLifecycle,
}
