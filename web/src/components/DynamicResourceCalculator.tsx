"use client";

import dynamic from "next/dynamic";

const StockingDensityCalculator = dynamic(
  () => import("./StockingDensityCalculator"),
  { ssr: false },
);

const ShrimpFeedCalculator = dynamic(
  () => import("./ShrimpFeedCalculator"),
  { ssr: false },
);

export default function DynamicResourceCalculator({
  kind,
  locale = "en",
}: {
  kind: "feed" | "stocking";
  locale?: "en" | "id" | "th" | "vi";
}) {
  return kind === "feed" ? (
    <ShrimpFeedCalculator locale={locale} />
  ) : (
    <StockingDensityCalculator locale={locale} />
  );
}
