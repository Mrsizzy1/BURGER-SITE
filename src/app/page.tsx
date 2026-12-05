import Link from "next/link";
import type { Metadata } from "next";
import { AddToCartButton } from "@/components/AddToCartButton";
import { formatMoney, mapLink } from "@/lib/format";
import { getPublicRestaurant } from "@/lib/public-data";
import { prisma } from "@/lib/prisma";
import type { MenuProduct } from "@/lib/types";

export const metadata: Metadata = {
  title: "Burger et chawarma à Lubumbashi",
  description:
    "Découvrez The Burger King, Avenue des Chutes à Lubumbashi. Consultez la carte et commandez pour le retrait ou la livraison.",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const restaurant = await getPublicRestaurant();
  let products: MenuProduct[] = [];
  let promotion: { title: string; description: string; imageUrl: string | null } | null = null;
  let menuUnavailable = false;

  try {
    const [availableProducts, activePromotion] = await Promise.all([
      prisma.product.findMany({
        where: {
          published: true,
          available: true,
          archivedAt: null,
          price: { not: null },
          category: { active: true },
        },
        orderBy: [{ popular: "desc" }, { updatedAt: "desc" }],
        take: 3,
        include: { category: { select: { name: true } }, options: { where: { active: true } } },
      }),
      prisma.promotion.findFirst({
        where: {
          active: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }] },
          ],
        },
        orderBy: { updatedAt: "desc" },
        select: { title: true, description: true, imageUrl: true },
      }),
    ]);
    products = availableProducts.map((product) => ({
      ...product,
      price: product.price?.toString() ?? "",
      options: product.options.map((option) => ({
        id: option.id,
        name: option.name,
        priceDelta: option.priceDelta.toString(),
      })),
    }));
    promotion = activePromotion;
  } catch (error) {
    console.error("La carte d'accueil est momentanément inaccessible.", error);
    menuUnavailable = true;
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: restaurant.name,
    telephone: restaurant.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: restaurant.address,
      addressLocality: "Lubumbashi",
      addressCountry: "CD",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
    },
    hasMenu: `${process.env.APP_URL || "http://localhost:3000"}/menu`,
  };
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> Lubumbashi · Avenue des Chutes</p>
            <h1>Le plaisir<br />à <span>partager.</span></h1>
            <p className="hero-description">
              Une pause gourmande, un repas entre amis ou quelque chose de bon à emporter :
              bienvenue chez The Burger King.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/menu">Découvrir la carte <span aria-hidden="true">→</span></Link>
              <Link className="text-link" href="/menu">Commander maintenant <span aria-hidden="true">↗</span></Link>
            </div>
            <div className="hero-note">
              <span className="hero-note-mark" aria-hidden="true">01</span>
              <p><strong>À table, à emporter ou livré.</strong><br />À vous de choisir.</p>
            </div>
          </div>
          <div className="hero-visual">
            <span className="hero-circle" aria-hidden="true" />
            {/* Existing restaurant imagery supplied with the project. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/img12.webp" alt="Burger accompagné de frites et d'une boisson" fetchPriority="high" />
            <div className="hero-caption"><span>THE BURGER KING</span><strong>Lubumbashi</strong></div>
          </div>
        </div>
        <div className="hero-bottom">
          <span>AVENUE DES CHUTES</span><span>11.657852 · 27.471764</span><span>HAUT-KATANGA, RDC</span>
        </div>
      </section>

      <section className="section-wrap menu-section" id="carte">
        <div className="section-heading">
          <div><p className="eyebrow">Des envies bien servies</p><h2>À la carte<span className="heading-dot">.</span></h2></div>
          <Link className="text-link" href="/menu">Voir tout le menu <span aria-hidden="true">→</span></Link>
        </div>
        {menuUnavailable ? (
          <div className="notice notice-error">La carte est momentanément indisponible. Réessayez un peu plus tard.</div>
        ) : products.length ? (
          <div className="menu-grid home-menu-grid">
            {products.map((product) => (
              <article className="menu-card" key={product.id}>
                <Link className="menu-card-image" href={`/menu/${product.slug}`}>
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img alt={product.name} loading="lazy" src={product.imageUrl} />
                  ) : <span className="food-placeholder" aria-hidden="true">TBK</span>}
                </Link>
                <div className="menu-card-body">
                  <div className="menu-card-meta"><span>{product.category?.name}</span>{product.popular && <span className="popular-badge">Populaire</span>}</div>
                  <Link className="menu-card-title" href={`/menu/${product.slug}`}><h3>{product.name}</h3></Link>
                  <p className="menu-card-description">{product.description || "Un plat de notre carte."}</p>
                  <div className="menu-card-bottom"><strong>{formatMoney(product.price, restaurant.currency)}</strong><AddToCartButton product={product} /></div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="menu-coming-soon">
            <div><span className="eyebrow">La carte arrive bientôt</span><h3>Les plats et leurs prix seront publiés par le restaurant.</h3></div>
            <Link className="button button-outline" href="/contact">Nous contacter</Link>
          </div>
        )}
      </section>

      {promotion && (
        <section className="promotion-band section-wrap" aria-label="Promotion en cours">
          <div className="promotion-copy">
            <p className="eyebrow">Offre du restaurant</p>
            <h2>{promotion.title}</h2>
            <p>{promotion.description}</p>
            <Link className="button button-light" href="/menu">Voir la carte <span aria-hidden="true">→</span></Link>
          </div>
          {promotion.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" className="promotion-image" loading="lazy" src={promotion.imageUrl} />
          )}
        </section>
      )}

      <section className="service-section section-wrap">
        <div className="section-heading">
          <div><p className="eyebrow">À votre rythme</p><h2>On vous accueille<br />comme vous aimez.</h2></div>
        </div>
        <div className="service-grid">
          <article className="service-card"><span className="service-number">01</span><h3>Sur place</h3><p>Prenez le temps de profiter de votre repas au restaurant.</p></article>
          <article className="service-card"><span className="service-number">02</span><h3>À emporter</h3><p>Commandez votre repas et récupérez-le Avenue des Chutes.</p></article>
          <article className="service-card"><span className="service-number">03</span><h3>En livraison</h3><p>Faites-vous livrer dans les zones que le restaurant dessert.</p></article>
        </div>
      </section>

      <section className="visit-section">
        <div className="visit-inner section-wrap">
          <div><p className="eyebrow">On se retrouve ?</p><h2>À bientôt,<br />Avenue des Chutes.</h2><p>{restaurant.address}</p><p>{restaurant.plusCode}</p></div>
          <div className="visit-actions">
            <a className="button button-light" href={mapLink(restaurant.latitude, restaurant.longitude)} rel="noreferrer" target="_blank">Itinéraire Google Maps <span aria-hidden="true">↗</span></a>
            <a className="visit-phone" href={`tel:${restaurant.phone.replace(/[^\d+]/g, "")}`}>{restaurant.phone}</a>
            {restaurant.openingHours ? (
              <div className="opening-hours"><strong>Horaires d’ouverture</strong><p>Consultez les horaires auprès du restaurant pour connaître les heures du jour.</p></div>
            ) : <p className="opening-hours">Les horaires complets seront bientôt communiqués.</p>}
          </div>
        </div>
      </section>
    </>
  );
}
