import "server-only"
import { eq } from "drizzle-orm"
import { db, type DB } from "@/db"
import { wpOptions } from "@/db/schema"
import { adSettingsSchema, type AdSettings } from "@/db/schema/cms-ads"

export const ADS_SETTINGS_OPTION = "ads_settings"
export async function getAdsSettings(database: DB = db): Promise<AdSettings> {
  const rows = await database
    .select({ value: wpOptions.optionValue })
    .from(wpOptions)
    .where(eq(wpOptions.optionName, ADS_SETTINGS_OPTION))
    .limit(1)
  if (rows[0]?.value == null) return adSettingsSchema.parse({})
  try {
    if (rows[0].value.length > 1048576)
      throw new Error("Invalid stored ad settings")
    return adSettingsSchema.parse(JSON.parse(rows[0].value))
  } catch {
    return { enabled: false, beforeAdId: "", afterAdId: "" }
  }
}
