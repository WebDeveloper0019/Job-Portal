import "./globals.css";

import {
  plusJakarta,
  inter,
  outfit,
} from "@/lib/fonts";
import NavigationWrapper from "@/components/common/NavigationWrapper";
import AppProviders from "./providers";
import { Toaster } from "sonner";
import CookieConsent from "@/components/privacy/CookieConsent";
import { CandidateLanguageProvider } from "@/components/candidate/CandidateLanguageProvider";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"),
  title: {
    default: "KitchenJobs.in - Kitchen Jobs & Hiring",
    template: "%s | KitchenJobs.in",
  },
  description:
    "Find chef, sous chef, commis chef, cook, baker, kitchen supervisor, packing, helper, cleaner and dishwasher jobs from verified employers across India.",
  other: {
    "google-adsense-account": "ca-pub-9012720481321002",
  },
  icons: {
    icon: [
      { url: "/images/logo/logo-icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/images/logo/logo-icon.svg",
    apple: "/images/logo/logo-icon.svg",
  },
  openGraph: {
    title: "KitchenJobs.in - Kitchen Jobs & Hiring",
    description:
      "Find chef and cook jobs first, plus supervisor, bakery, packing, helper, cleaner and dishwasher roles across India.",
    siteName: "KitchenJobs.in",
    type: "website",
  },
};


export default async function RootLayout({
  children,
}) {
  return (
    <html lang="en">
      <body
        className={`
          ${plusJakarta.variable}
          ${inter.variable}
          ${outfit.variable}
        `}
      >
          <a
            href="#main-content"
            className="sr-only z-[9999] rounded-lg bg-white px-4 py-3 font-bold text-slate-950 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to main content
          </a>
          <AppProviders>
            <CandidateLanguageProvider>
              <NavigationWrapper>
                <div id="main-content" tabIndex={-1}>{children}</div>
              </NavigationWrapper>
            </CandidateLanguageProvider>
            <Toaster richColors position="top-right" />
          </AppProviders>
          <CookieConsent />
      
      </body>
    </html>
  );
}
