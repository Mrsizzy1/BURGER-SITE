import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = { title: "Valider ma commande", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return (
    <section className="page-section">
      <div className="page-heading compact-heading"><p className="eyebrow">Plus qu’une étape</p><h1>Finaliser<span className="heading-dot">.</span></h1></div>
      <div className="section-wrap"><CheckoutForm /></div>
    </section>
  );
}
