"use client"
import { PostThumbnail } from "@/components/site/post-thumbnail"

import Link from "next/link"
import styles from "./broadsheet.module.css"
import type { ContentItem } from "@/lib/site-content"
import type { FrontEndThemeContext } from "@/lib/site-theme"
import { ThemeSectionHeader } from "@/components/site/section-header"
import {
  DEFAULT_THEME,
  formatDate,
  getExcerpt,
  isSerifHeading,
  getPostUrl,
  getCategoryUrl,
  t,
} from "@/components/site/utils"

/**
 * 2. BROADSHEET 3-COLUMN WIRE BLOCK
 */
export function Broadsheet3ColBlock({
  posts,
  title,
  theme = DEFAULT_THEME,
  showExcerpt = true,
  showAuthor = true,
  showDate = true,
  showCategory = true,
  subtitle,
  linkText,
  linkHref,
  showColumnHeaders = false,
  col1Title,
  col2Title,
  col3Title,
}: {
  posts: ContentItem[]
  title: string
  theme?: FrontEndThemeContext
  showExcerpt?: boolean
  showAuthor?: boolean
  showDate?: boolean
  showCategory?: boolean
  subtitle?: string
  linkText?: string
  linkHref?: string
  showColumnHeaders?: boolean
  col1Title?: string
  col2Title?: string
  col3Title?: string
}) {
  const isSerif = isSerifHeading(theme)

  if (!posts.length) return null

  // Keep the lead tied to the current feed and divide the remaining stories
  // evenly. A fixed center index left one side sparse for small categories.
  const centerFeature = posts[0]
  const col1Posts = posts.filter((_, index) => index > 0 && index % 2 === 1)
  const wirePosts = posts.filter((_, index) => index > 0 && index % 2 === 0)
  const col1Item = col1Posts[0]

  const displayCol1 = col1Title
    ? theme.dict?.[col1Title] || col1Title
    : showColumnHeaders
      ? theme.dict?.["site.column_1_regional"]
      : null
  const displayCol2 = col2Title
    ? theme.dict?.[col2Title] || col2Title
    : showColumnHeaders
      ? theme.dict?.["site.column_2_feature"]
      : null
  const displayCol3 = col3Title
    ? theme.dict?.[col3Title] || col3Title
    : showColumnHeaders
      ? theme.dict?.["site.column_3_wire"]
      : null

  const renderSide = (
    items: ContentItem[],
    heading: string | null | undefined
  ) => {
    const [lead, ...briefs] = items
    if (!lead) return null
    return (
      <div data-broadsheet-side className={`${styles.column} space-y-4`}>
        {heading && (
          <div
            data-studio-section-heading
            style={{ borderColor: "var(--theme-border)" }}
            className="border-b pb-1"
          >
            <span
              style={{ color: "var(--theme-muted)" }}
              className="font-mono text-[0.625rem] font-bold tracking-widest uppercase"
            >
              {heading}
            </span>
          </div>
        )}

        {lead && (
          <div data-studio-card className="space-y-2">
            <div data-studio-image className={styles.image}>
              <PostThumbnail
                sizes="360px"
                post={lead}
                theme={theme}
                src={lead.imageUrl}
                alt={lead.title}
                className="h-full w-full object-cover"
              />
            </div>
            {showCategory && lead.categories?.[0] && (
              <span
                data-studio-category
                style={{ color: "var(--theme-primary)" }}
                className="block text-[0.625rem] font-bold tracking-wider uppercase"
              >
                {lead.categories[0]}
              </span>
            )}
            <Link href={getPostUrl(lead.slug, theme)} className="block">
              <h4
                data-studio-title
                style={{ color: "var(--theme-heading)" }}
                className={`text-sm leading-snug font-bold hover:underline ${isSerif ? "font-serif" : "font-sans"}`}
              >
                {lead.title}
              </h4>
            </Link>
            {showExcerpt && (
              <p
                data-studio-excerpt
                style={{ color: "var(--theme-muted)" }}
                className="line-clamp-2 text-xs leading-relaxed"
              >
                {getExcerpt(lead, 90)}
              </p>
            )}
          </div>
        )}

        {briefs.length > 0 && (
          <div
            data-studio-items
            data-studio-divider="top"
            style={{ borderColor: "var(--theme-border)" }}
            className={`${styles.briefs} border-t pt-3`}
          >
            {briefs.map((item) => (
              <div key={item.id} data-studio-divider="bottom">
                <div data-studio-card className="space-y-1 text-xs">
                  {showDate && (
                    <span
                      style={{ color: "var(--theme-muted)" }}
                      className="block font-mono text-[0.625rem]"
                    >
                      {formatDate(item.date, theme.locale, theme.timeZone)}
                    </span>
                  )}
                  <Link
                    data-studio-title
                    href={getPostUrl(item.slug, theme)}
                    style={{ color: "var(--theme-heading)" }}
                    className="block font-semibold hover:underline"
                  >
                    {item.title}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <section className={`${styles.section} space-y-4`}>
      <ThemeSectionHeader
        title={title}
        subtitle={subtitle}
        linkText={linkText}
        linkHref={
          linkHref || (linkText ? getCategoryUrl("all", theme) : undefined)
        }
        theme={theme}
      />

      <div
        style={{ borderColor: "var(--theme-border)" }}
        className={styles.columns}
        data-broadsheet-columns={col1Item ? (wirePosts.length ? 3 : 2) : 1}
      >
        {renderSide(col1Posts, displayCol1)}

        {/* Column 2: Center Major Feature (6 cols) */}
        <div
          data-studio-divider="column"
          className={`${styles.column} ${styles.center} space-y-4`}
        >
          {displayCol2 && (
            <div
              data-studio-section-heading
              style={{ borderColor: "var(--theme-border)" }}
              className="border-b pb-1"
            >
              <span
                style={{ color: "var(--theme-muted)" }}
                className="font-mono text-[0.625rem] font-bold tracking-widest uppercase"
              >
                {displayCol2}
              </span>
            </div>
          )}

          <div data-studio-card className="space-y-4">
            <div data-studio-image className={styles.featureImage}>
              <PostThumbnail
                sizes="800px"
                post={centerFeature}
                theme={theme}
                src={centerFeature.imageUrl}
                alt={centerFeature.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {showCategory && centerFeature.categories?.[0] && (
                  <span
                    data-studio-category
                    style={{ color: "var(--theme-primary)" }}
                    className="text-xs font-black tracking-wider uppercase"
                  >
                    {centerFeature.categories[0]}
                  </span>
                )}
                {showAuthor && (
                  <>
                    <span style={{ color: "var(--theme-muted)" }}>•</span>
                    <span
                      style={{ color: "var(--theme-muted)" }}
                      className="font-mono text-xs"
                    >
                      {t("site.by", theme)}{" "}
                      {theme.dict?.[centerFeature.authorName] ||
                        centerFeature.authorName}
                    </span>
                  </>
                )}
              </div>

              <Link
                href={getPostUrl(centerFeature.slug, theme)}
                className="block"
              >
                <h3
                  data-studio-title
                  style={{ color: "var(--theme-heading)" }}
                  className={`text-2xl leading-tight font-black tracking-tight hover:underline sm:text-3xl ${isSerif ? "font-serif" : "font-sans"}`}
                >
                  {centerFeature.title}
                </h3>
              </Link>

              {showExcerpt && (
                <p
                  data-studio-excerpt
                  style={{ color: "var(--theme-text)" }}
                  className="text-sm leading-relaxed"
                >
                  {getExcerpt(centerFeature, 220)}
                </p>
              )}

              <div
                data-studio-divider="top"
                style={{ borderColor: "var(--theme-border)" }}
                className="flex items-center justify-between border-t pt-2 text-xs"
              >
                {showDate && (
                  <span
                    style={{ color: "var(--theme-muted)" }}
                    className="font-mono"
                  >
                    {formatDate(
                      centerFeature.date,
                      theme.locale,
                      theme.timeZone
                    )}
                  </span>
                )}
                {linkText && (
                  <Link
                    href={getPostUrl(centerFeature.slug, theme)}
                    style={{ color: "var(--theme-primary)" }}
                    className="font-bold hover:underline"
                  >
                    {linkText} {theme.direction === "rtl" ? "←" : "→"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {renderSide(wirePosts, displayCol3)}
      </div>
    </section>
  )
}
