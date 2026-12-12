import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { existsSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock("@/app/(admin)/admincp/settings/action", () => ({ removeSettingsLogoAction: vi.fn(), selectSettingsLogoAction: vi.fn() }))
vi.mock("@/components/admin/media-select-modal", () => ({ MediaSelectModal: () => null }))
import { SettingsLogo, useSettingsLogo } from "@/app/(admin)/admincp/settings/_components/settings-logo"
import { identitySection } from "@/lib/customizer/core-sections/identity"
import en from "@/templates/language/en.json"
import ar from "@/templates/language/ar.json"

describe("site icon administration", () => {
  it.each([en, ar])("provides a translated upload, library, preview and remove UI", dict => {
    function Icon() {
      const controller = useSettingsLogo("/uploads/icon.png", undefined, "icon")
      return createElement(SettingsLogo, { controller, dict })
    }
    const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(Icon)))
    expect(html).toContain(dict["admin.settings.site_icon.title"])
    expect(html).toContain('type="file"')
    expect(html).toContain(dict["admin.settings.logo.select_library"])
    expect(html).toContain(dict["admin.settings.site_icon.remove"])
    expect(html).toContain('src="/uploads/icon.png"')
  })
  it("ships no default icon and exposes no obsolete theme URL field", () => {
    expect(existsSync(new URL("../../../app/favicon.ico", import.meta.url))).toBe(false)
    expect(identitySection.groups.flatMap(group => group.settings).some(setting => setting.id === "faviconUrl")).toBe(false)
  })
})
