export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "CANCELLED";

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"],
  OUT_FOR_DELIVERY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus) {
  return transitions[from].includes(to);
}

export function parseMinorUnits(value: string) {
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(value)) {
    throw new Error("Montant invalide.");
  }
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}

export function calculateTotalMinorUnits(
  lines: Array<{ unitPrice: string; quantity: number }>,
  deliveryFee: string,
) {
  if (lines.some((line) => !Number.isInteger(line.quantity) || line.quantity < 1)) {
    throw new Error("La quantité doit être un entier positif.");
  }

  return lines.reduce(
    (total, line) => total + parseMinorUnits(line.unitPrice) * BigInt(line.quantity),
    parseMinorUnits(deliveryFee),
  );
}

export function normalizePhone(phone: string) {
  return phone.trim().replace(/[\s().-]/g, "");
}
