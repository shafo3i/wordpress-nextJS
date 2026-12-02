import type { CustomizerSection, SettingGroup } from "../types";


const relatedGroups: SettingGroup[] = ["", "Card"].map((part) => {
  const prefix = `singleRelated${part}`;
  const variable = `--theme-related${part ? "-card" : ""}`;
  return {
    id: part ? "relatedCards" : "related", title: "",
    settings: [
      { id: `${prefix}Border`, type: "toggle", label: "", default: true },
      ...["Top", "Right", "Bottom", "Left"].map((edge) => ({
        id: `${prefix}${edge}`, type: "range" as const, label: "", default: 1,
        min: 0, max: 12, step: 1, unit: "px", cssVar: `${variable}-${edge.toLowerCase()}`, cssUnit: "px",
      })),
      { id: `${prefix}BorderColor`, type: "color", label: "", fallback: "borderColor", cssVar: `${variable}-border` },
      { id: `${prefix}Radius`, type: "range", label: "", default: part ? 8 : 12, min: 0, max: 40, step: 1, unit: "px", cssVar: `${variable}-radius`, cssUnit: "px" },
      { id: `${prefix}Background`, type: "color", label: "", fallback: "surfaceColor", cssVar: `${variable}-bg` },
      ...(part ? [
        { id: "singleRelatedLinkColor", type: "color" as const, label: "", fallback: "headingColor", cssVar: "--theme-related-link" },
        { id: "singleRelatedHoverColor", type: "color" as const, label: "", fallback: "linkHoverColor", cssVar: "--theme-related-hover" },
        { id: "singleRelatedUnderline", type: "toggle" as const, label: "", default: true },
      ] : []),
    ],
  };
});

export const singleSection: CustomizerSection = {
  id: "single",
  title: "Single Article Page",
  titleKey: "admin.customizer.section.single",
  icon: "FileText",
  priority: 70,
  previewPage: "single",
  groups: [
    ...relatedGroups,
    {
      id: "layout",
      title: "Article Page Layout Architecture",
      settings: [
        {
          id: "singleLayout",
          type: "radio-cards",
          label: "Article Page Layout",
          default: "sidebar-right",
          columns: 2,
          options: [
            { value: "sidebar-right", label: "Right Sidebar", note: "Main story (8 cols) + Sidebar (4 cols)", icon: "📰" },
            { value: "sidebar-left", label: "Left Sidebar", note: "Sidebar (4 cols) + Main story (8 cols)", icon: "📑" },
            { value: "full-container", label: "Full Container", note: "Full container width, no sidebar", icon: "📐" },
            { value: "centered", label: "Centered Column", note: "Centered distraction-free column", icon: "📖" },
          ],
        },
        {
          id: "singleContentWidth",
          type: "button-group",
          label: "Reading Column Width",
          description: "Controls text width for centered layouts or full container content.",
          default: "standard",
          columns: 3,
          options: [
            { value: "narrow", label: "Narrow (720px)", note: "Focused" },
            { value: "standard", label: "Standard (900px)", note: "Editorial" },
            { value: "wide", label: "Container (Full)", note: "100% Width" },
          ],
        },
      ],
    },
    {
      id: "frame", title: "", titleKey: "admin.customizer.group.single.frame",
      settings: [
        { id: "singleContentBorder", type: "toggle", label: "", default: true },
        { id: "singleContentRadius", type: "range", label: "", default: 16, min: 0, max: 32, step: 1, unit: "px", cssVar: "--theme-single-content-radius", cssUnit: "px" },
        { id: "singleContentShadow", type: "toggle", label: "", default: true },
        { id: "singleImageBorder", type: "toggle", label: "", default: true },
        { id: "singleImageRadius", type: "range", label: "", default: 0, min: 0, max: 32, step: 1, unit: "px", cssVar: "--theme-single-image-radius", cssUnit: "px" },
        { id: "singleImageCaptionBackground", type: "color", label: "", default: "#ffffff", cssVar: "--theme-single-image-caption-bg" },
        { id: "singleImageCaptionColor", type: "color", label: "", default: "#334155", cssVar: "--theme-single-image-caption-color" },
        { id: "singleDividerBorders", type: "toggle", label: "", default: true },
      ],
    },
    {
      id: "newsletter", title: "", titleKey: "admin.customizer.group.single.newsletter",
      settings: [
        { id: "singleShowNewsletter", type: "toggle", label: "", default: true },
        { id: "singleNewsletterBorder", type: "toggle", label: "", default: true, showIf: { id: "singleShowNewsletter", equals: true } },
        { id: "singleNewsletterRadius", type: "range", label: "", default: 16, min: 0, max: 32, step: 1, unit: "px", cssVar: "--theme-single-newsletter-radius", cssUnit: "px", showIf: { id: "singleShowNewsletter", equals: true } },
        { id: "singleNewsletterShadow", type: "toggle", label: "", default: true, showIf: { id: "singleShowNewsletter", equals: true } },
      ],
    },
    {
      id: "elements",
      title: "Display Elements",
      settings: [
        { id: "singleShowImageCredit", type: "toggle", label: "", default: true },
        { id: "singleShowImageCaption", type: "toggle", label: "", default: true },
        { id: "singleShowTags", type: "toggle", label: "", default: true },
        { id: "singleShowViews", type: "toggle", label: "", default: true },
        {
          id: "singleShowFeaturedImage",
          type: "toggle",
          label: "Featured Header Image",
          description: "Display the primary hero visual below the headline",
          default: true,
        },
        {
          id: "singleShowAuthorAvatar",
          type: "toggle",
          label: "Author Avatar & Byline",
          description: "Show author circle badge and journalist attribution",
          default: true,
        },
        {
          id: "singleShowDate",
          type: "toggle",
          label: "Publication Date",
          description: "Show publication timestamp in article header",
          default: true,
        },
        {
          id: "singleShowReadingTime",
          type: "toggle",
          label: "Reading Time Velocity",
          description: "Show estimated minutes to read badge",
          default: true,
        },
        {
          id: "singleShowShareButtons",
          type: "toggle",
          label: "Social Share Bar",
          description: "Show share buttons beside the article",
          default: true,
        },

        { id: "singleShareFacebook", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
        { id: "singleShareX", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
        { id: "singleShareWhatsapp", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
        { id: "singleShareTelegram", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
        { id: "singleShareLinkedin", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
        { id: "singleShareEmail", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
        { id: "singleShareNative", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
        { id: "singleShareCopy", type: "toggle", label: "", default: true, showIf: { id: "singleShowShareButtons", equals: true } },
      ],
    },
  ],
};
