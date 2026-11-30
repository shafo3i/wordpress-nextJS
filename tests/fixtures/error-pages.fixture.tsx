import { createRoot } from "react-dom/client"
import { ErrorPage } from "../../components/site/error-page"
import { ErrorPageProvider } from "../../components/site/error-page/context"
import { errorPageCopy } from "../../lib/error-page"
import ErrorBoundary from "../../app/error"

let root: ReturnType<typeof createRoot>
export function render(locale: "en" | "ar", missing = false, fallback = false) {
  root ??= createRoot(document.getElementById("fixture")!)
  const content = missing ? <ErrorPage kind="missing" /> : <ErrorBoundary error={new Error("SECRET DATABASE QUERY")} retry={() => { document.body.dataset.retried = "true" }} />
  root.render(fallback ? content : <ErrorPageProvider value={{ locale, direction: locale === "ar" ? "rtl" : "ltr", home: locale === "ar" ? "/" : "/en", copy: errorPageCopy(locale) }}>{content}</ErrorPageProvider>)
}
