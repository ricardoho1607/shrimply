import SeoLandingPage from "@/components/SeoLandingPage";
import { featureSeoPages, seoMetadata } from "@/config/seo";

const page = featureSeoPages.find(item => item.path === "/features/feed-management");

export const metadata = seoMetadata(page!);

export default function FeedManagementPage() {
  return (
    <SeoLandingPage
      path="/features/feed-management"
      eyebrow="Feed Management"
      title="Shrimp feed management for farms that need clear feeding schedules and rations."
      intro="Shrimply helps farm teams plan daily feed, log what they give each pond, and review feed tray checks alongside FCR and stock levels."
      sections={[
        {
          title: "Plan daily rations and feeding times",
          body: "Use the latest average shrimp weight and estimated pond biomass to set a starting ration. Split the daily amount across meals according to your farm’s feeding schedule.",
        },
        {
          title: "Record what each pond was fed",
          body: "After feeding, log the actual amount and the feed used for each pond. The team can compare recorded use with the daily plan.",
        },
        {
          title: "Use feed tray checks to adjust rations",
          body: "Check several feed trays (anco) 1.5 to 2 hours after feeding. Record leftover feed and review it alongside water conditions before adjusting the next ration.",
        },
        {
          title: "Track feed efficiency with FCR",
          body: "Review the feed conversion ratio (FCR) alongside feed logs and growth sampling. Comparing feed used with biomass gain helps the team see how efficiently each pond uses feed.",
        },
        {
          title: "Keep feed use tied to stock",
          body: "Feeding records deduct the amount used from stock. Check the remaining feed before planning the next rounds or placing another order.",
        },
      ]}
      checklist={[
        "Use recent average weight and biomass to set a starting ration.",
        "Split the ration across scheduled meals and log what each pond receives.",
        "Check several feed trays and record what remains.",
        "Review FCR alongside feed use and biomass gain.",
        "Check stock before preparing the next ration.",
      ]}
      faqs={[
        {
          question: "What starting ration does Shrimply suggest for shrimp averaging 14 g?",
          answer: "Shrimply’s guide starts at 3.3% of pond biomass per day. Adjust that starting ration based on tray checks and pond conditions.",
        },
        {
          question: "When should the team check feed trays?",
          answer: "Start checking 1.5 to 2 hours after feeding. Compare several trays before changing the ration.",
        },
        {
          question: "When does Shrimply deduct feed from stock?",
          answer: "Stock goes down when the team logs feed actually given to a pond. Feed amounts entered during sampling are used for FCR review and projections.",
        },
      ]}
      related={[
        { href: "/features/feed-inventory", label: "Feed inventory", description: "Track feed use and available stock across ponds." },
        { href: "/resources/vannamei-feeding-rate", label: "Vannamei feeding-rate guide", description: "Find a starting ration based on average weight and biomass." },
        { href: "/resources/feed-tray-observations", label: "Feed tray observation guide", description: "Use tray checks to read changes in shrimp appetite." },
        { href: "/features/growth-sampling", label: "Growth sampling and FCR tracking", description: "Review feed use alongside shrimp growth and biomass." },
        { href: "/resources/fcr-shrimp-farming", label: "FCR in shrimp farming", description: "See how farm records help you assess feed efficiency." },
        { href: "/how-it-works", label: "How Shrimply works", description: "See how daily records support pond review." },
      ]}
    />
  );
}
