import { FundingPage, fundingMetadata } from "@/components/site/funding/funding-page"
type Props = { params: Promise<{ lang: string }> }
export const dynamic = "force-dynamic"
export async function generateMetadata({ params }: Props) { return fundingMetadata("support", (await params).lang) }
export default async function Page({ params }: Props) { return <FundingPage kind="support" locale={(await params).lang} /> }
