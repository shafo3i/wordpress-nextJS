import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { verifyPostEditor } from "@/lib/authMIddleware"
import { autosaveDocumentKey } from "@/db/schema/cms-post-autosave"
import { getPostAutosave } from "@/services/post-autosave.service"
import { getMediaItemDetails } from "@/services/media-details.service"
import { getAllCategoriesOptions } from "@/services/post.service"
import { getFrontEndThemeContext } from "@/lib/site-theme"
import { PostTemplate } from "@/components/site/templates/post-template"
import type { ContentItem } from "@/lib/site-content"
import { safeMediaUrl } from "@/lib/post-media"
import { getAllWidgetAreas } from "@/lib/widgets/db"
import { getArticleNewsletter } from "@/lib/newsletter/presentation"
import { initActivePlugins } from "@/lib/plugins/loader"
import { renderArticleAds } from "@/services/article-ads.service"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Private editor recovery only; never relax the public published-post query. */
export default async function EditorPreview({ searchParams }: {
  searchParams: Promise<{ document?: string }>
}) {
  const session = await verifyPostEditor()
  const key = autosaveDocumentKey.safeParse((await searchParams).document)
  if (!key.success) notFound()
  const record = await getPostAutosave(session.user.id, key.data)
  if (!record) notFound()
  const snapshot = record.snapshot
  const [theme, categories, image, widgetAreas] = await Promise.all([
    getFrontEndThemeContext({ locale: snapshot.languageCode, currentPath: "/editor-preview" }),
    getAllCategoriesOptions(snapshot.languageCode),
    /^[1-9]\d*$/.test(snapshot.featuredImageId) && Number.isSafeInteger(Number(snapshot.featuredImageId))
      ? getMediaItemDetails(Number(snapshot.featuredImageId)) : null,
    getAllWidgetAreas(),
  ])
  const imageUrl = image?.mimeType.startsWith("image/") ? safeMediaUrl(image.url) || "" : ""
  const article: ContentItem = {
    id: record.draftPostId || (key.data.startsWith("post:") ? key.data.slice(5) : ""),
    title: snapshot.title, slug: snapshot.customSlug, content: snapshot.content,
    excerpt: snapshot.excerpt, date: new Date(record.savedAt), authorName: session.user.name || "",
    categories: categories.filter(category => snapshot.selectedCategories.includes(category.slug)).map(category => category.name),
    tags: snapshot.tagList, imageUrl, hasFeaturedImage: Boolean(imageUrl),
    featuredVideoUrl: snapshot.featuredVideoUrl, locale: snapshot.languageCode,
    imageCaption: image?.caption, imageCredit: image?.credit, imageAttributions: image?.attributions, imageAlt: image?.altText,
    imageWidth: image?.width, imageHeight: image?.height,
  }
  const [plugins, newsletter] = await Promise.all([
    initActivePlugins(), getArticleNewsletter(snapshot.languageCode),
  ])
  const content = await renderArticleAds(await plugins.applyFilters("the_content", article.content, { article, theme }), { theme })
  const area = (id: string) => widgetAreas.find(item => item.id === id)?.items || []
  return <PostTemplate article={{ ...article, content }} theme={theme} relatedPosts={[]}
    trackViews={false} newsletter={newsletter} sidebarWidgets={area("sidebar_primary")}
    footerWidgets={{ col1: area("footer_1"), col2: area("footer_2"), col3: area("footer_3"), col4: area("footer_4") }} />
}
