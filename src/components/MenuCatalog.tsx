"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AddToCartButton } from "@/components/AddToCartButton";
import { formatMoney } from "@/lib/format";
import type { MenuCategory, MenuProduct } from "@/lib/types";

type MenuResponse = {
  categories: MenuCategory[];
  products: MenuProduct[];
  settings: { currency: string } | null;
};

export function MenuCatalog() {
  const [data, setData] = useState<MenuResponse | null>(null);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [popularOnly, setPopularOnly] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/menu", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Menu indisponible.");
        setData(result as MenuResponse);
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Menu indisponible."),
      );
  }, []);

  const products = useMemo(() => {
    if (!data) return [];
    const normalizedQuery = query.trim().toLocaleLowerCase("fr");
    return data.products.filter((product) => {
      const matchesCategory = category === "all" || product.categoryId === category;
      const matchesQuery =
        !normalizedQuery ||
        `${product.name} ${product.description}`
          .toLocaleLowerCase("fr")
          .includes(normalizedQuery);
      return matchesCategory && matchesQuery && (!popularOnly || product.popular);
    });
  }, [category, data, popularOnly, query]);

  return (
    <>
      <section className="menu-tools" aria-label="Recherche et filtres du menu">
        <label className="search-field">
          <span className="sr-only">Rechercher un plat</span>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
          <input
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un plat"
            type="search"
            value={query}
          />
        </label>
        <label className="popular-filter">
          <input
            checked={popularOnly}
            onChange={(event) => setPopularOnly(event.target.checked)}
            type="checkbox"
          />
          <span>Les plus commandés</span>
        </label>
      </section>

      <div className="category-pills" aria-label="Filtrer par catégorie">
        <button
          aria-pressed={category === "all"}
          className={category === "all" ? "category-pill is-selected" : "category-pill"}
          onClick={() => setCategory("all")}
          type="button"
        >
          Tout le menu
        </button>
        {data?.categories.map((item) => (
          <button
            aria-pressed={category === item.id}
            className={category === item.id ? "category-pill is-selected" : "category-pill"}
            key={item.id}
            onClick={() => setCategory(item.id)}
            type="button"
          >
            {item.name}
          </button>
        ))}
      </div>

      {error ? (
        <div className="notice notice-error" role="alert">{error}</div>
      ) : !data ? (
        <p className="loading-message" role="status">Chargement de la carte…</p>
      ) : products.length ? (
        <div className="menu-grid">
          {products.map((product) => (
            <article className="menu-card" key={product.id}>
              <Link className="menu-card-image" href={`/menu/${product.slug}`}>
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt={product.name} loading="lazy" src={product.imageUrl} />
                ) : (
                  <span className="food-placeholder" aria-hidden="true">TBK</span>
                )}
              </Link>
              <div className="menu-card-body">
                <div className="menu-card-meta">
                  <span>{data.categories.find((item) => item.id === product.categoryId)?.name}</span>
                  {product.popular && <span className="popular-badge">Populaire</span>}
                </div>
                <Link className="menu-card-title" href={`/menu/${product.slug}`}>
                  <h2>{product.name}</h2>
                </Link>
                <p className="menu-card-description">{product.description || "Découvrez ce plat préparé par notre équipe."}</p>
                <div className="menu-card-bottom">
                  <strong>{formatMoney(product.price, data.settings?.currency)}</strong>
                  <AddToCartButton product={product} />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state-mark" aria-hidden="true">TBK</span>
          <h2>{query || popularOnly ? "Aucun plat trouvé" : "Notre carte se prépare"}</h2>
          <p>
            {query || popularOnly
              ? "Essayez une autre recherche ou choisissez une catégorie."
              : "Les plats et prix seront ajoutés par le restaurant avant l’ouverture des commandes."}
          </p>
          {query || popularOnly ? (
            <button className="text-button" onClick={() => { setQuery(""); setPopularOnly(false); }} type="button">
              Effacer les filtres
            </button>
          ) : (
            <Link className="text-link" href="/contact">Contacter le restaurant <span aria-hidden="true">→</span></Link>
          )}
        </div>
      )}
    </>
  );
}
