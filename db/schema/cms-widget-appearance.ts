import { z } from "zod"
import { studioColorSchema } from "./cms-studio-design"

const edge = z.number().finite().min(0).max(20).optional()
export const widgetAppearanceSchema = z.object({
  background: studioColorSchema.optional(),
  textColor: studioColorSchema.optional(),
  titleColor: studioColorSchema.optional(),
  linkColor: studioColorSchema.optional(),
  hoverColor: studioColorSchema.optional(),
  hoverStyle: z
    .enum(["none", "underline", "color", "underline-color"])
    .optional(),
  borderStyle: z.enum(["none", "solid", "dashed", "dotted"]).optional(),
  borderColor: studioColorSchema.optional(),
  borderTop: edge,
  borderRight: edge,
  borderBottom: edge,
  borderLeft: edge,
  radius: z.number().finite().min(0).max(200).optional(),
  titleDivider: z.boolean().optional(),
  postDividers: z.boolean().optional(),
  dividerColor: studioColorSchema.optional(),
})
export type WidgetAppearance = z.infer<typeof widgetAppearanceSchema>
