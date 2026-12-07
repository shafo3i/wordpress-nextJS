import { FundingPage, fundingMetadata } from "@/components/site/funding/funding-page"
export const dynamic = "force-dynamic"
export const generateMetadata = () => fundingMetadata("sponsor")
export default function Page() { return <FundingPage kind="sponsor" /> }
