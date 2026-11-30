"use client"

import { ErrorPage } from "@/components/site/error-page"

export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorPage kind="unexpected" retry={retry} standalone />
}
