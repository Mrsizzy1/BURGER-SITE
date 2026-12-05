import type { Metadata } from "next";
import { CartView } from "@/components/CartView";

export const metadata: Metadata = { title: "Mon panier", robots: { index: false, follow: false } };

export default function CartPage() {
  return (
    <section className="page-section">
      <div className="page-heading compact-heading"><p className="eyebrow">Avant de vous régaler</p><h1>Votre panier<span className="heading-dot">.</span></h1></div>
      <div className="section-wrap"><CartView /></div>
    </section>
  );
}
