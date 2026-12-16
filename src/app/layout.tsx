
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ShopProvider } from "@/components/shop-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShopSmart AI | Smart Shopping Assistant",
  description:
    "Discover products, compare prices, and get personalized shopping recommendations with ShopSmart AI.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <ShopProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </ShopProvider>
      </body>
    </html>
  );
}

