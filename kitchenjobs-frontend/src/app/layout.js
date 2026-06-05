import "./globals.css";

import {
  plusJakarta,
  inter,
} from "@/lib/fonts";
import NavigationWrapper from "@/components/common/NavigationWrapper";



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
       
          <NavigationWrapper>{children}</NavigationWrapper>
      
      </body>
    </html>
  );
}