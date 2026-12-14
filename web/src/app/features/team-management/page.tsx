import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/features/team-management")!;

export const metadata = seoMetadata(page);

export default function TeamManagementPage() {
  return (
    <SeoLandingPage
      path={page.path}
      eyebrow="Team management"
      title={["One farm team,", "with the right access."]}
      intro={page.description}
      sections={[
        { title: "Approve team members", body: "Owners review requests to join the company. Check each person’s role against the work they do on the farm." },
        { title: "Record work at the pond", body: "Technicians record feed, water readings and growth samples. Mechanics update the service history for the equipment they maintain." },
        { title: "Review the day together", body: "Managers can check pond records across locations and prepare reports. Use the latest entries to agree on the next round of checks." },
      ]}
      related={[
        { href: "/features/shrimp-harvest-tracking", label: "Ponds & harvests", description: "Follow each crop from stocking to partial and final harvest." },
        { href: "/features/disease-alerts", label: "Disease awareness", description: "Keep regional disease reports and farm risk signals in view." },
        { href: "/features/assets-maintenance", label: "Assets & maintenance", description: "Track equipment, service history, and movement with QR codes." },
      ]}
    />
  );
}
