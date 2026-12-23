"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { GOOGLE_TAG_ID } from "@/lib/googleTag";

const SKIP_PREFIXES = ["/dashboard", "/admin"] as const;

const shouldSkipRoute = (pathname: string | null) =>
  Boolean(pathname && SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)));

type GtagWindow = Window & {
  dataLayer?: unknown[];
  __shrimplyGtagInitialized?: boolean;
};

function ensureGtagStub() {
  const win = window as GtagWindow & { gtag?: (...args: unknown[]) => void };
  if (win.__shrimplyGtagInitialized) return;
  win.dataLayer = win.dataLayer || [];
  if (typeof win.gtag !== "function") {
    win.gtag = function gtag() {
      // Google Ads gtag.js requires the Arguments object inside dataLayer.
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer?.push(arguments);
    };
  }
  win.gtag("js", new Date());
  win.gtag("config", GOOGLE_TAG_ID);
  win.__shrimplyGtagInitialized = true;
}

export default function GoogleAdsTag() {
  const pathname = usePathname();
  const skip = shouldSkipRoute(pathname);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (skip) return;
    ensureGtagStub();
    if (shouldLoad) return;

    let cancelled = false;
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const enable = () => {
      if (cancelled) return;
      setShouldLoad(true);
    };

    window.addEventListener("pointerdown", enable, { once: true, passive: true });
    window.addEventListener("keydown", enable, { once: true });
    window.addEventListener("scroll", enable, { once: true, passive: true });

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(enable, { timeout: 3500 });
    } else {
      timeoutId = setTimeout(enable, 2500);
    }

    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", enable);
      window.removeEventListener("keydown", enable);
      window.removeEventListener("scroll", enable);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [skip, shouldLoad]);

  if (skip || !shouldLoad) return null;

  return (
    <Script
      id="google-ads-gtag"
      src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`}
      strategy="afterInteractive"
    />
  );
}
