import type { ReactNode } from "react"
import chrome from "./studio-chrome.module.css"

export function StudioControlHelp({
  children,
  dict,
}: {
  children: ReactNode
  dict?: Record<string, string>
}) {
  if (!children) return null
  return (
    <details className={chrome.help}>
      <summary>{dict?.["admin.common.help"]}</summary>
      <div>{children}</div>
    </details>
  )
}
