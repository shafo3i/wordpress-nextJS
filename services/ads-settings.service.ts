import "server-only"
import { eq } from "drizzle-orm"
import { db, type DB } from "@/db"
import { wpOptions } from "@/db/schema"
import { adSettingsSchema, type AdSettings } from "@/db/schema/cms-ads"

export const ADS_SETTINGS_OPTION = "ads_settings"
export async function getAdsSettings(database: DB = db): Promise<AdSettings> {
  // Read the prior storage key only when no core settings exist. Never mutate on read.
  for (const key of [ADS_SETTINGS_OPTION, "plugin_config_ad-manager"]) {
    const rows = await database
      .select({ value: wpOptions.optionValue })
      .from(wpOptions)
      .where(eq(wpOptions.optionName, key))
      .limit(1)
    if (rows[0]?.value == null) continue
    try {
      if (rows[0].value.length > 1048576)
        throw new Error("Invalid stored ad settings")
      return adSettingsSchema.parse(JSON.parse(rows[0].value))
    } catch {
      return { enabled: false, beforeAdId: "", afterAdId: "" }
    }
  }
  return adSettingsSchema.parse({})
}
