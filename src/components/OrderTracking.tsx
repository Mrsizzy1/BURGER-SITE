"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/format";

const labels: Record<string, string> = {
  PENDING: "En attente de confirmation",
  CONFIRMED: "Confirmée",
  PREPARING: "En préparation",
  READY: "Prête",
  OUT_FOR_DELIVERY: "En livraison",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

type TrackingData = {
  reference: string;
  status: string;
  type: string;
  currency: string;
  subtotal: string;
  deliveryFee: string;
  total: string;
  updatedAt: string;
  items: Array<{ productName: string; quantity: number; lineTotal: string; options: Array<{ name: string }> }>;
  statusHistory: Array<{ status: string; note: string | null; createdAt: string }>;
};

export function OrderTracking({ token }: { token: string }) {
  const [order, setOrder] = useState<TrackingData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch(`/api/orders/${encodeURIComponent(token)}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Commande introuvable.");
        if (active) {
          setOrder(result as TrackingData);
          setError("");
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Suivi momentanément indisponible.");
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 20000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [token]);

  if (error) {
    return <div className="notice notice-error" role="alert">{error}<p>Vérifiez le lien reçu ou contactez le restaurant.</p></div>;
  }
  if (!order) return <p className="loading-message" role="status">Chargement du suivi de commande…</p>;

  return (
    <div className="tracking-layout">
      <div className="tracking-main">
        <div className={`tracking-status status-${order.status.toLowerCase()}`}>
          <span className="status-pulse" aria-hidden="true" />
          <div><p className="eyebrow">Commande {order.reference}</p><h2>{labels[order.status] || "Statut mis à jour"}</h2></div>
        </div>
        <p className="tracking-refresh">Mise à jour automatiquement toutes les 20 secondes.</p>
        <ol className="status-timeline">
          {order.statusHistory.map((entry, index) => (
            <li className={index === order.statusHistory.length - 1 ? "is-current" : ""} key={`${entry.status}-${entry.createdAt}`}>
              <span className="timeline-dot" />
              <div><strong>{labels[entry.status] || entry.status}</strong><time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString("fr-CD", { dateStyle: "medium", timeStyle: "short" })}</time>{entry.note && <p>{entry.note}</p>}</div>
            </li>
          ))}
        </ol>
      </div>
      <aside className="cart-summary">
        <p className="eyebrow">Détails</p>
        {order.items.map((item, index) => (
          <div className="summary-row" key={`${item.productName}-${index}`}>
            <span>{item.quantity} × {item.productName}{item.options.length > 0 && <small className="summary-subline">{item.options.map((option) => option.name).join(", ")}</small>}</span>
            <strong>{formatMoney(item.lineTotal, order.currency)}</strong>
          </div>
        ))}
        <div className="summary-divider" />
        <div className="summary-row"><span>Réception</span><strong>{order.type === "DELIVERY" ? "Livraison" : "Retrait"}</strong></div>
        {order.type === "DELIVERY" && <div className="summary-row"><span>Livraison</span><strong>{formatMoney(order.deliveryFee, order.currency)}</strong></div>}
        <div className="summary-row summary-total"><span>Total</span><strong>{formatMoney(order.total, order.currency)}</strong></div>
        <p className="summary-note">Le paiement sera dû en espèces à la réception.</p>
        <Link className="summary-back" href="/menu">Retour à la carte</Link>
      </aside>
    </div>
  );
}
