import { FundingPage, fundingMetadata } from "@/components/site/funding/funding-page"
export const dynamic = "force-dynamic"
export const generateMetadata = () => fundingMetadata("support")
export default function Page() { return <FundingPage kind="support" /> }
