export type HomepageLayout = "full_width" | "right_sidebar" | "left_sidebar" | "dual_sidebar";

export type BlockDisplayStyle =
  | "category_column"
  | "newsroom_lead"
  | "newsroom_category"
  | "newsroom_strip"
  | "newsroom_newspaper"
  | "newsroom_portal"
  | "lead_story_grid"
  | "headlines_grid"
  | "compact_posts"
  | "headline_cover"
  | "bento"
  | "lead_side_list"
  | "lead_right_side_list"
  | "grid_3"
  | "grid_4"
  | "list_thumb_left"
  | "list_thumb_right"
  | "hero_slider"
  | "featured_slider"
  | "broadsheet_wire"
  | "overlay_cards"
  | "minimal_text"
  | "breaking_bar"
  | "dual_columns"
  | "numbered_strip"
  | "split_cover"
  | "cards_carousel";

export type ImageRatio = "landscape" | "square" | "portrait" | "none";

export type HomepageBlockType =
  | "category_column"
  | "newsroom"
  | "lead_story_grid"
  | "headlines_grid"
  | "recent_posts"
  | "popular_posts"
  | "headline_slider"
  | "magazine_bento"
  | "broadsheet_3col"
  | "hero_slider"
  | "featured_hero_slider"
  | "big_lead_side_list"
  | "news_list"
  | "visual_grid"
  | "category_grid"
  | "tabbed_block"
  | "trending"
  | "opinion"
  | "newsletter"
  | "multimedia"
  | "video_player"
  | "breaking_ticker"
  | "dual_category_columns"
  | "compact_numbered_grid"
  | "split_hero_feature"
  | "multi_card_carousel"
  | "hero"; // backwards compatibility alias for big_lead_side_list

export type HomepageBlock = {
  mediaUrl?: string;
  id: string;
  type: HomepageBlockType;
  title: string;
  titles?: Record<string, string>;
  enabled: boolean;
  categorySlug?: string;
  categoryId?: string;
  contentLocale?: string;
  sortOrder?: "newest" | "oldest" | "popular";
  autoplay?: boolean;
  rotationInterval?: number;
  featuredOnly?: boolean;
  postCount?: number;
  order: number;
  // News Display Presentation Controls
  displayStyle?: BlockDisplayStyle;
  imageRatio?: ImageRatio;
  showTitle?: boolean;
  showExcerpt?: boolean;
  showAuthor?: boolean;
  showDate?: boolean;
  showCategory?: boolean;
  subtitle?: string;
  subtitles?: Record<string, string>;
  linkText?: string;
  linkHref?: string;
  showCategoryLink?: boolean;
  showColumnHeaders?: boolean;
  col1Title?: string;
  col2Title?: string;
  col3Title?: string;
};

export type ColumnWidth = "12/12" | "6/12" | "8/12" | "4/12" | "3/12";

export type RowPreset = "1/1" | "1/2_1/2" | "2/3_1/3" | "1/3_2/3" | "1/3_1/3_1/3" | "1/4_1/2_1/4";

export type BuilderItem =
  | { id: string; type: "block"; block: HomepageBlock }
  | {
      id: string;
      type: "widget";
      widgetId: string;
      title?: string;
      config?: Record<string, any>;
      locale?: string;
    };

export interface PageBuilderColumn {
  id: string;
  width: ColumnWidth;
  items: BuilderItem[];
}

export interface PageBuilderRow {
  id: string;
  preset: RowPreset;
  columns: PageBuilderColumn[];
}

export interface PageBuilderSection {
  id: string;
  title?: string;
  titles?: Record<string, string>;
  container: "boxed" | "full";
  paddingY: "none" | "sm" | "md" | "lg";
  backgroundColor?: string;
  rows: PageBuilderRow[];
}

export type HomepageSettings = {
  sidebarWidth?: number | null;
  columnGap?: number | null;
  stickySidebars?: boolean;
  layout: HomepageLayout;
  blocks: HomepageBlock[];
  sections?: PageBuilderSection[];
};

export function getColumnSpanClass(width: ColumnWidth): string {
  switch (width) {
    case "12/12":
      return "col-span-12";
    case "8/12":
      return "col-span-12 lg:col-span-8";
    case "6/12":
      return "col-span-12 md:col-span-6";
    case "4/12":
      return "col-span-12 md:col-span-4";
    case "3/12":
      return "col-span-12 sm:col-span-6 lg:col-span-3";
    default:
      return "col-span-12";
  }
}

export function normalizeHomepageSettings(settings: HomepageSettings): {
  layout: HomepageLayout;
  blocks: HomepageBlock[];
  sections: PageBuilderSection[];
} {
  if (settings.sections && settings.sections.length > 0) {
    return {
      layout: settings.layout,
      blocks: settings.blocks || [],
      sections: settings.sections,
    };
  }

  // Convert legacy flat blocks into single-column rows inside a default section
  const rows: PageBuilderRow[] = (settings.blocks || []).map((block) => ({
    id: `row-${block.id}`,
    preset: "1/1",
    columns: [
      {
        id: `col-${block.id}`,
        width: "12/12",
        items: [{ id: `item-${block.id}`, type: "block", block }],
      },
    ],
  }));

  const defaultSection: PageBuilderSection = {
    id: "sec-default",
    title: "",
    container: "boxed",
    paddingY: "md",
    rows,
  };

  return {
    layout: settings.layout,
    blocks: settings.blocks || [],
    sections: rows.length > 0 ? [defaultSection] : [],
  };
}

export function flattenSectionsToBlocks(sections: PageBuilderSection[]): HomepageBlock[] {
  const blocks: HomepageBlock[] = [];
  let order = 1;
  for (const sec of sections) {
    for (const row of sec.rows) {
      for (const col of row.columns) {
        for (const item of col.items) {
          if (item.type === "block" && item.block) {
            blocks.push({ ...item.block, order: order++ });
          }
        }
      }
    }
  }
  return blocks;
}

// Signature defaults per theme
export const THEME_DEFAULT_SETTINGS: Record<string, HomepageSettings> = {
  "ledger-magazine": {
    layout: "full_width",
    blocks: [
      {
        id: "block-bento",
        type: "magazine_bento",
        displayStyle: "bento",
        title: "Top Stories Mega-Bento",
        enabled: true,
        categorySlug: "all",
        postCount: 5,
        order: 1,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-slider",
        type: "hero_slider",
        displayStyle: "hero_slider",
        title: "Featured Spotlight Carousel",
        enabled: true,
        categorySlug: "all",
        postCount: 5,
        order: 2,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-trending",
        type: "trending",
        title: "High Velocity Trending",
        enabled: true,
        categorySlug: "all",
        postCount: 5,
        order: 3,
        showExcerpt: false,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-tabbed",
        type: "tabbed_block",
        title: "Topic Switcher Hub",
        enabled: true,
        categorySlug: "all",
        postCount: 4,
        order: 4,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-visual",
        type: "visual_grid",
        displayStyle: "overlay_cards",
        title: "Visual Magazine Gallery",
        enabled: true,
        categorySlug: "technology",
        postCount: 3,
        order: 5,
        showExcerpt: false,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-media",
        type: "multimedia",
        title: "Broadcast & Podcast Hub",
        enabled: true,
        order: 6,
      },
      {
        id: "block-list",
        type: "news_list",
        displayStyle: "list_thumb_left",
        title: "Latest Newsroom Dispatch",
        enabled: true,
        categorySlug: "all",
        postCount: 4,
        order: 7,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-newslt",
        type: "newsletter",
        title: "Executive Daily Briefing",
        enabled: true,
        order: 8,
      },
    ],
  },
  "ledger-classic": {
    layout: "right_sidebar",
    blocks: [
      {
        id: "block-broadsheet",
        type: "broadsheet_3col",
        displayStyle: "broadsheet_wire",
        title: "Front Page Editorial Dispatch",
        enabled: true,
        categorySlug: "all",
        postCount: 6,
        order: 1,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-lead-side",
        type: "big_lead_side_list",
        displayStyle: "lead_side_list",
        title: "In-Depth Investigations",
        enabled: true,
        categorySlug: "business",
        postCount: 4,
        order: 2,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-trending",
        type: "trending",
        title: "Most Read Across The Desk",
        enabled: true,
        categorySlug: "all",
        postCount: 5,
        order: 3,
        showExcerpt: false,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-news-list",
        type: "news_list",
        displayStyle: "list_thumb_left",
        title: "Chronological Wire Feed",
        enabled: true,
        categorySlug: "all",
        postCount: 4,
        order: 4,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-opinion",
        type: "opinion",
        title: "Editorial Board & Voices",
        enabled: true,
        categorySlug: "opinion",
        postCount: 3,
        order: 5,
      },
      {
        id: "block-newsletter",
        type: "newsletter",
        title: "The Morning Broadside",
        enabled: true,
        order: 6,
      },
    ],
  },
  "ledger-dark": {
    layout: "dual_sidebar",
    blocks: [
      {
        id: "block-bento",
        type: "magazine_bento",
        displayStyle: "bento",
        title: "Global Intelligence Bento",
        enabled: true,
        categorySlug: "all",
        postCount: 5,
        order: 1,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-trending",
        type: "trending",
        title: "Live Market Movers",
        enabled: true,
        categorySlug: "all",
        postCount: 5,
        order: 2,
      },
      {
        id: "block-visual",
        type: "visual_grid",
        displayStyle: "overlay_cards",
        title: "Cyber & Tech Innovations",
        enabled: true,
        categorySlug: "technology",
        postCount: 3,
        order: 3,
        showExcerpt: false,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-news-list",
        type: "news_list",
        displayStyle: "list_thumb_left",
        title: "Real-Time Terminal Feed",
        enabled: true,
        categorySlug: "all",
        postCount: 4,
        order: 4,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-media",
        type: "multimedia",
        title: "Market Audio Stream",
        enabled: true,
        order: 5,
      },
    ],
  },
  "ledger-reader": {
    layout: "full_width",
    blocks: [
      {
        id: "block-lead-side",
        type: "big_lead_side_list",
        displayStyle: "lead_side_list",
        title: "Featured Longform Essays",
        enabled: true,
        categorySlug: "all",
        postCount: 4,
        order: 1,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-news-list",
        type: "news_list",
        displayStyle: "minimal_text",
        title: "Curated Reading Feed",
        enabled: true,
        categorySlug: "all",
        postCount: 6,
        order: 2,
        showExcerpt: true,
        showAuthor: true,
        showDate: true,
        showCategory: true,
      },
      {
        id: "block-opinion",
        type: "opinion",
        title: "Literary Commentary & Analysis",
        enabled: true,
        categorySlug: "opinion",
        postCount: 3,
        order: 3,
      },
      {
        id: "block-newsletter",
        type: "newsletter",
        title: "The Weekend Reader Digest",
        enabled: true,
        order: 4,
      },
    ],
  },
};

export const DEFAULT_HOMEPAGE_SETTINGS: HomepageSettings =
  THEME_DEFAULT_SETTINGS["ledger-classic"];

export function getThemeDefaultSettings(themeSlug: string): HomepageSettings {
  if (themeSlug === "pressforge-newsroom") return {
    layout: "full_width",
    blocks: [{ id: "newsroom-lead", type: "newsroom", displayStyle: "newsroom_lead", title: "", enabled: true, order: 1, postCount: 10, showAuthor: false, showDate: false, showCategory: false, showExcerpt: true }],
  };
  return THEME_DEFAULT_SETTINGS[themeSlug] || DEFAULT_HOMEPAGE_SETTINGS;
}
