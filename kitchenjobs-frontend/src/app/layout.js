import Navbar from "@/components/common/Navbar/Navbar";
import "./globals.css";

import {
  plusJakarta,
  inter,
} from "@/lib/fonts";
import Footer from "@/components/common/Footer/Footer";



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
        <Navbar />

        {children}

        <Footer />
      </body>
    </html>
  );
}