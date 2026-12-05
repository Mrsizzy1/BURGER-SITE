import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { hashTrackingToken, createTrackingToken } from "@/lib/tracking";
import { orderInputSchema } from "@/lib/validation";
import { createWhatsAppFallback, sendWhatsAppMessage } from "@/lib/whatsapp";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function requestHash(value: z.infer<typeof orderInputSchema>) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function orderReference() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `TBK-${date}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);

  const idempotencyKey = request.headers.get("idempotency-key");
  if (!idempotencyKey || !z.string().uuid().safeParse(idempotencyKey).success) {
    return apiError("La clé de commande est invalide. Réessayez.", 400);
  }

  let input: z.infer<typeof orderInputSchema>;
  try {
    input = orderInputSchema.parse(await request.json());
  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiError(error.issues[0]?.message || "Les informations de commande sont invalides.");
    }
    return apiError("Impossible de lire les informations de commande.");
  }

  const normalizedPhone = input.phone.trim().replace(/[\s().-]/g, "");
  const data = { ...input, phone: normalizedPhone };
  const fingerprint = requestHash(data);
  const trackingToken = createTrackingToken(idempotencyKey);
  const tokenHash = hashTrackingToken(trackingToken);

  const existing = await prisma.order.findUnique({
    where: { idempotencyKey },
    include: { customer: true, notifications: { where: { channel: "WHATSAPP" } } },
  });
  if (existing) {
    if (existing.requestHash !== fingerprint) {
      return apiError("Cette clé est déjà associée à une autre commande.", 409);
    }
    return apiSuccess({
      reference: existing.reference,
      status: existing.status,
      trackingUrl: `/suivi/${trackingToken}`,
      whatsappStatus:
        existing.notifications[0]?.status.toLowerCase() || "not_configured",
      whatsappFallbackUrl: createWhatsAppFallback(
        existing.notifications[0]?.recipient || existing.restaurantWhatsappPhone,
        {
          reference: existing.reference,
          customerName: existing.customer.name,
          phone: existing.customer.phone,
          type: existing.type,
          total: existing.total.toString(),
          currency: existing.currency,
          deliveryAddress: existing.deliveryAddress,
        },
      ),
    });
  }

  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
  );
  const whatsappMessage: string[] = [];

  let order;
  try {
    order = await prisma.$transaction(
      async (tx) => {
        const settings = await tx.restaurantSettings.findUnique({
          where: { id: "restaurant" },
        });
        if (!settings) throw new Error("RESTAURANT_SETTINGS_MISSING");
        if (input.type === "DELIVERY" && !settings.deliveryEnabled) {
          throw new Error("DELIVERY_DISABLED");
        }
        if (input.type === "PICKUP" && !settings.pickupEnabled) {
          throw new Error("PICKUP_DISABLED");
        }

        const productIds = [...new Set(input.items.map((item) => item.productId))];
        const products = await tx.product.findMany({
          where: {
            id: { in: productIds },
            published: true,
            available: true,
            archivedAt: null,
            category: { active: true },
          },
          include: { options: { where: { active: true } } },
        });
        const productById = new Map(products.map((product) => [product.id, product]));
        if (products.length !== productIds.length) throw new Error("PRODUCT_UNAVAILABLE");

        let subtotal = new Prisma.Decimal(0);
        const itemCreates = input.items.map((item) => {
          const product = productById.get(item.productId);
          if (!product?.price) throw new Error("PRODUCT_UNAVAILABLE");

          const options = item.optionIds.map((optionId) => {
            const option = product.options.find((candidate) => candidate.id === optionId);
            if (!option) throw new Error("INVALID_PRODUCT_OPTION");
            return option;
          });
          const optionTotal = options.reduce(
            (total, option) => total.plus(option.priceDelta),
            new Prisma.Decimal(0),
          );
          const unitPrice = product.price.plus(optionTotal);
          const lineTotal = unitPrice.mul(item.quantity);
          subtotal = subtotal.plus(lineTotal);

          return {
            productId: product.id,
            productName: product.name,
            unitPrice,
            quantity: item.quantity,
            lineTotal,
            options: {
              create: options.map((option) => ({
                productOptionId: option.id,
                name: option.name,
                priceDelta: option.priceDelta,
              })),
            },
          };
        });

        let deliveryFee = new Prisma.Decimal(0);
        let deliveryZoneName: string | null = null;
        if (input.type === "DELIVERY") {
          const zone = await tx.deliveryZone.findFirst({
            where: {
              active: true,
              name: { equals: input.deliveryZoneName, mode: "insensitive" },
            },
          });
          if (!zone) throw new Error("DELIVERY_ZONE_UNAVAILABLE");
          deliveryFee = zone.fee;
          deliveryZoneName = zone.name;
        }

        const customer = await tx.customer.upsert({
          where: { phone: normalizedPhone },
          update: { name: input.customerName },
          create: { name: input.customerName, phone: normalizedPhone },
        });

        const createdOrder = await tx.order.create({
          data: {
            reference: orderReference(),
            trackingTokenHash: tokenHash,
            idempotencyKey,
            requestHash: fingerprint,
            customerId: customer.id,
            type: input.type,
            paymentMethod: input.paymentMethod,
            currency: settings.currency,
            restaurantWhatsappPhone: settings.whatsappPhone,
            subtotal,
            deliveryFee,
            total: subtotal.plus(deliveryFee),
            deliveryAddress: input.type === "DELIVERY" ? input.deliveryAddress : null,
            deliveryZoneName,
            instructions: input.instructions || null,
            items: { create: itemCreates },
            statusHistory: { create: { status: "PENDING", note: "Commande reçue." } },
            notifications: {
              create: [
                { channel: "DASHBOARD", status: "SENT" },
                ...(whatsappConfigured
                  ? [
                      {
                        channel: "WHATSAPP" as const,
                        status: "PENDING" as const,
                        recipient: settings.whatsappPhone,
                      },
                    ]
                  : []),
              ],
            },
          },
          include: {
            customer: true,
            items: { include: { options: true } },
            notifications: { where: { channel: "WHATSAPP" } },
          },
        });

        const details = [
          `Nouvelle commande ${createdOrder.reference}`,
          `Client : ${customer.name} — ${customer.phone}`,
          `Réception : ${input.type === "DELIVERY" ? "Livraison" : "Retrait"}`,
          ...(createdOrder.deliveryAddress ? [`Adresse : ${createdOrder.deliveryAddress}`] : []),
          ...createdOrder.items.map(
            (item) =>
              `${item.quantity} × ${item.productName}${
                item.options.length ? ` (${item.options.map((option) => option.name).join(", ")})` : ""
              }`,
          ),
          `Total : ${formatMoney(createdOrder.total.toString(), createdOrder.currency)}`,
          `Paiement : ${input.paymentMethod === "CASH_ON_DELIVERY" ? "À la livraison" : "Au retrait"}`,
          ...(input.instructions ? [`Instructions : ${input.instructions}`] : []),
        ];
        whatsappMessage.push(details.join("\n"));
        return createdOrder;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    const concurrentOrder = await prisma.order.findUnique({
      where: { idempotencyKey },
      include: { notifications: { where: { channel: "WHATSAPP" } } },
    });
    if (concurrentOrder && concurrentOrder.requestHash === fingerprint) {
      return apiSuccess({
        reference: concurrentOrder.reference,
        status: concurrentOrder.status,
        trackingUrl: `/suivi/${trackingToken}`,
        whatsappStatus:
          concurrentOrder.notifications[0]?.status.toLowerCase() || "not_configured",
        whatsappFallbackUrl: createWhatsAppFallback(concurrentOrder.restaurantWhatsappPhone, {
          reference: concurrentOrder.reference,
          customerName: data.customerName,
          phone: normalizedPhone,
          type: concurrentOrder.type,
          total: concurrentOrder.total.toString(),
          currency: concurrentOrder.currency,
          deliveryAddress: concurrentOrder.deliveryAddress,
        }),
      });
    }
    const message = error instanceof Error ? error.message : "";
    if (message === "PRODUCT_UNAVAILABLE") {
      return apiError("Un produit de votre panier n'est plus disponible.", 409);
    }
    if (message === "INVALID_PRODUCT_OPTION") {
      return apiError("Une option choisie n'est plus disponible. Actualisez le menu.", 409);
    }
    if (message === "DELIVERY_ZONE_UNAVAILABLE") {
      return apiError("Cette zone de livraison n'est pas disponible.", 400);
    }
    if (message === "DELIVERY_DISABLED" || message === "PICKUP_DISABLED") {
      return apiError("Ce mode de réception est momentanément indisponible.", 409);
    }
    if (message === "RESTAURANT_SETTINGS_MISSING") {
      return apiError("La configuration du restaurant doit être terminée avant les commandes.", 503);
    }
    console.error("Échec d'enregistrement de la commande.", error);
    return apiError("La commande n'a pas pu être enregistrée. Réessayez.", 503);
  }

  let whatsappStatus = "not_configured";
  const whatsappNotification = order.notifications[0];
  if (whatsappNotification) {
    try {
      const result = await sendWhatsAppMessage(
        whatsappNotification.recipient || "",
        whatsappMessage[0],
      );
      whatsappStatus = result.status;
      if (result.status === "sent") {
        await prisma.notification.update({
          where: { id: whatsappNotification.id },
          data: { status: "SENT", providerId: result.providerId, sentAt: new Date() },
        });
      } else if (result.status === "failed") {
        await prisma.notification.update({
          where: { id: whatsappNotification.id },
          data: { status: "FAILED", errorMessage: result.error },
        });
        console.error("WhatsApp a refusé la notification de commande.", result.error);
      }
    } catch (error) {
      whatsappStatus = "pending";
      console.error("Envoi WhatsApp non confirmé; la commande est conservée.", error);
    }
  }

  const whatsappFallbackUrl = createWhatsAppFallback(
    order.restaurantWhatsappPhone,
    {
      reference: order.reference,
      customerName: order.customer.name,
      phone: order.customer.phone,
      type: order.type,
      total: order.total.toString(),
      currency: order.currency,
      deliveryAddress: order.deliveryAddress,
    },
  );

  return apiSuccess(
    {
      reference: order.reference,
      status: order.status,
      trackingUrl: `/suivi/${trackingToken}`,
      whatsappStatus,
      whatsappFallbackUrl,
    },
    201,
  );
}
