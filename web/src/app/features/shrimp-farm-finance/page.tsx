import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/features/shrimp-farm-finance");

export const metadata = seoMetadata(page!);

export default function ShrimpFarmFinancePage() {
  return (
    <SeoLandingPage
      path="/features/shrimp-farm-finance"
      eyebrow="Shrimp Farm Finance"
      showFinalCta={false}
      title={["Track costs and profit", "by crop"]}
      intro="Use your farm records to see what a crop cost, what it earned and when payments came in or went out."
      sections={[
        {
          title: "Profit and loss",
          body: "See how much you earned after production costs and other recorded expenses.",
        },
        {
          title: "Production costs",
          body: "Review costs such as feed, seed and direct labor. Compare production cost per kg harvested.",
        },
        {
          title: "Cash flow",
          body: "Check confirmed payments in and out by date, including when a buyer paid for a harvest.",
        },
      ]}
      related={[
        {
          href: "/resources/shrimp-farm-cogs",
          label: "Guide to production costs",
          description: "See which expenses count toward your cost per kg harvested.",
        },
        {
          href: "/resources/shrimp-farm-cash-flow",
          label: "Guide to cash flow",
          description: "Track when buyers pay and when farm bills are due.",
        },
        {
          href: "/features/feed-inventory",
          label: "Feed inventory and costs",
          description: "Track feed deliveries, stock on hand and how much each pond uses.",
        },
        {
          href: "/features/shrimp-harvest-tracking",
          label: "Harvest records",
          description: "Record weights and sales for partial and final harvests.",
        },
      ]}
    />
  );
}
