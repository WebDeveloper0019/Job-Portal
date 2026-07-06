import "./globals.css";

import {
  plusJakarta,
  inter,
} from "@/lib/fonts";
import NavigationWrapper from "@/components/common/NavigationWrapper";
import AppProviders from "./providers";
import { Toaster } from "sonner";
import { getServerAuthUser } from "@/lib/serverAuth";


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
