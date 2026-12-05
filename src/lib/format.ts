export function formatMoney(value: string | number, currency = "USD") {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount)) return "Prix à confirmer";

  return new Intl.NumberFormat("fr-CD", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "CDF" ? 0 : 2,
  }).format(amount);
}

export function mapLink(latitude: string | number, longitude: string | number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${latitude},${longitude}`)}`;
}
