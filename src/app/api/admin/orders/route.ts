import { OrderStatus } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/api";

function isOrderStatus(value: string): value is OrderStatus {
  return Object.values(OrderStatus).some((status) => status === value);
}

export async function GET(request: Request) {
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const page = Number(searchParams.get("page") ?? "1");

  const status = statusParam && isOrderStatus(statusParam) ? statusParam : undefined;
  if (statusParam && !status) {
    return apiError("Filtre de statut invalide.");
  }
  if (!Number.isSafeInteger(page) || page < 1 || page > 10_000) {
    return apiError("Numéro de page invalide.");
  }

  const orders = await prisma.order.findMany({
    where: status ? { status } : undefined,
    skip: (page - 1) * 30,
    take: 31,
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { name: true, phone: true } },
      items: {
        include: { options: { select: { name: true, priceDelta: true } } },
      },
      statusHistory: { orderBy: { createdAt: "asc" } },
      notifications: { orderBy: { createdAt: "desc" } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });

  const visibleOrders = orders.slice(0, 30);

  return apiSuccess({
    page,
    hasMore: orders.length > 30,
    orders: visibleOrders.map((order) => ({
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
      payments: order.payments.map((payment) => ({
        ...payment,
        amount: payment.amount.toString(),
      })),
    })),
  });
}
