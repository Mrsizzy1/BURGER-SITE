import { apiError, apiSuccess } from "@/lib/api";
import { hashTrackingToken } from "@/lib/tracking";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  if (!/^[\w-]{30,60}$/.test(token)) return apiError("Commande introuvable.", 404);

  const order = await prisma.order.findUnique({
    where: { trackingTokenHash: hashTrackingToken(token) },
    select: {
      reference: true,
      status: true,
      type: true,
      currency: true,
      subtotal: true,
      deliveryFee: true,
      total: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: {
          productName: true,
          quantity: true,
          unitPrice: true,
          lineTotal: true,
          options: { select: { name: true, priceDelta: true } },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: { status: true, note: true, createdAt: true },
      },
    },
  });
  if (!order) return apiError("Commande introuvable.", 404);

  return apiSuccess({
    ...order,
    subtotal: order.subtotal.toString(),
    deliveryFee: order.deliveryFee.toString(),
    total: order.total.toString(),
    items: order.items.map((item) => ({
      ...item,
      unitPrice: item.unitPrice.toString(),
      lineTotal: item.lineTotal.toString(),
      options: item.options.map((option) => ({
        ...option,
        priceDelta: option.priceDelta.toString(),
      })),
    })),
  });
}
