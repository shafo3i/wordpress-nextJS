"use client"

import { useContext, useState, useSyncExternalStore } from "react"
import { errorPageCopy, errorPageLanguage, errorPageLanguageNames } from "@/lib/error-page"
import { ErrorPageContext } from "./context"
import styles from "./page.module.css"

const subscribe = () => () => {}
const serverLanguage = () => "en" as const
const browserLanguage = () => errorPageLanguage(window.location.pathname, document.documentElement.lang, navigator.language)
// The root layout's language may be unavailable when its replacement document renders.
const emergencyLanguage = () => errorPageLanguage(window.location.pathname, "", navigator.language)

export function ErrorPage({ kind, retry, standalone = false }: {
  kind: "missing" | "unexpected"
  retry?: () => void
  standalone?: boolean
}) {
  const inherited = useContext(ErrorPageContext)
  const detected = useSyncExternalStore(subscribe, standalone ? emergencyLanguage : browserLanguage, serverLanguage)
  const [chosen, setChosen] = useState<"en" | "ar" | null>(null)
  const supplied = inherited
  const locale = chosen || supplied?.locale || detected
  const direction = chosen ? chosen === "ar" ? "rtl" : "ltr" : supplied?.direction || (locale === "ar" ? "rtl" : "ltr")
  const copy = chosen ? errorPageCopy(chosen) : supplied?.copy || errorPageCopy(locale)
  const content = (
    <main className={styles.page} lang={locale} dir={direction}>
      <section className={styles.content} aria-labelledby="error-heading">
        <div className={styles.marker} aria-hidden="true">{kind === "missing" ? "404" : "!"}</div>
        <h1 id="error-heading">{kind === "missing" ? copy.notFoundTitle : copy.errorTitle}</h1>
        <p>{kind === "missing" ? copy.notFoundDescription : copy.errorDescription}</p>
        <div className={styles.actions}>
          {retry && <button type="button" onClick={retry}>{copy.retry}</button>}
          <a href={supplied?.home || `/${locale}`}>{copy.home}</a>
        </div>
        {!supplied && <div className={styles.languages} role="group" aria-label={copy.language}>
          <button type="button" lang="ar" onClick={() => setChosen("ar")} aria-pressed={locale === "ar"}>{errorPageLanguageNames.ar}</button>
          <button type="button" lang="en" onClick={() => setChosen("en")} aria-pressed={locale === "en"}>{errorPageLanguageNames.en}</button>
        </div>}
      </section>
    </main>
  )
  return standalone ? <html lang={locale} dir={direction}><head><title>{copy.errorTitle}</title><meta name="robots" content="noindex" /></head><body style={{ margin: 0 }}>{content}</body></html> : content
}
