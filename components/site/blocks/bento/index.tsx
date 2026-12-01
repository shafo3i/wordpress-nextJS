"use client";
import { PostThumbnail } from "@/components/site/post-thumbnail";


import Link from "next/link";
import { Clock, ArrowRight } from "lucide-react";
import type { ContentItem } from "@/lib/site-content";
import type { FrontEndThemeContext } from "@/lib/site-theme";
import { ThemeSectionHeader } from "@/components/site/section-header";
import { DEFAULT_THEME, formatDate, getExcerpt, isSerifHeading, getPostUrl, getCategoryUrl, t } from "@/components/site/utils";

/**
 * 1. BENTO MEGA-GRID BLOCK (1 Hero Left + 4 Cards Right)
 */
export function MagazineBentoBlock({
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
}: {
  posts: ContentItem[];
  title: string;
  theme?: FrontEndThemeContext;
  showExcerpt?: boolean;
  showAuthor?: boolean;
  showDate?: boolean;
  showCategory?: boolean;
  subtitle?: string;
  linkText?: string;
  linkHref?: string;
}) {
  const isSerif = isSerifHeading(theme);
  const isRtl = theme?.direction === "rtl";

  if (!posts.length) return null;

  const [lead, ...gridItems] = posts;
  const fourCards = gridItems.slice(0, 4);
  const readingMinutes = Math.max(1, Math.ceil((lead.content || lead.excerpt || "").split(/\s+/).length / 200));

  return (
    <section className="space-y-4">
      <ThemeSectionHeader
        title={title}
        subtitle={subtitle}
        linkText={linkText}
        linkHref={linkHref}
        theme={theme}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {lead && (
          <div data-studio-card className="lg:col-span-7 group relative rounded-2xl overflow-hidden min-h-[460px] sm:min-h-[520px] flex flex-col justify-end p-6 sm:p-10 text-theme-overlay shadow-xl transition-all">
            <PostThumbnail sizes="800px" post={lead} theme={theme}
              src={lead.imageUrl}
              alt={lead.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-theme-scrim via-theme-scrim/50 to-transparent opacity-90 group-hover:opacity-95 transition-opacity" />

            <div className="relative z-10 space-y-3.5">
              <div className="flex items-center gap-2">
                {showCategory && lead.categories?.[0] && (
                  <span data-studio-category
                    style={{ backgroundColor: theme.primaryColor }}
                    className="rounded-full px-3 py-1 text-[0.625rem] font-extrabold uppercase tracking-widest text-theme-on-primary shadow-sm flex items-center gap-1.5"
                  >
                    <span className="size-1.5 rounded-full bg-theme-overlay animate-pulse" />
                    {lead.categories[0]}
                  </span>
                )}
                <span className="text-xs text-theme-overlay-muted font-mono flex items-center gap-1">
                  <Clock className="size-3" /> {readingMinutes} {t("site.min_read", theme, "min read")}
                </span>
              </div>

              <Link href={getPostUrl(lead.slug, theme)} className="block">
                <h3 data-studio-title
                  className={`text-2xl sm:text-4xl lg:text-5xl font-black leading-[1.1] tracking-tight text-theme-overlay hover:underline drop-shadow-md ${
                    isSerif ? "font-serif" : "font-sans"
                  }`}
                >
                  {lead.title}
                </h3>
              </Link>

              {showExcerpt && (
                <p data-studio-excerpt className="text-xs sm:text-sm text-theme-overlay-muted line-clamp-3 leading-relaxed max-w-xl">
                  {getExcerpt(lead, 200)}
                </p>
              )}

              <div data-studio-divider="top" className="flex items-center justify-between pt-4 border-t border-theme-overlay/20 text-xs text-theme-overlay-muted">
                <div className="flex items-center gap-2.5">
                  {showAuthor && (
                    <div className="size-7 rounded-full bg-theme-overlay text-theme-scrim font-bold flex items-center justify-center text-[0.625rem]">
                      {lead.authorName.charAt(0)}
                    </div>
                  )}
                  <div>
                    {showAuthor && <span className="font-semibold text-theme-overlay block text-xs">{theme.dict?.[lead.authorName] || lead.authorName}</span>}
                    {showDate && <span className="text-[0.625rem] text-theme-overlay-muted font-mono">{formatDate(lead.date, theme.locale, theme.timeZone)}</span>}
                  </div>
                </div>

                <Link
                  href={getPostUrl(lead.slug, theme)}
                  className="text-theme-overlay rounded-full bg-theme-overlay/20 hover:bg-theme-overlay/30 backdrop-blur-md px-3.5 py-1.5 font-bold text-xs transition-colors flex items-center gap-1.5"
                >
                  {t("site.read_story", theme, "Read Story")} <ArrowRight className={`size-3.5 ${isRtl ? "rotate-180" : ""}`} />
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fourCards.map((item) => (
            <div data-studio-card
              key={item.id}
              className="group relative rounded-xl overflow-hidden min-h-[240px] flex flex-col justify-end p-4 text-theme-overlay shadow-md transition-all hover:-translate-y-1 hover:shadow-xl"
            >
              <PostThumbnail sizes="360px" post={item} theme={theme}
                src={item.imageUrl}
                alt={item.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-theme-scrim/90 via-theme-scrim/40 to-transparent" />

              <div className="relative z-10 space-y-1.5">
                {showCategory && (
                  <span data-studio-category className="rounded bg-theme-scrim/50 backdrop-blur-sm px-2 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wider text-theme-overlay-muted inline-block">
                    {item.categories[0]}
                  </span>
                )}

                <Link href={getPostUrl(item.slug, theme)} className="block">
                  <h4 data-studio-title
                    className={`text-xs sm:text-sm font-bold leading-snug text-theme-overlay line-clamp-2 hover:underline ${
                      isSerif ? "font-serif" : "font-sans"
                    }`}
                  >
                    {item.title}
                  </h4>
                </Link>

                <div className="flex items-center justify-between text-[0.625rem] text-theme-overlay-muted pt-1">
                  {showAuthor && <span>{theme.dict?.[item.authorName] || item.authorName}</span>}
                  {showDate && <span className="font-mono">{formatDate(item.date, theme.locale, theme.timeZone)}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
