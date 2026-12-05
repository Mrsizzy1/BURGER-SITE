import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Informations légales relatives au site The Burger King Lubumbashi.",
};

export default function LegalNoticePage() {
  return (
    <article className="legal-page section-wrap">
      <p className="eyebrow">Informations du site</p>
      <h1>Mentions légales<span className="heading-dot">.</span></h1>
      <div className="notice notice-info">
        Ces mentions sont un modèle à compléter avec les coordonnées juridiques vérifiées de l’exploitant avant la mise en ligne publique.
      </div>
      <h2>Éditeur du site</h2>
      <p>Site édité par l’exploitant du restaurant The Burger King, situé Avenue des Chutes, Lubumbashi, République démocratique du Congo.</p>
      <p>Raison sociale, forme juridique, numéro d’enregistrement, adresse officielle et responsable de publication : informations à fournir par le propriétaire.</p>
      <h2>Contact</h2>
      <p>Téléphone : <a href="tel:+243855783726">+243 855 783 726</a>.</p>
      <h2>Hébergement</h2>
      <p>Nom, adresse et coordonnées de l’hébergeur : à renseigner après le choix de l’hébergement.</p>
      <h2>Propriété intellectuelle</h2>
      <p>Le propriétaire doit confirmer les droits d’utilisation des logos, photographies, textes et marques affichés sur ce site, notamment les ressources visuelles déjà présentes dans le dossier du projet.</p>
    </article>
  );
}
