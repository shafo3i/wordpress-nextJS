vi.mock("@/lib/rate-limit", async (load) => ({
  ...await load<typeof import("@/lib/rate-limit")>(),
  checkCmsRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 1, retryAfter: 0 }),
}))
vi.mock("server-only", () => ({}));
vi.mock("@/lib/authMIddleware", () => ({ verifyAdmin: async () => ({ user: { id:"admin",role:"admin" } }) }));
import { beforeEach, describe, expect, it, vi } from "vitest"
import sharp from "sharp"
import { getGlobalSiteLogo, getSiteIconUrl, selectSiteLogo, removeSiteLogo } from "@/services/site-logo.service"
import { normalizeSiteLogo, uploadSiteLogo } from "@/services/site-logo-upload.service"
import {
  siteLogoIdSchema,
  SITE_LOGO_MAX_BYTES,
} from "@/db/schema/cms-site-logo"

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  upload: vi.fn(),
  set: vi.fn(),
}))
vi.mock("@/db", () => ({ db: { select: mocks.select } }))
vi.mock("@/services/media.service", () => ({ uploadMediaFile: mocks.upload }))
vi.mock("@/services/settings.service", () => ({ setOption: mocks.set }))
beforeEach(() => vi.clearAllMocks())
function rows(...values: unknown[][]) {
  mocks.select.mockImplementation(() => ({
    from: () => ({
      where: () => ({ limit: async () => values.shift() || [] }),
    }),
  }))
}
const image = () =>
  sharp({
    create: { width: 320, height: 80, channels: 4, background: "transparent" },
  })
    .png()
    .toBuffer()

describe("Site logo validation and persistence", () => {
  it("emits no icon when none is selected or the selection is removed or missing", async () => {
    rows([])
    expect(await getSiteIconUrl()).toBeNull()
    rows([{ value: "" }])
    expect(await getSiteIconUrl()).toBeNull()
    rows([{ value: "42" }], [])
    expect(await getSiteIconUrl()).toBeNull()
  })
  it("uses the site-wide icon attachment for page metadata", async () => {
    rows([{ value: "42" }], [{ url: "/uploads/icon.png", mime: "image/png" }])
    expect(await getSiteIconUrl()).toBe("/uploads/icon.png")
  })
  it("rejects SVG library selections for the site icon", async () => {
    rows([{ url: "/uploads/icon.svg", mime: "image/svg+xml" }])
    await expect(selectSiteLogo("42", "icon")).rejects.toThrow("admin.settings.logo.invalid_selection")
    expect(mocks.set).not.toHaveBeenCalled()
  })
  it("stores and removes the site icon independently of both logos", async () => {
    rows([{ url: "/uploads/icon.png", mime: "image/png" }])
    expect(await selectSiteLogo("42", "icon")).toEqual({ id: "42", url: "/uploads/icon.png" })
    expect(mocks.set).toHaveBeenCalledWith("site_icon_id", "42")
    await removeSiteLogo("icon")
    expect(mocks.set).toHaveBeenLastCalledWith("site_icon_id", "")
    expect(mocks.set).not.toHaveBeenCalledWith("site_logo_id", expect.anything())
    expect(mocks.set).not.toHaveBeenCalledWith("footer_logo_id", expect.anything())
  })
  it("normalizes uploaded site icons to a square PNG", async () => {
    const buffer = await normalizeSiteLogo(new File([new Uint8Array(await image())], "icon.png"), "icon")
    expect(await sharp(buffer).metadata()).toMatchObject({ format: "png", width: 512, height: 512 })
  })
  it("uploads icons as PNG attachments and saves only the icon option", async () => {
    mocks.upload.mockResolvedValue({ id: 901, url: "/uploads/icon.png" })
    await uploadSiteLogo(new File([new Uint8Array(await image())], "icon.png"), "admin", "icon")
    expect(mocks.upload).toHaveBeenCalledWith(expect.any(Buffer), expect.stringMatching(/^site-icon-.*\.png$/), "image/png", "admin")
    expect(mocks.set).toHaveBeenCalledWith("site_icon_id", "901")
  })
  it("stores footer branding independently of the header", async () => {
    rows([{ url: "/uploads/footer.webp", mime: "image/webp" }], [{ value: "2026/11/footer.webp" }])
    expect(await selectSiteLogo("42", "footer")).toEqual({ id: "42", url: "/uploads/2026/11/footer.webp" })
    expect(mocks.set).toHaveBeenCalledWith("footer_logo_id", "42")
    expect(mocks.set).not.toHaveBeenCalledWith("site_logo_id", expect.anything())
  })
  it("reuses imported library attachments without uploading a duplicate", async () => {
    rows([{url:"https://old.example/wp-content/uploads/2026/11/logo.png",mime:"image/png"}],[{value:"2026/11/logo.png"}])
    expect(await selectSiteLogo("28004")).toEqual({id:"28004",url:"/uploads/2026/11/logo.png"})
    expect(mocks.set).toHaveBeenCalledWith("site_logo_id","28004")
    expect(mocks.upload).not.toHaveBeenCalled()
    rows([{value:"28004"}],[{url:"https://old.example/wp-content/uploads/2026/11/logo.png",mime:"image/png"}],[{value:"2026/11/logo.png"}])
    expect(await getGlobalSiteLogo()).toEqual({id:"28004",url:"/uploads/2026/11/logo.png"})
  })
  it("rejects missing attachments and unsupported library formats without changing the logo", async () => {
    for (const result of [[],[{url:"/uploads/movie.mp4",mime:"video/mp4"}],[{url:"/uploads/logo.svg",mime:"image/svg+xml"}]]) {
      rows(result)
      await expect(selectSiteLogo("42")).rejects.toThrow("admin.settings.logo.invalid_selection")
    }
    await expect(selectSiteLogo("")).rejects.toThrow()
    expect(mocks.set).not.toHaveBeenCalled()
  })
  it("decodes and re-encodes image bytes instead of trusting the file extension", async () => {
    const buffer = await normalizeSiteLogo(
      new File([new Uint8Array(await image())], "unsafe.html", {
        type: "text/html",
      })
    )
    const meta = await sharp(buffer).metadata()
    expect(meta.format).toBe("webp")
    expect(meta.width).toBe(320)
    expect(meta.height).toBe(80)
    expect(meta.exif).toBeUndefined()
  })
  it.each([
    "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
    "<html>not an image</html>",
    "broken image",
  ])("rejects unsafe or invalid image bytes", async (bytes) => {
    await expect(
      normalizeSiteLogo(new File([bytes], "logo.png", { type: "image/png" }))
    ).rejects.toThrow("admin.settings.logo.invalid_file")
    await expect(
      normalizeSiteLogo(new File([bytes], "icon.png", { type: "image/png" }), "icon")
    ).rejects.toThrow("admin.settings.logo.invalid_file")
  })
  it("rejects empty and oversized files before any media write", async () => {
    await expect(
      uploadSiteLogo(new File([], "empty.png"), "user")
    ).rejects.toThrow()
    await expect(
      uploadSiteLogo(
        new File([new Uint8Array(SITE_LOGO_MAX_BYTES + 1)], "large.png"),
        "user"
      )
    ).rejects.toThrow()
    expect(mocks.upload).not.toHaveBeenCalled()
    expect(mocks.set).not.toHaveBeenCalled()
  })
  it("registers the normalized file before storing its attachment ID", async () => {
    mocks.upload.mockResolvedValue({ id: 900, url: "/uploads/logo.webp" })
    expect(
      await uploadSiteLogo(
        new File([new Uint8Array(await image())], "logo.png"),
        "editor"
      )
    ).toEqual({ id: "900", url: "/uploads/logo.webp" })
    expect(mocks.upload).toHaveBeenCalledWith(
      expect.any(Buffer),
      expect.stringMatching(/^site-logo-.*\.webp$/),
      "image/webp",
      "editor"
    )
    expect(mocks.set).toHaveBeenCalledWith("site_logo_id", "900")
  })
  it("distinguishes no global setting from an explicitly removed logo", async () => {
    rows([])
    expect(await getGlobalSiteLogo()).toBeNull()
    rows([{ value: "" }])
    expect(await getGlobalSiteLogo()).toEqual({ id: "", url: "" })
  })
  it.each([
    "javascript:alert(1)",
    "//external.test/logo.png",
    "/uploads/evil\\path.png",
  ])("does not render an unsafe attachment URL", async (url) => {
    rows([{ value: "900" }], [{ url, mime: "image/png" }])
    expect((await getGlobalSiteLogo())?.url).toBe("")
  })
  it("resolves the current attachment and falls back safely if it is missing", async () => {
    rows(
      [{ value: "900" }],
      [{ url: "/uploads/logo.webp", mime: "image/webp" }]
    )
    expect((await getGlobalSiteLogo())?.url).toBe("/uploads/logo.webp")
    rows([{ value: "900" }], [])
    expect((await getGlobalSiteLogo())?.url).toBe("")
  })
  it.each(["0", "-1", "1e3", "invalid", "999999999999999999999999"])(
    "handles invalid IDs without throwing: %s",
    (id) => {
      expect(siteLogoIdSchema.safeParse(id).success).toBe(false)
    }
  )
})
