"use client"
import { AdSelector } from "@/components/admin/ad-selector"
import { LibraryAd } from "@/components/site/library-ad"
import manifest from "./widget.json"
import type {
  WidgetModule,
  WidgetAdminFormProps,
  WidgetRenderProps,
  WidgetManifest,
} from "../types"

export function AdManagerAdminForm({
  item,
  onChange,
  dict = {},
}: WidgetAdminFormProps) {
  return (
    <AdSelector
      value={String(item.config?.adId || "")}
      onChange={(adId) => onChange({ config: { adId } })}
      dict={dict}
    />
  )
}
export function AdManagerRender({ item, theme }: WidgetRenderProps) {
  return item.config?.adId ? (
    <LibraryAd
      id={String(item.config.adId)}
      locale={theme?.locale || theme?.defaultLocale || ""}
      dict={theme?.dict || {}}
    />
  ) : null
}
export const adManagerWidgetModule: WidgetModule = {
  manifest: manifest as WidgetManifest,
  AdminForm: AdManagerAdminForm,
  render: AdManagerRender,
}
export default adManagerWidgetModule
