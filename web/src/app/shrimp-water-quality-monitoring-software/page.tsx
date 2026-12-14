import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/shrimp-water-quality-monitoring-software");

export const metadata = seoMetadata(page!);

export default function ShrimpWaterQualityMonitoringSoftwarePage() {
  return (
    <SeoLandingPage
      path="/shrimp-water-quality-monitoring-software"
      eyebrow="Water Quality & Environmental Monitoring"
      title={["Shrimp pond water quality monitoring,", "made simple."]}
      intro="Keep water readings and lab results together by pond. Use the readings from the same time of day to spot changes that need a second measurement."
      sections={[
        { title: "Record the time and pond", body: "Add dissolved oxygen, pH, temperature and salinity with the measurement time. A morning reading and an afternoon reading describe different points in the day." },
        { title: "Keep lab results with the pond history", body: "Record results such as alkalinity, ammonia and nitrite so the team can find them alongside field readings." },
        { title: "Compare the readings with other records", body: "Check what changed in feed, tray observations or sampling on the same days. Ask for a fresh measurement when the existing record is missing or uncertain." },
      ]}
      workflow={[
        { step: "1", title: "Technician · Log the measurement", body: "Select the pond and record the time, value and unit." },
        { step: "2", title: "Manager · Check comparable readings", body: "Compare recent morning readings with earlier mornings and review the afternoon log separately." },
        { step: "3", title: "Technician · Follow up at the pond", body: "Record the repeat reading so the next shift can see both results." },
      ]}
      related={[
        { href: "/resources/vannamei-water-quality-parameters", label: "Vannamei water quality reference", description: "Target ranges, warning signs, and the pond context that changes risk." },
        { href: "/resources/water-quality-trends", label: "Water quality trends guide", description: "Reviewing DO, pH, salinity, ammonia, and trend directions over time." },
        { href: "/resources/shrimp-pond-water-colour-algae", label: "Shrimp pond water colour & algae", description: "Learn what green, brown, or clear water indicates about phytoplankton blooms." },
        { href: "/shrimp-feed-management-software", label: "Shrimp feed management software", description: "Connect water quality stability with feeding rates and appetite response." },
        { href: "/shrimp-growth-sampling-software", label: "Shrimp growth & sampling software", description: "Analyze how environmental parameters directly impact ADG and biomass." },
        { href: "/shrimp-farm-management-software", label: "Shrimp farm management software", description: "Explore the complete farm operations and reporting platform." },
        { href: "/features/disease-alerts", label: "Shrimp disease alerts software", description: "Early warning signals and biosecurity tracking across ponds." },
      ]}
    />
  );
}
