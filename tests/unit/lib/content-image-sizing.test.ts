import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ContentImage } from "@/components/site/content-image"
import { PostThumbnail } from "@/components/site/post-thumbnail"
import type { ContentItem } from "@/lib/site-content"

describe("responsive media delivery", () => {
  it("offers small optimized candidates and auto sizing for lazy thumbnails", () => {
    const html = renderToStaticMarkup(
      createElement(ContentImage, { src: "/uploads/test.jpg", sizes: "64px" })
    )
    expect(html).toContain('sizes="auto, 64px"')
    expect(html).toContain("w=64")
    expect(html).not.toContain('sizes="100vw"')
  })
  it("does not put auto sizing on eager LCP images and preserves fetch priority", () => {
    const html = renderToStaticMarkup(
      createElement(ContentImage, {
        src: "/uploads/test.jpg",
        sizes: "50vw",
        loading: "eager",
        fetchPriority: "high",
      })
    )
    expect(html).toContain('sizes="50vw"')
    expect(html).toContain('fetchPriority="high"')
    expect(html).not.toContain('sizes="auto')
  })
  it("uses attachment dimensions and variants without proxying external media", () => {
    const post = {
      imageWidth: 800,
      imageHeight: 600,
      imageSrcSet:
        "https://media.test/small.jpg 100w, https://media.test/full.jpg 800w",
    } as ContentItem
    const html = renderToStaticMarkup(
      createElement(PostThumbnail, {
        post,
        src: "https://media.test/full.jpg",
        alt: "",
        sizes: "80px",
      })
    )
    expect(html).toContain('width="800"')
    expect(html).toContain('height="600"')
    expect(html).toContain(post.imageSrcSet)
    expect(html).not.toContain("/_next/image")
  })
})
