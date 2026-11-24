"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { localeFromPathname } from "@/components/landing/publicRoutes";

export default function SiteDocument({ children }: { children: ReactNode }) {
  const locale = localeFromPathname(usePathname());

  return <html lang={locale} data-scroll-behavior="smooth">{children}</html>;
}
