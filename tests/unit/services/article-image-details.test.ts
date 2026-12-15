import { expect, it, vi } from "vitest"
const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock("@/db", () => ({ db: { select } }))
import { getPostImageAssets } from "@/services/media-images.service"

it("hydrates only the selected attachment's caption, alt text and explicit credit", async () => {
  const responses = [
    [{ postId: BigInt(7), value: "20" }],
    [{ id: BigInt(20), guid: "/uploads/photo.jpg", caption: "Saved caption" }],
    [
      {
        id: BigInt(20),
        key: "_wp_attachment_metadata",
        value: JSON.stringify({ image_meta: { credit: "Imported agency" } }),
      },
      { id: BigInt(20), key: "_pressforge_image_credit", value: "" },
      { id: BigInt(20), key: "_wp_attachment_image_alt", value: "Alternative" },
      { id: BigInt(20), key: "_pressforge_image_attributions", value: JSON.stringify({ ar: { credit: "المصور", caption: "وصف" }, en: { credit: "Agency", caption: "Caption" } }) },
    ],
  ]
  select.mockImplementation(() => {
    const result = Promise.resolve(responses.shift())
    const chain = {
      from: () => chain,
      where: () => chain,
      orderBy: () => chain,
      then: result.then.bind(result),
    }
    return chain
  })
  expect((await getPostImageAssets(["7"])).get("7")).toMatchObject({
    url: "/uploads/photo.jpg",
    caption: "Saved caption",
    altText: "Alternative",
    credit: "",
    attributions: { ar: { credit: "المصور", caption: "وصف" }, en: { credit: "Agency", caption: "Caption" } },
  })
})
