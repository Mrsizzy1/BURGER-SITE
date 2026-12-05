"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/format";

export function CartView() {
  const { lines, subtotal, changeQuantity, removeItem, lineKey } = useCart();
  const [currency, setCurrency] = useState("USD");

  useEffect(() => {
    fetch("/api/restaurant", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const result = await response.json();
        if (result.settings?.currency === "CDF" || result.settings?.currency === "USD") {
          setCurrency(result.settings.currency);
        }
      })
      .catch((error: unknown) => console.error("La devise du restaurant ne peut pas être chargée.", error));
  }, []);

  if (!lines.length) {
    return (
      <div className="empty-state cart-empty">
        <span className="empty-state-mark" aria-hidden="true">TBK</span>
        <h2>Votre panier est encore vide.</h2>
        <p>Parcourez la carte et ajoutez vos plats préférés.</p>
        <Link className="button button-primary" href="/menu">Voir la carte</Link>
      </div>
    );
  }

  return (
    <div className="cart-layout">
      <div className="cart-lines">
        {lines.map((line) => {
          const key = lineKey(line);
          const unitPrice =
            Number(line.product.price) +
            line.options.reduce((total, option) => total + Number(option.priceDelta), 0);
          return (
            <article className="cart-line" key={key}>
              <div className="cart-line-art"><span aria-hidden="true">TBK</span></div>
              <div className="cart-line-info">
                <h2>{line.product.name}</h2>
                {line.options.length > 0 && <p>{line.options.map((option) => option.name).join(" · ")}</p>}
                <strong>{formatMoney(unitPrice, currency)}</strong>
                <button className="text-button remove-button" onClick={() => removeItem(key)} type="button">Retirer</button>
              </div>
              <div className="quantity-control" aria-label={`Quantité de ${line.product.name}`}>
                <button aria-label="Retirer un article" onClick={() => changeQuantity(key, line.quantity - 1)} type="button">−</button>
                <span aria-live="polite">{line.quantity}</span>
                <button aria-label="Ajouter un article" onClick={() => changeQuantity(key, line.quantity + 1)} type="button">+</button>
              </div>
            </article>
          );
        })}
      </div>
      <aside className="cart-summary">
        <p className="eyebrow">Récapitulatif</p>
        <div className="summary-row"><span>Sous-total estimé</span><strong>{formatMoney(subtotal, currency)}</strong></div>
        <p className="summary-note">Les prix et frais définitifs sont vérifiés par le restaurant lors de la validation.</p>
        <Link className="button button-primary button-full" href="/commande">Continuer la commande <span aria-hidden="true">→</span></Link>
        <Link className="summary-back" href="/menu">← Continuer mes achats</Link>
      </aside>
    </div>
  );
}
