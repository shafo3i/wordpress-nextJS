"use client";
import { sanitizeWidgetItem } from "@/lib/widgets/security";
import { widgetAppearancePresentation } from "@/lib/widgets/appearance";
import styles from "./widget-appearance.module.css";

import React from "react";
import type { WidgetItem } from "@/widgets/types";
import type { FrontEndThemeContext } from "@/lib/site-theme";
import type { ContentItem } from "@/lib/site-content";
import { DEFAULT_THEME } from "@/components/site/utils";
import { getWidget } from "@/widgets/registry";

interface SidebarWidgetRendererProps {
  item: WidgetItem;
  theme?: FrontEndThemeContext;
  posts?: ContentItem[];
}

export function SidebarWidgetRenderer({
  item,
  theme = DEFAULT_THEME,
  posts = [],
}: SidebarWidgetRendererProps) {
  const safeItem = sanitizeWidgetItem(item);
  if (!safeItem) return null;
  item = safeItem;
  const activeLocale = theme?.locale || theme?.defaultLocale || "en";

  // If this widget is assigned to a specific language, only render on that language
  if (item.locale && item.locale !== "all" && item.locale !== activeLocale) {
    return null;
  }

  const widget = getWidget(item.type);

  if (!widget || !widget.render) {
    return null;
  }

  const RenderComponent = widget.render;
  const appearance = widgetAppearancePresentation(item.appearance);
  if (!Object.keys(appearance.attributes).length) return <RenderComponent item={item} theme={theme} posts={posts} />;
  return <div className={styles.appearance} {...appearance.attributes} style={appearance.style}><RenderComponent item={item} theme={theme} posts={posts} /></div>;
}
