"use server"
import { revalidatePath } from "next/cache"
import { unstable_rethrow } from "next/navigation"
import { verifyAdmin } from "@/lib/authMIddleware"
import {
  saveAd,
  saveAdPlacements,
  changeAdLifecycle,
} from "@/services/ads.service"
import type { AdRecord } from "@/db/schema/cms-ads"

function failure(error: unknown) {
  unstable_rethrow(error)
  return {
    error:
      error instanceof Error &&
      [
        "admin.ads.conflict",
        "admin.ads.image_required",
        "admin.ads.trash_first",
        "admin.ads.restore_first",
      ].includes(error.message)
        ? error.message
        : "admin.ads.error",
  }
}
export async function changeAdLifecycleAction(
  input: unknown
): Promise<{ operation?: "trash" | "restore" | "delete"; error?: string }> {
  await verifyAdmin()
  try {
    const result = await changeAdLifecycle(input)
    revalidatePath("/", "layout")
    return result
  } catch (error) {
    return failure(error)
  }
}
export async function saveAdAction(
  input: unknown
): Promise<{ item?: AdRecord; error?: string }> {
  await verifyAdmin()
  try {
    const item = await saveAd(input)
    revalidatePath("/", "layout")
    return { item }
  } catch (error) {
    return failure(error)
  }
}
export async function saveAdPlacementsAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  await verifyAdmin()
  try {
    await saveAdPlacements(input)
    revalidatePath("/", "layout")
    return { success: true }
  } catch (error) {
    return failure(error)
  }
}
