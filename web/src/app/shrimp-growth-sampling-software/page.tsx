import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/shrimp-growth-sampling-software");

export const metadata = seoMetadata(page!);

export default function ShrimpGrowthSamplingSoftwarePage() {
  return (
    <SeoLandingPage
      path="/shrimp-growth-sampling-software"
      eyebrow="Sampling & Growth Analytics"
      title={["Turn sampling records into", "a pond growth history"]}
      intro="Record average shrimp weight each time you sample. Compare weights over time and check the population estimate before using biomass to plan feed or harvest."
      sections={[
        { title: "Keep the date with each weight", body: "Record average body weight by pond and sample date so the next sample can be compared with it." },
        { title: "Review growth between samples", body: "Average daily gain compares the change in weight with the days between measurements. In the example, shrimp gained 2.1 g over seven days." },
        { title: "Check the inputs to biomass estimates", body: "Review the recent sample, stocking and recorded harvests when interpreting how much shrimp remains in the pond." },
      ]}
      workflow={[
        { step: "1", title: "Technician · Record the sample", body: "Choose the pond and enter the sample date and average weight." },
        { step: "2", title: "Manager · Check the growth history", body: "Compare the new average with the previous sample and check the time between them." },
        { step: "3", title: "Manager · Review the biomass estimate", body: "Check how current the sample and population records are before using the estimate." },
      ]}
      related={[
        { href: "/resources/vannamei-growth-chart", label: "Vannamei growth chart reference", description: "DOC vs target MBW benchmarks, growth curve phases, and targets." },
        { href: "/resources/slow-shrimp-growth-adg-troubleshooting", label: "Slow shrimp growth troubleshooting", description: "What to investigate first when ADG drops or growth stalls." },
        { href: "/resources/vannamei-stocking-density", label: "Vannamei stocking density guide", description: "Stocking limits, aeration requirements, and density impact on growth." },
        { href: "/shrimp-feed-management-software", label: "Shrimp feed management software", description: "Calibrate feed rations and monitor FCR using verified sampling biomass." },
        { href: "/shrimp-water-quality-monitoring-software", label: "Shrimp water quality monitoring software", description: "Analyze how DO, temperature, and nitrogen impact shrimp growth rates." },
        { href: "/shrimp-farm-management-software", label: "Shrimp farm management software", description: "Explore Shrimply's all-in-one shrimp farming management platform." },
        { href: "/resources/shrimp-harvest-tracking", label: "Shrimp harvest tracking guide", description: "Harvest planning, size grading, and buyer negotiation readiness." },
      ]}
    />
  );
}
