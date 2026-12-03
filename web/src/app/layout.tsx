import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./homepage-base.css";
import "./select-arrows.css";
import "@/components/landing/public-theme.css";
import PublicTheme from "@/components/landing/PublicTheme";
import { SITE_CONFIG } from "@/config/site";
import MetaPixel from "@/components/MetaPixel";
import PortalProviders from "@/components/PortalProviders";
import { GOOGLE_TAG_ID } from "@/lib/googleTag";
import SiteDocument from "./SiteDocument";

const typographyStylesheet = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300..700;1,300..700&family=Noto+Sans+Thai:wght@100..900&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F4C75",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: SITE_CONFIG.title,
    template: "%s | Shrimply",
  },
  description: SITE_CONFIG.description,
  applicationName: SITE_CONFIG.name,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_CONFIG.name,
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  keywords: [...SITE_CONFIG.keywords],
  authors: [{ name: "Shrimply Technologies" }],
  creator: "Shrimply Technologies",
  publisher: "Shrimply Technologies",
  openGraph: {
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    url: "/",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImage.path,
        width: SITE_CONFIG.ogImage.width,
        height: SITE_CONFIG.ogImage.height,
        alt: SITE_CONFIG.ogImage.alt,
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    images: [SITE_CONFIG.ogImage.path],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    other: {
      "msvalidate.01": "0AB9EEC142DFB0FE255B043BB8171B6E",
    },
  },
  icons: {
    icon: [
      { url: SITE_CONFIG.icons.favicon },
      { url: SITE_CONFIG.icons.favicon48, sizes: "48x48", type: "image/png" },
      { url: SITE_CONFIG.icons.icon192, sizes: "192x192", type: "image/png" },
    ],
    shortcut: SITE_CONFIG.icons.favicon,
    apple: SITE_CONFIG.icons.apple,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SiteDocument>
      <body>
        <link rel="stylesheet" href={typographyStylesheet} precedence="default" />
        <Script id="google-tag-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
            window.gtag = function () { window.dataLayer.push(arguments); };
            window.gtag('js', new Date());
            window.gtag('config', '${GOOGLE_TAG_ID}');`}
        </Script>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`}
          strategy="afterInteractive"
        />
        <PortalProviders>
          <div className="main-container">
            <PublicTheme>{children}</PublicTheme>
          </div>
        </PortalProviders>
        <MetaPixel />
        <noscript
          dangerouslySetInnerHTML={{
            __html: '<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=1946977685993378&ev=PageView&noscript=1" alt="" />',
          }}
        />
      </body>
    </SiteDocument>
  );
}
