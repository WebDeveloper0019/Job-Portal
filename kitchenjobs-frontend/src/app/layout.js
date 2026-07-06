import "./globals.css";

import {
  plusJakarta,
  inter,
} from "@/lib/fonts";
import NavigationWrapper from "@/components/common/NavigationWrapper";
import AppProviders from "./providers";
import { Toaster } from "sonner";
import { getServerAuthUser } from "@/lib/serverAuth";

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
      { url: "/images/favicon.ico" },
      { url: "/images/logo/logo-icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/images/favicon.ico",
    apple: "/images/logo/logo-icon.svg",
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "KitchenJobs.in - Hospitality Careers & Hiring",
    description:
      "Find chef, hotel, restaurant, bakery, cafe and hospitality jobs from trusted employers across India.",
    url: "/",
    siteName: "KitchenJobs.in",
    type: "website",
  },
};


export default async function RootLayout({
  children,
}) {
  const initialAuthUser = await getServerAuthUser();
  return (
    <html lang="en">
      <body
        className={`
          ${plusJakarta.variable}
          ${inter.variable}
          overflow-x-hidden
        `}
      >
       
          <AppProviders initialAuthUser={initialAuthUser}>
            <NavigationWrapper>{children}</NavigationWrapper>
            <Toaster richColors position="top-right" />
          </AppProviders>
      
      </body>
    </html>
  );
}
