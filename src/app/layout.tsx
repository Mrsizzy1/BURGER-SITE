import type { Metadata, Viewport } from "next";
import { CartProvider } from "@/components/CartProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const siteUrl = process.env.APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "The Burger King | Burger, chawarma et livraison à Lubumbashi",
    template: "%s | The Burger King Lubumbashi",
  },
  description:
    "Découvrez The Burger King, restaurant de burgers et chawarma à Lubumbashi. Consultez notre carte et commandez pour le retrait ou la livraison.",
  keywords: [
    "restaurant à Lubumbashi",
    "burger à Lubumbashi",
    "chawarma à Lubumbashi",
    "livraison de burgers à Lubumbashi",
    "The Burger King Lubumbashi",
  ],
  openGraph: {
    title: "The Burger King — Le goût du partage à Lubumbashi",
    description:
      "Découvrez notre restaurant Avenue des Chutes, consultez la carte et passez votre commande.",
    locale: "fr_CD",
    type: "website",
    siteName: "The Burger King",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#191512",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <a className="skip-link" href="#contenu">Aller au contenu</a>
        <CartProvider>
          <SiteHeader />
          <main id="contenu">{children}</main>
          <SiteFooter />
        </CartProvider>
      </body>
    </html>
  );
}
