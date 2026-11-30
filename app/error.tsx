"use client"

import { ErrorPage } from "@/components/site/error-page"

export default function ErrorBoundary({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorPage kind="unexpected" retry={retry} />
}
