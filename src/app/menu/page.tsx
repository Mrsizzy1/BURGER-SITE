import type { Metadata } from "next";
import { MenuCatalog } from "@/components/MenuCatalog";

export const metadata: Metadata = {
  title: "Menu et plats",
  description: "Parcourez la carte de The Burger King à Lubumbashi : burgers, chawarma et accompagnements.",
};

export default function MenuPage() {
  return (
    <section className="page-section">
      <div className="page-heading">
        <p className="eyebrow">Préparé pour vos envies</p>
        <h1>La carte<span className="heading-dot">.</span></h1>
        <p>Choisissez vos plats, composez votre panier et sélectionnez le retrait ou la livraison.</p>
      </div>
      <div className="section-wrap"><MenuCatalog /></div>
    </section>
  );
}
