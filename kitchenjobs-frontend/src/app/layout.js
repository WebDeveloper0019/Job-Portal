import "./globals.css";

import {
  plusJakarta,
  inter,
} from "@/lib/fonts";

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
        {children}
      </body>
    </html>
  );
}