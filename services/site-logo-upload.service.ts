import { checkCmsRateLimit } from "@/lib/rate-limit";
import "server-only";
import { verifyAdmin } from "@/lib/authMIddleware";
import sharp from "sharp"
import { randomUUID } from "node:crypto"
import { uploadMediaFile } from "./media.service"
import { setOption } from "./settings.service"
import { SiteLogoError, type SiteLogo } from "./site-logo.service"
import {
  SITE_LOGO_MAX_BYTES,
  siteLogoIdSchema,
  siteLogoOptionName,
  type SiteLogoTarget,
} from "@/db/schema/cms-site-logo"

export async function normalizeSiteLogo(file: File, target: SiteLogoTarget = "header"): Promise<Buffer> {
  if (!file.size || file.size > SITE_LOGO_MAX_BYTES)
    throw new SiteLogoError("admin.settings.logo.invalid_file")
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 16_000_000,
      failOn: "warning",
      animated: false,
    })
    const metadata = await image.metadata()
    if (
      !["png", "jpeg", "webp"].includes(metadata.format || "") ||
      (metadata.pages || 1) > 1 ||
      !metadata.width ||
      !metadata.height
    )
      throw new Error()
    if (target === "icon") return await image.rotate().resize(512, 512, {
      fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 },
    }).png().toBuffer()
    return await image
      .rotate()
      .resize({
        width: 1600,
        height: 800,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 95 })
      .toBuffer()
  } catch {
    throw new SiteLogoError("admin.settings.logo.invalid_file")
  }
}

export async function uploadSiteLogo(
  file: File,
  authorId: string,
  target: SiteLogoTarget = "header"
): Promise<SiteLogo> {
  const rateActor = await verifyAdmin();
  const option = siteLogoOptionName(target);
  await checkCmsRateLimit(rateActor.user.id, "logo-upload");
  const buffer = await normalizeSiteLogo(file, target)
  const icon = target === "icon"
  const item = await uploadMediaFile(
    buffer,
    `${icon ? "site-icon" : "site-logo"}-${randomUUID()}.${icon ? "png" : "webp"}`,
    icon ? "image/png" : "image/webp",
    authorId
  )
  const id = siteLogoIdSchema.parse(String(item.id))
  await setOption(option, id)
  return { id, url: item.url }
}
