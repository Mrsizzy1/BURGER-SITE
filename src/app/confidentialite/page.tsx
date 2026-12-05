import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: "Informations sur les données nécessaires aux commandes chez The Burger King Lubumbashi.",
};

export default function PrivacyPage() {
  return (
    <article className="legal-page section-wrap">
      <p className="eyebrow">Vos données</p>
      <h1>Confidentialité<span className="heading-dot">.</span></h1>
      <div className="notice notice-info">
        Ce texte décrit le fonctionnement technique prévu. L’exploitant doit le vérifier et le compléter selon les règles applicables en RDC avant toute mise en production.
      </div>
      <h2>Données utilisées pour une commande</h2>
      <p>Le site demande le nom, le numéro de téléphone, le mode de réception, l’adresse de livraison si nécessaire et les instructions que vous choisissez d’ajouter. Les produits, quantités, options, montants et changements de statut sont conservés pour traiter et suivre la commande.</p>
      <h2>Accès et usage</h2>
      <p>Ces informations sont destinées au personnel autorisé du restaurant pour gérer la commande et son suivi. Une commande peut être transmise au numéro WhatsApp configuré si une intégration WhatsApp validée est activée.</p>
      <h2>Conservation et demandes</h2>
      <p>Durée de conservation, identité du responsable du traitement, base juridique, hébergement et modalités d’exercice des droits : informations à confirmer auprès du propriétaire du restaurant avant publication.</p>
      <h2>Cookies et sécurité</h2>
      <p>Le panier est conservé dans le stockage local du navigateur. L’administration utilise un cookie de session protégé. Le site ne configure pas d’outil publicitaire ou de suivi d’audience par défaut.</p>
      <h2>Contact</h2>
      <p>Pour une question concernant vos données ou une commande, contactez le restaurant au <a href="tel:+243855783726">+243 855 783 726</a>.</p>
    </article>
  );
}
