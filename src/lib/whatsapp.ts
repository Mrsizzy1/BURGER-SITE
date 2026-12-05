type WhatsAppOrder = {
  reference: string;
  customerName: string;
  phone: string;
  type: "DELIVERY" | "PICKUP";
  total: string;
  currency: string;
  deliveryAddress: string | null;
};

export function createWhatsAppFallback(phone: string, order: WhatsAppOrder) {
  const lines = [
    `Bonjour, je souhaite confirmer la commande ${order.reference}.`,
    `Client : ${order.customerName}`,
    `Téléphone : ${order.phone}`,
    `Réception : ${order.type === "DELIVERY" ? "Livraison" : "Retrait"}`,
    ...(order.deliveryAddress ? [`Adresse : ${order.deliveryAddress}`] : []),
    `Total : ${order.total} ${order.currency}`,
  ];
  const recipient = phone.replace(/\D/g, "");
  return `https://wa.me/${recipient}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export async function sendWhatsAppMessage(phone: string, message: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) return { status: "not_configured" as const };

  const version = process.env.WHATSAPP_API_VERSION || "v21.0";
  const response = await fetch(
    `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: phone.replace(/\D/g, ""),
        type: "text",
        text: { body: message },
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    },
  );

  const result = (await response.json().catch(() => null)) as
    | { messages?: Array<{ id?: string }>; error?: { message?: string } }
    | null;
  if (!response.ok || !result?.messages?.[0]?.id) {
    return {
      status: "failed" as const,
      error: result?.error?.message || `WhatsApp API: HTTP ${response.status}`,
    };
  }

  return { status: "sent" as const, providerId: result.messages[0].id };
}
