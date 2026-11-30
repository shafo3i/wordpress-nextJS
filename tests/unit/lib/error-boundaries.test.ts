import { expect, it } from "vitest"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ar from "@/templates/language/ar.json"
import en from "@/templates/language/en.json"
import GlobalError from "@/app/global-error"
import NotFound from "@/app/not-found"
import { ErrorPageProvider } from "@/components/site/error-page/context"
import { errorPageCopy } from "@/lib/error-page"

it("root failures render a complete standalone document without exposing the error", () => {
  const html = renderToStaticMarkup(createElement(GlobalError, { error: new Error("secret database credentials"), retry: () => {} }))
  expect(html).toContain('<html lang="en" dir="ltr">')
  expect(html).toContain("<body")
  expect(html).toContain('name="robots" content="noindex"')
  expect(html).not.toContain("secret database credentials")
})

it("404 uses the layout's language and returns to its correct homepage", () => {
  for (const locale of ["ar", "en"]) {
    const html = renderToStaticMarkup(createElement(ErrorPageProvider, {
      value: { locale, direction: locale === "ar" ? "rtl" : "ltr", home: locale === "ar" ? "/" : "/en", copy: errorPageCopy(locale) },
      children: createElement(NotFound),
    }))
    expect(html).toContain(`lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}"`)
    expect(html).toContain(`href="${locale === "ar" ? "/" : "/en"}"`)
    expect(html).toContain(locale === "ar" ? ar["site.errors.not_found_title"] : en["site.errors.not_found_title"])
  }
})
