"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/format";

type Zone = { id: string; name: string; fee: string };
type Settings = { enabled: boolean; pickupEnabled: boolean; currency: string; zones: Zone[] };
type CreatedOrder = {
  reference: string;
  status: string;
  trackingUrl: string;
  whatsappStatus: string;
  whatsappFallbackUrl: string;
};

export function CheckoutForm() {
  const { lines, subtotal, clearCart } = useCart();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [mode, setMode] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [zoneId, setZoneId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  useEffect(() => {
    fetch("/api/delivery-zones", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Options de livraison indisponibles.");
        setSettings(data as Settings);
        if (!data.pickupEnabled && data.enabled) setMode("DELIVERY");
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Options de livraison indisponibles."),
      );
  }, []);

  const selectedZone = settings?.zones.find((zone) => zone.id === zoneId);
  const deliveryFee = mode === "DELIVERY" && selectedZone ? Number(selectedZone.fee) : 0;
  const currency = settings?.currency || "USD";
  const estimatedTotal = useMemo(() => subtotal + deliveryFee, [deliveryFee, subtotal]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!lines.length) {
      setError("Votre panier est vide.");
      return;
    }
    if (mode === "DELIVERY" && !selectedZone) {
      setError("Choisissez une zone de livraison.");
      return;
    }

    setBusy(true);
    try {
      const storageKey = "tbk-pending-order-key";
      const idempotencyKey =
        sessionStorage.getItem(storageKey) || window.crypto.randomUUID();
      sessionStorage.setItem(storageKey, idempotencyKey);
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          customerName,
          phone,
          type: mode,
          paymentMethod: mode === "DELIVERY" ? "CASH_ON_DELIVERY" : "CASH_ON_PICKUP",
          deliveryAddress: mode === "DELIVERY" ? address : undefined,
          deliveryZoneName: mode === "DELIVERY" ? selectedZone?.name : undefined,
          instructions: instructions || undefined,
          items: lines.map((line) => ({
            productId: line.product.id,
            quantity: line.quantity,
            optionIds: line.options.map((option) => option.id),
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "La commande n'a pas pu être enregistrée.");
      setCreatedOrder(result as CreatedOrder);
      clearCart();
      sessionStorage.removeItem(storageKey);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La commande n'a pas pu être enregistrée.");
    } finally {
      setBusy(false);
    }
  }

  if (createdOrder) {
    const whatsappConfirmed = createdOrder.whatsappStatus === "sent";
    return (
      <section className="order-confirmation" aria-live="polite">
        <span className="confirmation-mark" aria-hidden="true">✓</span>
        <p className="eyebrow">Commande enregistrée</p>
        <h2>Merci, {customerName}.</h2>
        <p>Votre commande <strong>{createdOrder.reference}</strong> est en attente de confirmation par le restaurant.</p>
        <p className="confirmation-note">
          {whatsappConfirmed
            ? "Le restaurant a reçu une notification WhatsApp confirmée."
            : "La commande est bien enregistrée dans le tableau de bord. La notification WhatsApp n’a pas été confirmée."}
        </p>
        <div className="confirmation-actions">
          <Link className="button button-primary" href={createdOrder.trackingUrl}>Suivre ma commande</Link>
          {!whatsappConfirmed && (
            <a className="button button-outline" href={createdOrder.whatsappFallbackUrl} rel="noreferrer" target="_blank">
              Contacter le restaurant sur WhatsApp ↗
            </a>
          )}
        </div>
        <p className="payment-reminder">Paiement en espèces à la réception. Aucun paiement en ligne n’a été effectué.</p>
      </section>
    );
  }

  if (!lines.length) {
    return (
      <div className="empty-state cart-empty">
        <h2>Il n’y a rien à commander.</h2>
        <p>Ajoutez d’abord un plat à votre panier.</p>
        <Link className="button button-primary" href="/menu">Voir la carte</Link>
      </div>
    );
  }

  return (
    <form className="checkout-layout" onSubmit={submit}>
      <div className="checkout-fields">
        <section className="form-panel">
          <p className="eyebrow">01 · Vos coordonnées</p>
          <label className="field-label">Nom complet<input autoComplete="name" maxLength={100} onChange={(event) => setCustomerName(event.target.value)} required value={customerName} /></label>
          <label className="field-label">Téléphone<input autoComplete="tel" inputMode="tel" maxLength={24} onChange={(event) => setPhone(event.target.value)} placeholder="+243 ..." required value={phone} /></label>
        </section>
        <section className="form-panel">
          <p className="eyebrow">02 · Réception</p>
          <div className="choice-grid">
            <label className={mode === "PICKUP" ? "choice-card is-selected" : "choice-card"}>
              <input checked={mode === "PICKUP"} disabled={settings?.pickupEnabled === false} onChange={() => setMode("PICKUP")} type="radio" />
              <span><strong>Retrait au restaurant</strong><small>Avenue des Chutes, Lubumbashi</small></span>
            </label>
            <label className={mode === "DELIVERY" ? "choice-card is-selected" : "choice-card"}>
              <input checked={mode === "DELIVERY"} disabled={settings?.enabled === false} onChange={() => setMode("DELIVERY")} type="radio" />
              <span><strong>Livraison</strong><small>Frais calculés selon la zone</small></span>
            </label>
          </div>
          {mode === "DELIVERY" && (
            <>
              <label className="field-label">Zone de livraison
                <select onChange={(event) => setZoneId(event.target.value)} required value={zoneId}>
                  <option value="">Choisir une zone</option>
                  {settings?.zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name} · {formatMoney(zone.fee, currency)}</option>)}
                </select>
              </label>
              {settings && (!settings.enabled || settings.zones.length === 0) && (
                <p className="notice notice-error">La livraison n’est pas encore configurée par le restaurant.</p>
              )}
              <label className="field-label">Adresse de livraison<textarea autoComplete="street-address" maxLength={300} onChange={(event) => setAddress(event.target.value)} required rows={3} value={address} /></label>
            </>
          )}
        </section>
        <section className="form-panel">
          <p className="eyebrow">03 · Paiement</p>
          <div className="payment-choice">
            <span className="payment-dot" aria-hidden="true" />
            <span><strong>Espèces {mode === "DELIVERY" ? "à la livraison" : "au retrait"}</strong><small>Aucun paiement en ligne ne sera prélevé.</small></span>
          </div>
          <label className="field-label">Instructions particulières (facultatif)<textarea maxLength={500} onChange={(event) => setInstructions(event.target.value)} rows={3} value={instructions} /></label>
        </section>
      </div>

      <aside className="cart-summary checkout-summary">
        <p className="eyebrow">Votre commande</p>
        {lines.map((line) => (
          <div className="summary-row" key={`${line.product.id}:${line.options.map((option) => option.id).join(",")}`}>
            <span>{line.quantity} × {line.product.name}</span>
            <strong>{formatMoney((Number(line.product.price) + line.options.reduce((sum, option) => sum + Number(option.priceDelta), 0)) * line.quantity, currency)}</strong>
          </div>
        ))}
        <div className="summary-divider" />
        <div className="summary-row"><span>Sous-total</span><strong>{formatMoney(subtotal, currency)}</strong></div>
        <div className="summary-row"><span>Livraison</span><strong>{mode === "PICKUP" ? "—" : selectedZone ? formatMoney(deliveryFee, currency) : "À choisir"}</strong></div>
        <div className="summary-row summary-total"><span>Total estimé</span><strong>{formatMoney(estimatedTotal, currency)}</strong></div>
        <p className="summary-note">Le prix définitif est recalculé par le serveur avant l’enregistrement.</p>
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        {!settings && !error && <p className="loading-message">Vérification des modes de réception…</p>}
        <button className="button button-primary button-full" disabled={busy || (mode === "DELIVERY" && (!settings?.enabled || !selectedZone))} type="submit">
          {busy ? "Enregistrement…" : "Confirmer la commande"}
        </button>
        <p className="payment-reminder">La commande reste en attente jusqu’à confirmation du restaurant.</p>
      </aside>
    </form>
  );
}
