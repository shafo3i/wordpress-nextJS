import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
vi.mock("next/navigation", () => ({ usePathname: () => "/" }))
vi.mock("next/link", () => ({ default: ({ children, ...props }: { children: React.ReactNode }) => createElement("a", props, children) }))
import { SiteHeader } from "@/components/site/header/site-header"
import { DEFAULT_THEME } from "@/components/site/utils"
import type { ThemeMods } from "@/lib/themes/types"

const render = (headerLayout: ThemeMods["headerLayout"], withMenu = true) => renderToStaticMarkup(createElement(SiteHeader, {
  theme: { ...DEFAULT_THEME, siteTitle: "Publication", siteTagline: "CMS statement", headerDate: "2026-12-10T12:00:00.000Z", mods: { headerLayout }, primaryNav: withMenu ? [{ id: "home", title: "Home", url: "/", order: 0 }] : [] },
}))

describe("header compositions", () => {
  it.each(["minimal", "centered", "inline-news"] as const)("places the %s brand inside navigation rather than a separate masthead", layout => {
    const html = render(layout)
    const nav = html.slice(html.indexOf("<nav"), html.indexOf("</nav>"))
    expect(nav).toContain("Publication")
    expect(html).not.toContain("data-masthead-publication")
    expect(html.match(/Publication/g)).toHaveLength(1)
  })
  it.each(["minimal", "centered", "inline-news"] as const)("keeps the %s identity when no menu is assigned", layout => {
    expect(render(layout, false)).toContain("Publication")
  })
  it.each(["classic", "magazine"] as const)("keeps the %s brand outside the navigation row", layout => {
    const html = render(layout)
    expect(html.indexOf("Publication")).toBeLessThan(html.indexOf("<nav"))
    expect(html).toContain("data-masthead-publication")
    expect(html.match(/CMS statement/g)).toHaveLength(1)
  })
  it("places the network utility rail after the primary navigation", () => {
    const html = render("centered")
    expect(html.indexOf("data-header-utility-rail")).toBeGreaterThan(html.indexOf("</nav>"))
  })
})
