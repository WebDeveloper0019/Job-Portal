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

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"),
  title: {
    default: "KitchenJobs.in - Hospitality Careers & Hiring",
    template: "%s | KitchenJobs.in",
  },
  description:
    "KitchenJobs.in connects chefs, cooks, hotel staff, restaurant teams, hospitality candidates, and recruiters across India.",
  icons: {
    icon: [
      { url: "/images/logo/logo-icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/images/logo/logo-icon.svg",
    apple: "/images/logo/logo-icon.svg",
  },
  openGraph: {
    title: "KitchenJobs.in - Hospitality Careers & Hiring",
    description:
      "Find chef, hotel, restaurant, bakery, cafe and hospitality jobs from trusted employers across India.",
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
          overflow-x-hidden
        `}
      >
          <a
            href="#main-content"
            className="sr-only z-[9999] rounded-lg bg-white px-4 py-3 font-bold text-slate-950 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to main content
          </a>
          <AppProviders>
            <NavigationWrapper>
              <div id="main-content" tabIndex={-1}>{children}</div>
            </NavigationWrapper>
            <Toaster richColors position="top-right" />
          </AppProviders>
          <CookieConsent />
      
      </body>
    </html>
  );
}
