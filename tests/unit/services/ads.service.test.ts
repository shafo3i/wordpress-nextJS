import { beforeEach, expect, it, vi } from "vitest"
import type { DB } from "@/db"
const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  rate: vi.fn(),
  media: vi.fn(),
  config: vi.fn(),
  active: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("@/db", () => ({ db: {} }))
vi.mock("@/lib/authMIddleware", () => ({
  verifyAdmin: mocks.guard,
}))
vi.mock("@/lib/rate-limit", () => ({ checkCmsRateLimit: mocks.rate }))
vi.mock("@/services/media-details.service", () => ({
  getMediaItemDetails: mocks.media,
}))
vi.mock("@/services/language.service", () => ({
  getActiveLanguages: async () => [{ code: "ar" }, { code: "en" }],
}))
vi.mock("@/services/ads-settings.service", () => ({
  getAdsSettings: mocks.config,
  ADS_SETTINGS_OPTION: "ads_settings",
}))
vi.mock("@/lib/plugins/loader", () => ({ getActivePluginSlugs: mocks.active }))
import {
  getAd,
  listAds,
  saveAd,
  resolvePublicAd,
  saveAdPlacements,
  changeAdLifecycle,
} from "@/services/ads.service"

const ad = {
  name: "Banner",
  sponsorName: "Sponsor",
  imageId: "12",
  imageUrl: "/uploads/image.png",
  altText: "Sponsor offer",
  targetUrl: "https://example.com",
  languageCode: "ar",
  disclosure: "sponsored",
  status: "active",
  startsAt: "",
  endsAt: "",
}
const row = (data = ad, version = 1) => ({
  id: BigInt(1),
  postTitle: data.name,
  postContent: JSON.stringify({ ad: data, version }),
  postModified: new Date("2026-12-07T12:00:00Z"),
})
function harness(selections: unknown[][] = []) {
  const writes: Record<string, unknown>[] = []
  const select = vi.fn(() => {
    const rows = selections.shift() || []
    const chain: Record<string, unknown> = {
      then: (resolve: (rows: unknown[]) => unknown) =>
        Promise.resolve(resolve(rows)),
    }
    for (const method of ["from", "where", "limit", "offset", "orderBy"])
      chain[method] = () => chain
    return chain
  })
  const write = () => ({
    values: (value: Record<string, unknown>) => {
      writes.push(value)
      return {
        returning: async () => [
          { id: BigInt(1), postModified: new Date(), ...value },
        ],
        onConflictDoUpdate: async () => {},
      }
    },
    set: (value: Record<string, unknown>) => {
      writes.push(value)
      return {
        where: () => ({ returning: async () => [{ id: BigInt(1), ...value }] }),
      }
    },
  })
  const transaction = vi.fn(async (callback: (value: unknown) => unknown) =>
    callback(database)
  )
  const remove = vi.fn(() => ({ where: vi.fn().mockResolvedValue([]) }))
  const database = {
    select,
    transaction,
    execute: vi.fn(),
    insert: write,
    update: write,
    delete: remove,
  }
  return { database: database as unknown as DB, writes, select, remove }
}
beforeEach(() => {
  vi.clearAllMocks()
  mocks.guard.mockResolvedValue({ user: { id: "admin", role: "admin" } })
  mocks.rate.mockResolvedValue({ success: true })
  mocks.media.mockResolvedValue({
    url: "/uploads/verified.png",
    mimeType: "image/png",
  })
  mocks.config.mockResolvedValue({ enabled: true })
  mocks.active.mockResolvedValue(["ad-manager"])
})
it("denies management before reading or writing records", async () => {
  const h = harness()
  mocks.guard.mockRejectedValue(Error("Forbidden"))
  for (const run of [
    () => listAds({}, h.database),
    () => getAd("1", h.database),
    () => saveAd({}, h.database),
    () => saveAdPlacements({}, h.database),
  ])
    await expect(run()).rejects.toThrow("Forbidden")
  expect(h.select).not.toHaveBeenCalled()
  expect(h.writes).toHaveLength(0)
})
it("uses the selected attachment's verified image URL rather than the submitted URL", async () => {
  const h = harness()
  const saved = await saveAd(
    {
      version: 0,
      ad: { ...ad, imageUrl: "https://untrusted.example/image.png" },
    },
    h.database
  )
  expect(saved.imageUrl).toBe("/uploads/verified.png")
  expect(saved.version).toBe(1)
  expect(h.writes[0].postType).toBe("pressforge_ad")
})
it("rejects non-image attachments, missing image references and stale updates", async () => {
  mocks.media.mockResolvedValueOnce({
    url: "/uploads/file.pdf",
    mimeType: "application/pdf",
  })
  await expect(saveAd({ version: 0, ad }, harness().database)).rejects.toThrow(
    "admin.ads.image_required"
  )
  await expect(
    saveAd({ version: 0, ad: { ...ad, imageId: "" } }, harness().database)
  ).rejects.toThrow("admin.ads.image_required")
  const h = harness([[row()]])
  await expect(saveAd({ id: "1", version: 0, ad }, h.database)).rejects.toThrow(
    "admin.ads.conflict"
  )
  expect(h.writes).toHaveLength(0)
})
it("rejects standalone image URLs even when updating an existing ad", async () => {
  const h = harness([[row()]])
  await expect(
    saveAd({ id: "1", version: 1, ad: { ...ad, imageId: "" } }, h.database)
  ).rejects.toThrow("admin.ads.image_required")
  expect(h.writes).toHaveLength(0)
})
it("trashes and restores ads as paused with version checks", async () => {
  const h = harness([[row()]])
  await changeAdLifecycle(
    { id: "1", version: 1, operation: "trash" },
    h.database
  )
  expect(h.writes[0].postStatus).toBe("trash")
  expect(JSON.parse(String(h.writes[0].postContent))).toMatchObject({
    version: 2,
    ad: { status: "trash" },
  })
  const restore = harness([[row({ ...ad, status: "trash" })]])
  await changeAdLifecycle(
    { id: "1", version: 1, operation: "restore" },
    restore.database
  )
  expect(restore.writes[0].postStatus).toBe("paused")
})
it("rejects stale removal and deletion of an ad outside Trash", async () => {
  await expect(
    changeAdLifecycle(
      { id: "1", version: 0, operation: "trash" },
      harness([[row()]]).database
    )
  ).rejects.toThrow()
  await expect(
    changeAdLifecycle(
      { id: "1", version: 2, operation: "trash" },
      harness([[row()]]).database
    )
  ).rejects.toThrow("admin.ads.conflict")
  await expect(
    changeAdLifecycle(
      { id: "1", version: 1, operation: "delete" },
      harness([[row()]]).database
    )
  ).rejects.toThrow("admin.ads.trash_first")
  mocks.guard.mockRejectedValueOnce(Error("Forbidden"))
  const h = harness()
  await expect(
    changeAdLifecycle({ id: "1", version: 1, operation: "trash" }, h.database)
  ).rejects.toThrow("Forbidden")
  expect(h.select).not.toHaveBeenCalled()
})
it("permanently deletes only a trashed ad record and leaves its attachment alone", async () => {
  const h = harness([[row({ ...ad, status: "trash" })]])
  await changeAdLifecycle(
    { id: "1", version: 1, operation: "delete" },
    h.database
  )
  expect(h.remove).toHaveBeenCalledTimes(1)
  expect(mocks.media).not.toHaveBeenCalled()
})
it("clears automatic article slots when their ad is trashed", async () => {
  mocks.config.mockResolvedValue({
    enabled: true,
    beforeAdId: "1",
    afterAdId: "2",
  })
  const h = harness([[row()]])
  await changeAdLifecycle(
    { id: "1", version: 1, operation: "trash" },
    h.database
  )
  expect(JSON.parse(String(h.writes[1].optionValue))).toMatchObject({
    beforeAdId: "",
    afterAdId: "2",
  })
})
it("public resolution enforces the core enabled setting, status, language and expiry and excludes private fields", async () => {
  for (const data of [
    { ...ad, status: "paused" },
    { ...ad, status: "archived" },
    { ...ad, endsAt: "2000-01-01T00:00:00Z" },
    { ...ad, languageCode: "en" },
  ])
    expect(
      await resolvePublicAd("1", "ar", harness([[row(data)]]).database)
    ).toBeNull()
  const resolved = await resolvePublicAd("1", "ar", harness([[row()]]).database)
  expect(resolved).toMatchObject({ id: "1", altText: "Sponsor offer" })
  expect(resolved).not.toHaveProperty("name")
  expect(resolved).not.toHaveProperty("version")
  expect(mocks.active).not.toHaveBeenCalled()
  mocks.config.mockResolvedValueOnce({ enabled: false })
  const h = harness()
  expect(await resolvePublicAd("1", "ar", h.database)).toBeNull()
  expect(h.select).not.toHaveBeenCalled()
})
it("saves reference-based placements without copying creative content into slots", async () => {
  mocks.config.mockResolvedValue({
    enabled: true,
    customHtml: "legacy",
    imageUrl: "/uploads/old.png",
  })
  const h = harness([[row()]])
  await saveAdPlacements(
    { enabled: true, beforeAdId: "1", afterAdId: "" },
    h.database
  )
  expect(JSON.parse(String(h.writes[0].optionValue))).toMatchObject({
    beforeAdId: "1",
    afterAdId: "",
  })
  expect(h.writes[0].optionName).toBe("ads_settings")
  expect(JSON.parse(String(h.writes[0].optionValue))).not.toHaveProperty("customHtml")
})
