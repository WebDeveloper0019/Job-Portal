import "./globals.css";

import {
  plusJakarta,
  inter,
  notoSansDevanagari,
  outfit,
} from "@/lib/fonts";
import AppProviders from "./providers";
import { Toaster } from "sonner";
import Script from "next/script";
import { getLocale } from "next-intl/server";
import { getLocaleConfig } from "@/i18n/localeRegistry";

const GOOGLE_TAG_MANAGER_ID = "GTM-NF2HMJ5V";
const GOOGLE_ANALYTICS_ID = "G-YFHS8Y42D2";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"),
  title: {
    default: "KitchenJobs.in - Kitchen Jobs & Hiring",
    template: "%s | KitchenJobs.in",
  },
  description:
    "Explore kitchen and hospitality jobs in India, or register as an employer to publish vacancies and manage applications.",
  applicationName: "KitchenJobs.in",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/images/logo/favicon-32.png?v=3", sizes: "32x32", type: "image/png" },
      { url: "/images/logo/favicon-48.png?v=3", sizes: "48x48", type: "image/png" },
    ],
    shortcut: [{ url: "/images/logo/favicon-32.png?v=3", type: "image/png" }],
    apple: [{ url: "/images/logo/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "KitchenJobs.in - Kitchen Jobs & Hiring",
    description:
      "Find chef and cook jobs first, plus supervisor, bakery, packing, helper, cleaner and dishwasher roles across India.",
    siteName: "KitchenJobs.in",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KitchenJobs.in - Kitchen Jobs & Hiring",
    description: "Find kitchen and hospitality jobs or hire candidates across India.",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};


export default async function RootLayout({
  children,
}) {
  const locale = await getLocale();
  const localeConfig = getLocaleConfig(locale);
  return (
    <html lang={localeConfig.tag} dir={localeConfig.direction} suppressHydrationWarning>
      <head>
        <meta
          name="google-adsense-account"
          content="ca-pub-9012720481321002"
        />
        <Script id="google-consent-default" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  wait_for_update: 500
});`}
        </Script>
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GOOGLE_TAG_MANAGER_ID}');`}
        </Script>
        <Script
          id="google-analytics-library"
          src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GOOGLE_ANALYTICS_ID}');`}
        </Script>
      </head>
      <body
        className={`
          ${plusJakarta.variable}
          ${inter.variable}
          ${notoSansDevanagari.variable}
          ${outfit.variable}
        `}
      >
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GOOGLE_TAG_MANAGER_ID}`}
              height="0"
              width="0"
              title="Google Tag Manager"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
          <AppProviders>
            {children}
            <Toaster richColors position="top-right" />
          </AppProviders>
      
      </body>
    </html>
  );
}
