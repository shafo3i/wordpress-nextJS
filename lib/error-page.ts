import en from "@/templates/language/en.json"
import ar from "@/templates/language/ar.json"

export const errorPageLanguageNames = { en: en["language.native_name"], ar: ar["language.native_name"] }

export function errorPageLanguage(path: string, documentLanguage: string, browserLanguage: string): "en" | "ar" {
  const prefix = path.split("/")[1]
  if (prefix === "en" || prefix === "ar") return prefix
  const hint = (documentLanguage || browserLanguage).split("-")[0]
  return hint === "ar" ? "ar" : "en"
}

export function errorPageCopy(locale: string, dict: Record<string, string> = {}) {
  const template: Record<string, string> = locale === "ar" ? ar : en
  const text = (key: string) => dict[`site.errors.${key}`] || template[`site.errors.${key}`]
  return {
    notFoundTitle: text("not_found_title"),
    notFoundDescription: text("not_found_description"),
    errorTitle: text("unexpected_title"),
    errorDescription: text("unexpected_description"),
    home: text("home"), retry: text("retry"), language: text("language"),
  }
}

export type ErrorPageContextValue = {
  locale: string
  direction: "rtl" | "ltr"
  home: string
  copy: ReturnType<typeof errorPageCopy>
}
