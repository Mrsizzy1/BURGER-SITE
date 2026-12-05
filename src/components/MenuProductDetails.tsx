"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/format";
import type { MenuProduct } from "@/lib/types";

type MenuResponse = {
  products: MenuProduct[];
  settings: { currency: string } | null;
};

export function MenuProductDetails({ slug }: { slug: string }) {
  const [product, setProduct] = useState<MenuProduct | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const { addItem } = useCart();

  useEffect(() => {
    fetch("/api/menu", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Produit indisponible.");
        const menu = result as MenuResponse;
        const found = menu.products.find((item) => item.slug === slug);
        if (!found) throw new Error("Ce plat n'est pas disponible pour le moment.");
        setProduct(found);
        setCurrency(menu.settings?.currency || "USD");
      })
      .catch((error: unknown) =>
        setMessage(error instanceof Error ? error.message : "Produit indisponible."),
      );
  }, [slug]);

  if (!product) {
    return (
      <section className="page-section section-wrap">
        <Link className="back-link" href="/menu">← Retour à la carte</Link>
        {message ? <div className="notice notice-error" role="alert">{message}</div> : <p role="status">Chargement du plat…</p>}
      </section>
    );
  }

  const extras = product.options.filter((option) => selected.includes(option.id));
  const total = Number(product.price) + extras.reduce((sum, option) => sum + Number(option.priceDelta), 0);

  return (
    <section className="page-section section-wrap product-detail">
      <Link className="back-link" href="/menu">← Retour à la carte</Link>
      <div className="product-detail-layout">
        <div className="product-detail-image">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt={product.name} src={product.imageUrl} />
          ) : <span className="food-placeholder" aria-hidden="true">TBK</span>}
        </div>
        <div className="product-detail-copy">
          <p className="eyebrow">{product.category?.name}</p>
          <h1>{product.name}</h1>
          <p>{product.description || "Découvrez ce plat préparé par notre équipe."}</p>
          {product.preparationMinutes && <p className="detail-note">Préparation estimée : environ {product.preparationMinutes} min</p>}
          {product.options.length > 0 && (
            <fieldset className="option-list">
              <legend>Personnalisez votre plat</legend>
              {product.options.map((option) => (
                <label className="option-row" key={option.id}>
                  <input
                    checked={selected.includes(option.id)}
                    onChange={(event) => setSelected((current) =>
                      event.target.checked
                        ? [...current, option.id]
                        : current.filter((id) => id !== option.id),
                    )}
                    type="checkbox"
                  />
                  <span>{option.name}</span>
                  <strong>{Number(option.priceDelta) > 0 ? `+ ${formatMoney(option.priceDelta, currency)}` : "Inclus"}</strong>
                </label>
              ))}
            </fieldset>
          )}
          <div className="product-detail-buy">
            <strong>{formatMoney(total, currency)}</strong>
            <button
              className="button button-primary"
              onClick={() => {
                addItem(product, extras);
                setMessage("Ajouté au panier.");
              }}
              type="button"
            >
              Ajouter au panier <span aria-hidden="true">→</span>
            </button>
          </div>
          {message === "Ajouté au panier." && <p className="success-message" role="status">{message}</p>}
        </div>
      </div>
    </section>
  );
}
