import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/shrimp-feed-management-software");

export const metadata = seoMetadata(page!);

export default function ShrimpFeedManagementSoftwarePage() {
  return (
    <SeoLandingPage
      path="/shrimp-feed-management-software"
      eyebrow="Feed & Nutrition Management"
      title={["Shrimp feed management,", "from warehouse to pond."]}
      intro="Record each meal against a pond and feed lot. Use the resulting stock balance and tray notes to check how much was fed and what to order next."
      sections={[
        { title: "Record meals and feed use", body: "Log how much went into each pond and which feed item was used. Linked feed logs update inventory." },
        { title: "Read tray observations alongside the feed log", body: "Compare the amount fed with the technician’s tray check from the same round before making the next feeding decision." },
        { title: "Review feed use over the crop", body: "Compare daily feed totals and feed conversion ratio (FCR) with the latest sampling records. Check that the feed and biomass records cover the same period." },
      ]}
      workflow={[
        { step: "1", title: "Technician · Log the meal", body: "Choose the pond and feed item, then enter the amount fed." },
        { step: "2", title: "Technician · Record the tray check", body: "Add what was left in the tray and when it was checked." },
        { step: "3", title: "Manager · Check stock and feed use", body: "Compare logged feed use with the warehouse count and review pond totals before ordering." },
      ]}
      related={[
        { href: "/resources/fcr-shrimp-farming", label: "Shrimp FCR calculation guide", description: "How to calculate and reduce feed conversion ratio in commercial ponds." },
        { href: "/resources/vannamei-feeding-rate", label: "Vannamei feeding rate reference", description: "Daily feed percentages, tray adjustment rules, and biomass tables." },
        { href: "/resources/shrimp-feed-index-calculation", label: "Shrimp feed index calculation", description: "Learn how to use feed index to prevent underfeeding and overfeeding." },
        { href: "/resources/feed-inventory-control", label: "Feed inventory control guide", description: "Best practices for feed storage, bag tracking, and reorder planning." },
        { href: "/resources/feed-tray-observations", label: "Feed tray observation guide", description: "Standardize technician tray readings to catch appetite changes early." },
        { href: "/shrimp-farm-management-software", label: "Shrimp farm management software", description: "Explore Shrimply's all-in-one platform for vannamei farms." },
        { href: "/shrimp-growth-sampling-software", label: "Shrimp growth & sampling software", description: "Connect feed allocation directly to verified MBW and biomass growth." },
      ]}
    />
  );
}
