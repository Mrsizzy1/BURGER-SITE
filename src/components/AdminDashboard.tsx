"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/format";

type Tab = "dashboard" | "orders" | "products" | "categories" | "promotions" | "settings";
type Category = { id: string; name: string; slug: string; sortOrder: number; active: boolean };
type ProductOption = { id: string; name: string; priceDelta: string; active: boolean };
type Product = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  price: string;
  categoryId: string;
  available: boolean;
  published: boolean;
  popular: boolean;
  preparationMinutes: number | null;
  archivedAt: string | null;
  category: { id: string; name: string };
  options: ProductOption[];
};
type Order = {
  id: string;
  reference: string;
  type: "DELIVERY" | "PICKUP";
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  currency: string;
  subtotal: string;
  deliveryFee: string;
  total: string;
  deliveryAddress: string | null;
  deliveryZoneName: string | null;
  instructions: string | null;
  cancellationReason: string | null;
  restaurantWhatsappPhone: string;
  createdAt: string;
  customer: { name: string; phone: string };
  items: Array<{ productName: string; quantity: number; unitPrice: string; lineTotal: string; options: Array<{ name: string }> }>;
  statusHistory: Array<{ status: string; note: string | null; createdAt: string }>;
  notifications: Array<{ channel: string; status: string; errorMessage: string | null; createdAt: string }>;
};
type Promotion = { id: string; title: string; description: string; imageUrl: string | null; startsAt: string | null; endsAt: string | null; active: boolean };
type Settings = {
  id: string;
  name: string;
  address: string;
  phone: string;
  whatsappPhone: string;
  plusCode: string;
  latitude: string;
  longitude: string;
  currency: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  openingHours: Record<string, string> | null;
  openingHoursText?: string;
  whatsappConfigured?: boolean;
};
type Zone = { id: string; name: string; fee: string; active: boolean };
type Stats = {
  totalOrders: number;
  todayOrders: number;
  pendingOrders: number;
  paidRevenue: Array<{ amount: string; currency: string }>;
  periodDays: number;
  topProducts: Array<{ name: string; quantity: number }>;
  recentOrders: Array<{ id: string; reference: string; status: string; total: string; currency: string; createdAt: string; customer: { name: string } }>;
};

const statusLabels: Record<string, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  PREPARING: "En préparation",
  READY: "Prête",
  OUT_FOR_DELIVERY: "En livraison",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

const transitions: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"],
  OUT_FOR_DELIVERY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "dashboard", label: "Vue d’ensemble" },
  { id: "orders", label: "Commandes" },
  { id: "products", label: "Produits" },
  { id: "categories", label: "Catégories" },
  { id: "promotions", label: "Promotions" },
  { id: "settings", label: "Restaurant" },
];

async function requestJson(url: string, init?: RequestInit) {
  const response = await fetch(url, { cache: "no-store", ...init });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "La requête a échoué.");
  return data;
}

function emptyProduct(categoryId = "") {
  return {
    id: "",
    name: "",
    description: "",
    imageUrl: "",
    price: "",
    categoryId,
    available: false,
    published: false,
    popular: false,
    preparationMinutes: "",
    optionsText: "",
  };
}

export function AdminDashboard({ userName }: { userName: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [period, setPeriod] = useState(30);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [zones, setZones] = useState<Zone[]>([]);
  const [editingProduct, setEditingProduct] = useState(emptyProduct());
  const [categoryName, setCategoryName] = useState("");
  const [newZone, setNewZone] = useState({ name: "", fee: "" });
  const [promotionForm, setPromotionForm] = useState({ title: "", description: "" });
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersHasMore, setOrdersHasMore] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setError("");
    try {
      const [statsResult, orderResult, productResult, promotionResult, settingsResult] =
        await Promise.all([
          requestJson(`/api/admin/stats?days=${period}`),
          requestJson(`/api/admin/orders?page=${ordersPage}${orderFilter === "ALL" ? "" : `&status=${orderFilter}`}`),
          requestJson("/api/admin/products"),
          requestJson("/api/admin/promotions"),
          requestJson("/api/admin/settings"),
        ]);
      setStats(statsResult as Stats);
      setOrders((orderResult as { orders: Order[]; hasMore: boolean }).orders);
      setOrdersHasMore((orderResult as { hasMore: boolean }).hasMore);
      setProducts((productResult as { products: Product[] }).products);
      setCategories((productResult as { categories: Category[] }).categories);
      setPromotions((promotionResult as { promotions: Promotion[] }).promotions);
      setSettings({
        ...(settingsResult as { settings: Settings }).settings,
        whatsappConfigured: (settingsResult as { whatsappConfigured: boolean }).whatsappConfigured,
      });
      setZones((settingsResult as { zones: Zone[] }).zones);
    } catch (reason) {
      if (reason instanceof Error && reason.message === "Authentification requise.") {
        router.replace("/admin/login");
        return;
      }
      setError(reason instanceof Error ? reason.message : "Les données d’administration sont indisponibles.");
    } finally {
      setLoading(false);
    }
  }, [orderFilter, ordersPage, period, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  async function logout() {
    try {
      await requestJson("/api/admin/logout", { method: "POST" });
      router.replace("/admin/login");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Déconnexion impossible.");
    }
  }

  async function updateOrder(order: Order, status?: string, paymentStatus?: string) {
    let cancellationReason: string | undefined;
    if (status === "CANCELLED") {
      cancellationReason = window.prompt("Motif de l’annulation :")?.trim() || undefined;
      if (!cancellationReason) return;
    }
    if (paymentStatus === "PAID" && !window.confirm("Confirmez-vous avoir reçu le paiement en espèces ?")) return;
    setError("");
    try {
      await requestJson(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, paymentStatus, cancellationReason }),
      });
      setNotice(`Commande ${order.reference} mise à jour.`);
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La commande n’a pas pu être mise à jour.");
    }
  }

  function editProduct(product: Product) {
    setEditingProduct({
      id: product.id,
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl || "",
      price: product.price,
      categoryId: product.categoryId,
      available: product.available,
      published: product.published,
      popular: product.popular,
      preparationMinutes: product.preparationMinutes?.toString() || "",
      optionsText: product.options.map((option) => `${option.name} | ${option.priceDelta}`).join("\n"),
    });
    document.getElementById("product-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const options = editingProduct.optionsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [name, priceDelta] = line.split("|").map((part) => part.trim());
          if (!name || !priceDelta || !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(priceDelta)) {
            throw new Error("Saisissez les options au format « Nom | supplément ».");
          }
          return { name, priceDelta, active: true };
        });
      const body = {
        name: editingProduct.name,
        description: editingProduct.description,
        imageUrl: editingProduct.imageUrl || null,
        price: editingProduct.price || null,
        categoryId: editingProduct.categoryId,
        available: editingProduct.available,
        published: editingProduct.published,
        popular: editingProduct.popular,
        preparationMinutes: editingProduct.preparationMinutes
          ? Number(editingProduct.preparationMinutes)
          : null,
        options,
      };
      await requestJson(
        editingProduct.id ? `/api/admin/products/${editingProduct.id}` : "/api/admin/products",
        {
          method: editingProduct.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      setNotice("Produit enregistré.");
      setEditingProduct(emptyProduct(categories[0]?.id || ""));
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Le produit n’a pas pu être enregistré.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    setError("");
    try {
      const formData = new FormData();
      formData.set("file", file);
      const result = await requestJson("/api/admin/upload", { method: "POST", body: formData });
      setEditingProduct((current) => ({ ...current, imageUrl: result.imageUrl }));
      setNotice("Image téléversée. Enregistrez le produit pour appliquer la modification.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Le téléversement a échoué.");
    }
  }

  async function archiveProduct(product: Product) {
    if (!window.confirm(`Archiver « ${product.name} » ?`)) return;
    try {
      await requestJson(`/api/admin/products/${product.id}`, { method: "DELETE" });
      setNotice("Produit archivé.");
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "L’archivage a échoué.");
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await requestJson("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: categoryName, sortOrder: categories.length + 1, active: true }),
      });
      setCategoryName("");
      setNotice("Catégorie ajoutée.");
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La catégorie n’a pas pu être créée.");
    }
  }

  async function toggleCategory(category: Category) {
    try {
      await requestJson(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: category.name, sortOrder: category.sortOrder, active: !category.active }),
      });
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La catégorie n’a pas pu être modifiée.");
    }
  }

  async function addZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await requestJson("/api/admin/zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newZone, active: true }),
      });
      setNewZone({ name: "", fee: "" });
      setNotice("Zone de livraison ajoutée.");
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La zone n’a pas pu être créée.");
    }
  }

  async function toggleZone(zone: Zone) {
    try {
      await requestJson(`/api/admin/zones/${zone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: zone.name, fee: zone.fee, active: !zone.active }),
      });
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La zone n’a pas pu être modifiée.");
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setError("");
    try {
      const openingHours = settings.openingHoursText
        ? Object.fromEntries(
            settings.openingHoursText
              .split("\n")
              .map((line) => line.split(":").map((part) => part.trim()))
              .filter((parts) => parts.length >= 2 && parts[0] && parts.slice(1).join(":"))
              .map((parts) => [parts[0], parts.slice(1).join(":")]),
          )
        : null;
      const values = {
        name: settings.name,
        address: settings.address,
        phone: settings.phone,
        whatsappPhone: settings.whatsappPhone,
        plusCode: settings.plusCode,
        latitude: settings.latitude,
        longitude: settings.longitude,
        currency: settings.currency,
        pickupEnabled: settings.pickupEnabled,
        deliveryEnabled: settings.deliveryEnabled,
        openingHours,
      };
      await requestJson("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, openingHours }),
      });
      setNotice("Informations du restaurant enregistrées.");
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La configuration n’a pas pu être enregistrée.");
    }
  }

  async function createPromotion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await requestJson("/api/admin/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: promotionForm.title,
          description: promotionForm.description,
          imageUrl: null,
          startsAt: null,
          endsAt: null,
          active: true,
        }),
      });
      setPromotionForm({ title: "", description: "" });
      setNotice("Promotion créée.");
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La promotion n’a pas pu être créée.");
    }
  }

  async function togglePromotion(promotion: Promotion) {
    try {
      await requestJson(`/api/admin/promotions/${promotion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: promotion.title,
          description: promotion.description,
          imageUrl: promotion.imageUrl,
          startsAt: promotion.startsAt,
          endsAt: promotion.endsAt,
          active: !promotion.active,
        }),
      });
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La promotion n’a pas pu être modifiée.");
    }
  }

  return (
    <section className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-brand"><span className="brand-mark" aria-hidden="true">TBK</span><div><strong>Administration</strong><small>The Burger King · Lubumbashi</small></div></div>
        <div className="admin-user"><span>{userName}</span><button className="text-button" onClick={logout} type="button">Déconnexion</button></div>
      </header>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <p className="eyebrow">Gestion du restaurant</p>
          <nav aria-label="Sections d’administration">
            {tabs.map((item) => (
              <button
                aria-current={tab === item.id ? "page" : undefined}
                className={tab === item.id ? "admin-nav-item is-current" : "admin-nav-item"}
                key={item.id}
                onClick={() => { setTab(item.id); setError(""); setNotice(""); }}
                type="button"
              >
                {item.label}{item.id === "orders" && stats?.pendingOrders ? <span className="nav-count">{stats.pendingOrders}</span> : null}
              </button>
            ))}
          </nav>
          <a className="admin-view-site" href="/" target="_blank" rel="noreferrer">Voir le site public ↗</a>
        </aside>
        <div className="admin-content">
          <div className="admin-content-heading">
            <div><p className="eyebrow">The Burger King</p><h1>{tabs.find((item) => item.id === tab)?.label}</h1></div>
            <button className="button button-outline button-small" disabled={loading} onClick={() => void loadData()} type="button">Actualiser</button>
          </div>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          {notice && <p className="notice notice-success" role="status">{notice}</p>}
          {loading && !stats ? <p className="loading-message">Chargement du tableau de bord…</p> : null}

          {tab === "dashboard" && stats && (
            <div className="admin-panel">
              <div className="period-picker">
                <label htmlFor="stats-period">Période</label>
                <select id="stats-period" onChange={(event) => setPeriod(Number(event.target.value))} value={period}>
                  <option value={7}>7 derniers jours</option><option value={30}>30 derniers jours</option><option value={90}>90 derniers jours</option>
                </select>
              </div>
              <div className="stat-grid">
                <article className="stat-card"><span>Commandes enregistrées</span><strong>{stats.totalOrders}</strong></article>
                <article className="stat-card"><span>Commandes aujourd’hui</span><strong>{stats.todayOrders}</strong></article>
                <article className="stat-card"><span>À confirmer</span><strong>{stats.pendingOrders}</strong></article>
                <article className="stat-card"><span>Chiffre d’affaires payé · {period} j</span><strong>{stats.paidRevenue.length ? stats.paidRevenue.map((item) => formatMoney(item.amount, item.currency)).join(" · ") : "Aucun paiement confirmé"}</strong></article>
              </div>
              <div className="admin-columns">
                <section className="admin-card"><div className="admin-card-heading"><h2>Dernières commandes</h2><button className="text-button" onClick={() => setTab("orders")} type="button">Tout voir →</button></div>
                  {stats.recentOrders.length ? stats.recentOrders.map((order) => (
                    <div className="compact-order" key={order.id}><div><strong>{order.reference}</strong><span>{order.customer.name}</span></div><div><span className={`status-chip status-${order.status.toLowerCase()}`}>{statusLabels[order.status]}</span><strong>{formatMoney(order.total, order.currency)}</strong></div></div>
                  )) : <p className="empty-admin">Aucune commande pour le moment.</p>}
                </section>
                <section className="admin-card"><div className="admin-card-heading"><h2>Plats les plus commandés</h2></div>
                  {stats.topProducts.length ? stats.topProducts.map((item) => <div className="top-product" key={item.name}><span>{item.name}</span><strong>{item.quantity} vendu{item.quantity > 1 ? "s" : ""}</strong></div>) : <p className="empty-admin">Les statistiques apparaîtront après les commandes.</p>}
                </section>
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="admin-panel">
              <div className="order-filter">
                <label htmlFor="order-filter">Afficher</label>
                <select id="order-filter" onChange={(event) => { setOrderFilter(event.target.value); setOrdersPage(1); }} value={orderFilter}>
                  <option value="ALL">Toutes les commandes</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              {orders.length ? <div className="order-list">{orders.map((order) => (
                <article className="admin-order" key={order.id}>
                  <div className="admin-order-heading"><div><p className="eyebrow">{new Date(order.createdAt).toLocaleString("fr-CD", { dateStyle: "medium", timeStyle: "short" })}</p><h2>{order.reference}</h2><span className="status-chip">{statusLabels[order.status]}</span></div><strong className="admin-order-total">{formatMoney(order.total, order.currency)}</strong></div>
                  <div className="admin-order-customer"><strong>{order.customer.name}</strong><a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a><span>{order.type === "DELIVERY" ? `Livraison${order.deliveryZoneName ? ` · ${order.deliveryZoneName}` : ""}` : "Retrait au restaurant"}</span></div>
                  {order.deliveryAddress && <p className="admin-order-address">{order.deliveryAddress}</p>}
                  <ul className="admin-order-items">{order.items.map((item, index) => <li key={`${item.productName}-${index}`}><span>{item.quantity} × {item.productName}{item.options.length > 0 ? ` · ${item.options.map((option) => option.name).join(", ")}` : ""}</span><strong>{formatMoney(item.lineTotal, order.currency)}</strong></li>)}</ul>
                  {order.instructions && <p className="admin-order-note"><strong>Instructions :</strong> {order.instructions}</p>}
                  {order.cancellationReason && <p className="admin-order-note"><strong>Motif :</strong> {order.cancellationReason}</p>}
                  <div className="admin-order-actions">
                    {transitions[order.status]?.length > 0 && <label>Statut<select aria-label={`Modifier le statut ${order.reference}`} onChange={(event) => { if (event.target.value) void updateOrder(order, event.target.value); }} value=""><option value="">Changer…</option>{transitions[order.status].map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>}
                    <span className="payment-chip">{order.paymentStatus === "PAID" ? "Payée" : order.paymentStatus === "REFUNDED" ? "Remboursée" : "À payer"}</span>
                    {order.paymentStatus === "UNPAID" && order.status !== "CANCELLED" && <button className="button button-outline button-small" onClick={() => void updateOrder(order, undefined, "PAID")} type="button">Confirmer le paiement</button>}
                    {order.notifications.some((notification) => notification.channel === "WHATSAPP" && notification.status !== "SENT") && <a className="button button-outline button-small" href={`https://wa.me/${order.restaurantWhatsappPhone.replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour, la commande ${order.reference} de ${order.customer.name} (${order.customer.phone}) est enregistrée. Total : ${formatMoney(order.total, order.currency)}.`)}`} rel="noreferrer" target="_blank">WhatsApp manuel ↗</a>}
                  </div>
                  <details className="order-history"><summary>Historique et notifications</summary><ol>{order.statusHistory.map((entry) => <li key={`${entry.status}-${entry.createdAt}`}><span>{statusLabels[entry.status]}</span><time>{new Date(entry.createdAt).toLocaleString("fr-CD", { dateStyle: "short", timeStyle: "short" })}</time>{entry.note && <small>{entry.note}</small>}</li>)}</ol>{order.notifications.map((notification, index) => <p key={`${notification.channel}-${index}`}>{notification.channel === "DASHBOARD" ? "Tableau de bord" : "WhatsApp"} : {notification.status === "SENT" ? "confirmée" : notification.status === "FAILED" ? `échec${notification.errorMessage ? ` — ${notification.errorMessage}` : ""}` : "en attente / non confirmée"}</p>)}</details>
                </article>
              ))}</div> : <p className="empty-admin">Aucune commande ne correspond à ce filtre.</p>}
              <div className="order-pagination">
                <button className="button button-outline button-small" disabled={ordersPage <= 1} onClick={() => setOrdersPage((current) => Math.max(1, current - 1))} type="button">Précédentes</button>
                <span>Page {ordersPage}</span>
                <button className="button button-outline button-small" disabled={!ordersHasMore} onClick={() => setOrdersPage((current) => current + 1)} type="button">Suivantes</button>
              </div>
            </div>
          )}

          {tab === "products" && (
            <div className="admin-panel">
              <section className="admin-card product-editor" id="product-editor">
                <div className="admin-card-heading"><div><h2>{editingProduct.id ? "Modifier un produit" : "Ajouter un produit"}</h2><p>Un prix est requis avant de publier un plat.</p></div>{editingProduct.id && <button className="text-button" onClick={() => setEditingProduct(emptyProduct(categories[0]?.id || ""))} type="button">Nouveau produit</button>}</div>
                <form className="admin-form-grid" onSubmit={saveProduct}>
                  <label className="field-label">Nom<input maxLength={120} onChange={(event) => setEditingProduct({ ...editingProduct, name: event.target.value })} required value={editingProduct.name} /></label>
                  <label className="field-label">Catégorie<select onChange={(event) => setEditingProduct({ ...editingProduct, categoryId: event.target.value })} required value={editingProduct.categoryId}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}{category.active ? "" : " (inactive)"}</option>)}</select></label>
                  <label className="field-label">Prix ({settings?.currency || "USD"})<input inputMode="decimal" onChange={(event) => setEditingProduct({ ...editingProduct, price: event.target.value })} placeholder="Saisir le vrai prix" value={editingProduct.price} /></label>
                  <label className="field-label">Préparation (minutes)<input inputMode="numeric" min="1" onChange={(event) => setEditingProduct({ ...editingProduct, preparationMinutes: event.target.value })} type="number" value={editingProduct.preparationMinutes} /></label>
                  <label className="field-label field-wide">Description<textarea maxLength={1000} onChange={(event) => setEditingProduct({ ...editingProduct, description: event.target.value })} rows={3} value={editingProduct.description} /></label>
                  <label className="field-label field-wide">Options facultatives <span className="field-hint">Une option par ligne : <code>Nom | supplément</code></span><textarea onChange={(event) => setEditingProduct({ ...editingProduct, optionsText: event.target.value })} placeholder={"Extra fromage | 1.50\nSauce maison | 0"} rows={3} value={editingProduct.optionsText} /></label>
                  <label className="field-label field-wide">Photo <input accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadImage(event.target.files?.[0])} type="file" /><small>{editingProduct.imageUrl || "JPEG, PNG ou WebP · 3 Mo maximum"}</small></label>
                  <div className="check-row"><label><input checked={editingProduct.available} onChange={(event) => setEditingProduct({ ...editingProduct, available: event.target.checked })} type="checkbox" /> Disponible</label><label><input checked={editingProduct.published} onChange={(event) => setEditingProduct({ ...editingProduct, published: event.target.checked })} type="checkbox" /> Publié</label><label><input checked={editingProduct.popular} onChange={(event) => setEditingProduct({ ...editingProduct, popular: event.target.checked })} type="checkbox" /> Populaire</label></div>
                  <button className="button button-primary" disabled={saving || categories.length === 0} type="submit">{saving ? "Enregistrement…" : "Enregistrer le produit"}</button>
                </form>
              </section>
              <section className="admin-card"><div className="admin-card-heading"><h2>Catalogue ({products.length})</h2></div><div className="table-scroll"><table className="admin-table"><thead><tr><th>Produit</th><th>Catégorie</th><th>Prix</th><th>État</th><th>Actions</th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><strong>{product.name}</strong>{product.archivedAt && <small>Archivé</small>}</td><td>{product.category.name}</td><td>{product.price ? formatMoney(product.price, settings?.currency) : "À renseigner"}</td><td>{product.published && product.available && !product.archivedAt ? "Publié" : "Non publié"}</td><td><button className="text-button" onClick={() => editProduct(product)} type="button">Modifier</button>{!product.archivedAt && <button className="text-button danger-text" onClick={() => void archiveProduct(product)} type="button">Archiver</button>}</td></tr>)}</tbody></table></div></section>
            </div>
          )}

          {tab === "categories" && (
            <div className="admin-panel">
              <section className="admin-card"><h2>Ajouter une catégorie</h2><form className="inline-form" onSubmit={saveCategory}><label className="field-label">Nom<input maxLength={100} onChange={(event) => setCategoryName(event.target.value)} required value={categoryName} /></label><button className="button button-primary" type="submit">Ajouter</button></form></section>
              <section className="admin-card"><div className="admin-card-heading"><h2>Catégories du menu</h2></div>{categories.map((category) => <div className="setting-row" key={category.id}><div><strong>{category.name}</strong><small>{category.active ? "Visible dans la carte" : "Masquée"}</small></div><button className="button button-outline button-small" onClick={() => void toggleCategory(category)} type="button">{category.active ? "Masquer" : "Activer"}</button></div>)}</section>
            </div>
          )}

          {tab === "promotions" && (
            <div className="admin-panel">
              <section className="admin-card"><h2>Créer une promotion</h2><form className="promotion-form" onSubmit={createPromotion}><label className="field-label">Titre<input maxLength={120} onChange={(event) => setPromotionForm({ ...promotionForm, title: event.target.value })} required value={promotionForm.title} /></label><label className="field-label">Description<textarea maxLength={1000} onChange={(event) => setPromotionForm({ ...promotionForm, description: event.target.value })} rows={3} value={promotionForm.description} /></label><button className="button button-primary" type="submit">Publier la promotion</button></form></section>
              <section className="admin-card"><h2>Promotions</h2>{promotions.length ? promotions.map((promotion) => <div className="setting-row" key={promotion.id}><div><strong>{promotion.title}</strong><small>{promotion.description}</small></div><button className="button button-outline button-small" onClick={() => void togglePromotion(promotion)} type="button">{promotion.active ? "Désactiver" : "Activer"}</button></div>) : <p className="empty-admin">Aucune promotion pour le moment.</p>}</section>
            </div>
          )}

          {tab === "settings" && settings && (
            <div className="admin-panel">
              <section className="admin-card"><div className="admin-card-heading"><div><h2>Informations affichées sur le site</h2><p>Les coordonnées et horaires sont visibles du public.</p></div></div>
                <form className="admin-form-grid" onSubmit={saveSettings}>
                  {([
                    ["name", "Nom du restaurant"], ["phone", "Téléphone"], ["whatsappPhone", "Numéro WhatsApp"],
                    ["address", "Adresse"], ["plusCode", "Code Plus"], ["latitude", "Latitude"],
                    ["longitude", "Longitude"],
                  ] as Array<[keyof Settings, string]>).map(([field, label]) => (
                    <label className={`field-label ${field === "address" ? "field-wide" : ""}`} key={field}>{label}<input maxLength={240} onChange={(event) => setSettings({ ...settings, [field]: event.target.value })} value={settings[field] as string} /></label>
                  ))}
                  <label className="field-label">Devise<select onChange={(event) => setSettings({ ...settings, currency: event.target.value })} value={settings.currency}><option value="USD">USD</option><option value="CDF">CDF</option></select></label>
                  <label className="field-label field-wide">Horaires <span className="field-hint">Une ligne par jour, format « Jour : heures », par exemple « Lundi : 11:00–21:00 ».</span><textarea onChange={(event) => setSettings({ ...settings, openingHoursText: event.target.value })} rows={5} value={settings.openingHoursText ?? Object.entries(settings.openingHours || {}).map(([day, hours]) => `${day} : ${hours}`).join("\n")} /></label>
                  <div className="check-row"><label><input checked={settings.pickupEnabled} onChange={(event) => setSettings({ ...settings, pickupEnabled: event.target.checked })} type="checkbox" /> Retrait activé</label><label><input checked={settings.deliveryEnabled} onChange={(event) => setSettings({ ...settings, deliveryEnabled: event.target.checked })} type="checkbox" /> Livraison activée</label></div>
                  <button className="button button-primary" type="submit">Enregistrer les informations</button>
                </form>
              </section>
              <section className="admin-card"><h2>Zones et frais de livraison ({settings.currency})</h2><form className="inline-form" onSubmit={addZone}><label className="field-label">Zone<input maxLength={100} onChange={(event) => setNewZone({ ...newZone, name: event.target.value })} required value={newZone.name} /></label><label className="field-label">Frais<input inputMode="decimal" onChange={(event) => setNewZone({ ...newZone, fee: event.target.value })} required value={newZone.fee} /></label><button className="button button-primary" type="submit">Ajouter la zone</button></form>{zones.map((zone) => <div className="setting-row" key={zone.id}><div><strong>{zone.name}</strong><small>{formatMoney(zone.fee, settings.currency)} · {zone.active ? "Active" : "Inactive"}</small></div><button className="button button-outline button-small" onClick={() => void toggleZone(zone)} type="button">{zone.active ? "Désactiver" : "Activer"}</button></div>)}</section>
              <section className="admin-card integration-note"><h2>Notifications et paiements</h2><p>WhatsApp Cloud API : {settings.whatsappConfigured ? "configurée" : "non configurée; le site propose un lien WhatsApp prérempli"}.</p><p>Paiement mobile : désactivé. Aucune commande ne sera présentée comme payée avant confirmation manuelle.</p><p>Les identifiants d’intégration se configurent sur le serveur, jamais dans le navigateur.</p></section>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
