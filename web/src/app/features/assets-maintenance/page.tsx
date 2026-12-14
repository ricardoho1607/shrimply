import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/features/assets-maintenance")!;

export const metadata = seoMetadata(page);

export default function AssetsMaintenancePage() {
  return (
    <SeoLandingPage
      path={page.path}
      eyebrow="Assets & maintenance"
      title={["Track farm equipment,", "from scan to service."]}
      intro={page.description}
      sections={[
        { title: "Identify the right machine", body: "Two paddlewheels can look identical. Scan the label on the unit beside you to open its details before logging a repair." },
        { title: "Follow a transfer", body: "Record who receives a pump when it moves to another pond. When it comes back, mark the return to storage." },
        { title: "Review past repairs", body: "Check the condition before and after each service. Parts used, labour hours and costs help you compare repairs on the same machine." },
      ]}
      related={[
        { href: "/features/shrimp-harvest-tracking", label: "Ponds & harvests", description: "Follow each crop from stocking to partial and final harvest." },
        { href: "/features/disease-alerts", label: "Disease awareness", description: "Keep regional disease reports and farm risk signals in view." },
        { href: "/features/team-management", label: "One connected team", description: "Give owners, managers, and technicians the right access." },
      ]}
    />
  );
}
