"use client"

import { createContext } from "react"
import type { ErrorPageContextValue } from "@/lib/error-page"

export const ErrorPageContext = createContext<ErrorPageContextValue | null>(null)

export function ErrorPageProvider({ value, children }: { value: ErrorPageContextValue; children: React.ReactNode }) {
  return <ErrorPageContext.Provider value={value}>{children}</ErrorPageContext.Provider>
}
