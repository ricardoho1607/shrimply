"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { localeFromPathname } from "@/components/landing/publicRoutes";

export default function SiteDocument({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const locale = localeFromPathname(usePathname());

  return <html lang={locale} className={className} data-scroll-behavior="smooth">{children}</html>;
}
