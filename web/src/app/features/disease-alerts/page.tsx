import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/features/disease-alerts");

export const metadata = seoMetadata(page!);

export default function DiseaseAlertsPage() {
  return (
    <SeoLandingPage
      path="/features/disease-alerts"
      eyebrow="Disease Alerts"
      title={["Disease reports", "near your farm"]}
      intro="Open regional alerts to see the approximate area and status of reports. Compare them with your own pond records when deciding what needs follow-up."
      sections={[
        { title: "Read the report status", body: "An alert tells you what was reported in an area. A suspected report does not establish what is happening in your pond." },
        { title: "See what stays private", body: "The regional view shows the approximate area. Farm names, exact locations, symptoms and losses stay private." },
        { title: "Review the records from your ponds", body: "Check recent water readings, feed tray notes and mortality records. If you are concerned, follow the farm’s reporting and testing procedure." },
      ]}
      faqs={[{ question: "Can a regional alert confirm a disease in my pond?", answer: "Confirmation depends on farm observations and appropriate diagnostic testing. A regional report gives the team context for deciding what to check." }]}
      related={[
        { href: "/shrimp-farm-management-software", label: "Shrimp farm management software", description: "See how disease-risk visibility fits into pond operations and reporting." },
        { href: "/features/water-quality-monitoring", label: "Water quality monitoring", description: "Review pond conditions that can strengthen disease-risk and stress interpretation." },
        { href: "/features/growth-sampling", label: "Growth sampling and mortality tracking", description: "Connect disease alerts with growth movement, appetite, and mortality records." },
        { href: "/resources/shrimp-disease-alerts", label: "Shrimp disease alert guide", description: "Read how alert context supports faster farm response and biosecurity review." },
        { href: "/resources/white-feces-disease-shrimp", label: "White feces disease guide", description: "Learn how symptoms, feed response, and pond records can support disease review." },
        { href: "/orson", label: "Orson AI for risk analysis", description: "See how Orson uses recent pond records to interpret growth, feed, water, and disease signals." },
      ]}
    />
  );
}
