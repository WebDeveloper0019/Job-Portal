import "./globals.css";

import {
  plusJakarta,
  inter,
} from "@/lib/fonts";
import NavigationWrapper from "@/components/common/NavigationWrapper";
import AppProviders from "./providers";
import { Toaster } from "sonner";


export default function RootLayout({
  children,
}) {
  return (
    <html lang="en">
      <body
        className={`
          ${plusJakarta.variable}
          ${inter.variable}
        `}
      >
       
          <AppProviders>
            <NavigationWrapper>{children}</NavigationWrapper>
            <Toaster richColors position="top-right" />
          </AppProviders>
      
      </body>
    </html>
  );
}
