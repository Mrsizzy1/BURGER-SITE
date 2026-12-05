import type { Metadata } from "next";
import { mapLink } from "@/lib/format";
import { getPublicRestaurant } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Contact et adresse",
  description: "Contactez The Burger King à Lubumbashi ou trouvez-nous Avenue des Chutes.",
};

export default async function ContactPage() {
  const restaurant = await getPublicRestaurant();
  const hours = restaurant.openingHours;
  const hoursEntries =
    hours && typeof hours === "object" && !Array.isArray(hours)
      ? Object.entries(hours).filter((entry): entry is [string, string] => typeof entry[1] === "string")
      : [];

  return (
    <section className="page-section section-wrap">
      <div className="page-heading page-heading-left">
        <p className="eyebrow">Parlons-en</p>
        <h1>Nous sommes<br />à votre écoute<span className="heading-dot">.</span></h1>
        <p>Pour une question sur votre commande, appelez le restaurant ou écrivez-nous sur WhatsApp.</p>
      </div>
      <div className="contact-grid">
        <article className="contact-card contact-card-dark"><span className="contact-index">01</span><p className="eyebrow">Téléphone</p><h2>Un appel suffit.</h2><a className="contact-value" href={`tel:${restaurant.phone.replace(/[^\d+]/g, "")}`}>{restaurant.phone}</a><a className="contact-action" href={`tel:${restaurant.phone.replace(/[^\d+]/g, "")}`}>Appeler le restaurant ↗</a></article>
        <article className="contact-card"><span className="contact-index">02</span><p className="eyebrow">WhatsApp</p><h2>Échangeons.</h2><a className="contact-value" href={`https://wa.me/${restaurant.whatsappPhone.replace(/\D/g, "")}`} rel="noreferrer" target="_blank">{restaurant.whatsappPhone}</a><a className="contact-action" href={`https://wa.me/${restaurant.whatsappPhone.replace(/\D/g, "")}`} rel="noreferrer" target="_blank">Ouvrir WhatsApp ↗</a></article>
        <article className="contact-card"><span className="contact-index">03</span><p className="eyebrow">Adresse</p><h2>Sur place.</h2><p className="contact-value">{restaurant.address}</p><a className="contact-action" href={mapLink(restaurant.latitude, restaurant.longitude)} rel="noreferrer" target="_blank">Ouvrir Google Maps ↗</a></article>
      </div>
      <section className="hours-panel">
        <div><p className="eyebrow">Horaires</p><h2>Quand nous rendre visite ?</h2></div>
        {hoursEntries.length ? (
          <dl className="hours-list">{hoursEntries.map(([day, time]) => <div key={day}><dt>{day}</dt><dd>{time}</dd></div>)}</dl>
        ) : <p>Les horaires complets seront communiqués par le restaurant. Appelez-nous avant de vous déplacer.</p>}
      </section>
    </section>
  );
}
