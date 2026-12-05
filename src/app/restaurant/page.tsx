import type { Metadata } from "next";
import Link from "next/link";
import { mapLink } from "@/lib/format";
import { getPublicRestaurant } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Notre restaurant",
  description: "Retrouvez The Burger King Avenue des Chutes, à Lubumbashi, République démocratique du Congo.",
};

export default async function RestaurantPage() {
  const restaurant = await getPublicRestaurant();
  return (
    <section className="page-section">
      <div className="page-heading">
        <p className="eyebrow">Bienvenue chez nous</p>
        <h1>Un lieu pour<br />se retrouver<span className="heading-dot">.</span></h1>
        <p>Un repas partagé, une pause sur le pouce ou quelque chose à emporter : The Burger King vous accueille à Lubumbashi.</p>
      </div>
      <div className="section-wrap restaurant-story">
        <div className="restaurant-story-image">
          {/* Existing restaurant imagery supplied with the project. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="Plat servi au restaurant" loading="lazy" src="/images/img11.webp" />
        </div>
        <div className="restaurant-story-copy">
          <p className="eyebrow">À votre façon</p>
          <h2>Sur place.<br />À emporter.<br />En livraison.</h2>
          <p>Choisissez le mode de réception qui vous convient. Les options de commande et zones desservies s’affichent selon la configuration du restaurant.</p>
          <Link className="button button-primary" href="/menu">Parcourir la carte <span aria-hidden="true">→</span></Link>
        </div>
      </div>
      <div className="section-wrap restaurant-location">
        <div><p className="eyebrow">Nous trouver</p><h2>{restaurant.name}</h2><p>{restaurant.address}</p><p>{restaurant.plusCode}</p><a className="text-link" href={mapLink(restaurant.latitude, restaurant.longitude)} rel="noreferrer" target="_blank">Itinéraire Google Maps <span aria-hidden="true">↗</span></a></div>
        <div className="location-coordinate"><span>Lubumbashi, RDC</span><strong>{restaurant.latitude},<br />{restaurant.longitude}</strong><a href={`tel:${restaurant.phone.replace(/[^\d+]/g, "")}`}>{restaurant.phone}</a></div>
      </div>
    </section>
  );
}
