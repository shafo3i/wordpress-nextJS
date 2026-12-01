import { createRoot } from "react-dom/client"
import { ContentImage } from "../../components/site/content-image"
import { PostThumbnail } from "../../components/site/post-thumbnail"
import type { ContentItem } from "../../lib/site-content"
export function render() {
  const post = { imageWidth: 1200, imageHeight: 675 } as ContentItem
  createRoot(document.getElementById("fixture")!).render(
    <>
      <PostThumbnail
        post={post}
        src="/uploads/thumb.jpg"
        sizes="64px"
        alt="Small thumbnail"
        className="thumb"
      />
      <ContentImage
        src="/uploads/hero.jpg"
        alt="Lead image"
        width={1200}
        height={675}
        sizes="50vw"
        loading="eager"
        fetchPriority="high"
        style={{ width: "50vw", height: "auto" }}
      />
      <ContentImage
        src="/uploads/logo.png"
        alt="Logo"
        width={96}
        height={96}
        sizes="96px"
        loading="eager"
        style={{ width: 96, height: "auto" }}
      />
    </>
  )
}
