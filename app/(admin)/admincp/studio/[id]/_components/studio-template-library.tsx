"use client"

import { useEffect, useId, useRef, useState } from "react"
import { LayoutTemplate, X, ArrowRight } from "lucide-react"
import type { createStarterTemplateElements } from "@/lib/studio/tree-helpers"
import type { StudioCategory } from "@/lib/studio/content"
import chrome from "./studio-chrome.module.css"
import styles from "./studio-template-library.module.css"

type TemplateId = Parameters<typeof createStarterTemplateElements>[0]
type Options = Parameters<typeof createStarterTemplateElements>[1]
const templates: TemplateId[] = ["newspaper_home", "news_portal", "category_columns", "magazine_home", "broadsheet_home", "editorial_portal", "landing_showcase"]

/** Content-only diagrams; templates do not replace the site's header or footer. */
function TemplateDiagram({ id }: { id: TemplateId }) {
  const image = (x: number, y: number, w: number, h: number) => <g><rect x={x} y={y} width={w} height={h} rx="2" fill="currentColor" opacity=".13" /><path d={`M${x + 5} ${y + h - 5}l${w / 4} -${h / 3} ${w / 5} ${h / 5} ${w / 4} -${h / 2}`} fill="none" stroke="currentColor" opacity=".3" /></g>
  const text = (x: number, y: number, w: number, lines = 2) => Array.from({ length: lines }, (_, i) => <rect key={i} x={x} y={y + i * 5} width={w * (i === lines - 1 ? .7 : 1)} height="2" rx="1" fill="currentColor" opacity={i ? ".22" : ".6"} />)
  const card = (x: number, y: number, w: number, h: number) => <g>{image(x, y, w, h)}{text(x, y + h + 5, w)}</g>
  const sidebar = <g>{text(232, 12, 64, 1)}{card(232, 22, 64, 38)}{[80, 97, 114, 131].map(y => <g key={y}>{text(232, y, 64)}<path d={`M232 ${y + 12}h64`} stroke="currentColor" opacity=".12" /></g>)}</g>
  return <svg viewBox="0 0 310 220" fill="none" aria-hidden="true" className={styles.diagram}>
    {id === "category_columns" ? [12, 87, 162, 237].map(x => <g key={x}>{text(x, 14, 60, 1)}{card(x, 25, 60, 48)}{[94, 122, 150, 178].map(y => <g key={y}>{image(x, y, 20, 16)}{text(x + 25, y + 3, 35)}</g>)}</g>) : id === "landing_showcase" ? <>{text(16, 35, 125, 4)}{image(166, 16, 128, 90)}<rect x="16" y="74" width="55" height="16" fill="currentColor" opacity=".45" />{[16, 112, 208].map(x => <g key={x}>{image(x, 137, 32, 26)}{text(x, 173, 75, 3)}</g>)}</> : <>
      {id === "newspaper_home" || id === "broadsheet_home" ? <>{text(12, 17, 65, 5)}{image(87, 12, 129, 83)}{[12, 83, 154].map(x => <g key={x}>{text(x, 112, 62, 3)}</g>)}</> : id === "news_portal" ? <>{image(12, 12, 104, 99)}<rect x="12" y="68" width="104" height="43" fill="currentColor" opacity=".5" />{[15, 41, 67, 93].map(y => <g key={y}>{image(126, y, 24, 18)}{text(156, y + 3, 60, 3)}</g>)}</> : id === "magazine_home" ? <>{image(12, 12, 128, 98)}{[12, 65].map(y => <g key={y}>{image(150, y, 66, 42)}</g>)}</> : <>{[12, 82, 152].map(x => <g key={x}>{card(x, 12, 62, 52)}{text(x, 95, 62, 4)}</g>)}</>}
      {sidebar}<path d="M224 12v132" stroke="currentColor" opacity=".16" />
      {[12, 111, 210].map(x => <g key={x}><path d={`M${x} 156h86`} stroke="currentColor" opacity=".3" />{card(x, 164, 86, 31)}{text(x, 211, 86, 1)}</g>)}
    </>}
  </svg>
}

export function StudioTemplateLibrary({ categories, locale, dict = {}, direction, onClose, onInsert }: {
  categories: StudioCategory[]; locale: string; dict?: Record<string, string>; direction: "rtl" | "ltr"
  onClose: () => void; onInsert: (id: TemplateId, options?: Options) => void
}) {
  const [selected, setSelected] = useState<TemplateId>("newspaper_home")
  const [feeds, setFeeds] = useState<string[]>(["", "", "", "", ""])
  const dialog = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const editorial = selected === "newspaper_home" || selected === "news_portal"
  const t = (key: string) => dict[`admin.studio.template.${key}`] || ""
  const slots = editorial ? ["lead_feed", "sidebar_feed", "section_one", "section_two", "section_three"] : selected === "category_columns" ? ["column_one", "column_two", "column_three", "column_four"] : []
  const choices = categories.filter(category => !category.locale || category.locale === locale)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialog.current?.querySelector<HTMLButtonElement>("button[data-template]")?.focus()
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); return }
      if (event.key !== "Tab") return
      const nodes = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled),select:not(:disabled),[tabindex='0']") || [])
      const index = nodes.indexOf(document.activeElement as HTMLElement)
      if (event.shiftKey && index <= 0) { event.preventDefault(); nodes.at(-1)?.focus() }
      else if (!event.shiftKey && (index === nodes.length - 1 || index < 0)) { event.preventDefault(); nodes[0]?.focus() }
    }
    document.addEventListener("keydown", keydown)
    return () => { document.removeEventListener("keydown", keydown); previous?.focus() }
  }, [onClose])
  return <div className={styles.backdrop}>
    <div ref={dialog} className={`${chrome.panel} ${styles.dialog}`} role="dialog" aria-modal="true" aria-labelledby={titleId} dir={direction}>
      <header className={styles.header}><h2 id={titleId}><LayoutTemplate size={18} />{dict["admin.studio.templates_library"]}</h2><button type="button" onClick={onClose} aria-label={t("close")}><X size={18} /></button></header>
      <div className={styles.body}>
        <div className={styles.catalog}>
          {templates.map(id => <button data-template={id} key={id} type="button" className={styles.tile} aria-pressed={selected === id} onClick={() => { setSelected(id); setFeeds(["", "", "", "", ""]) }}>
            <TemplateDiagram id={id} /><strong>{t(id)}</strong>
          </button>)}
        </div>
        <div className={styles.details}>
          <div className={styles.preview}><TemplateDiagram id={selected} /></div>
          <h3>{t(selected)}</h3><p>{t(`${selected}_desc`)}</p>
          {slots.length > 0 && <fieldset className={styles.feeds}><legend>{t("assign_categories")}</legend>{slots.map((slot, index) => <label key={slot}>{t(slot)}<select value={feeds[index] || ""} onChange={event => setFeeds(current => current.map((feed, i) => i === index ? event.target.value : feed))}>
            <option value="">{t(editorial && index === 0 ? "latest_feed" : "choose_category")}</option>
            {choices.map(category => <option key={category.id} value={category.slug}>{category.name}</option>)}
          </select></label>)}</fieldset>}
          <button type="button" className={styles.insert} onClick={() => onInsert(selected, { categories: feeds, locale })}>{t("insert")}<ArrowRight size={16} /></button>
        </div>
      </div>
    </div>
  </div>
}
