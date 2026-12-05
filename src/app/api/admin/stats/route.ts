import { apiError, apiSuccess, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);
  const daysParam = new URL(request.url).searchParams.get("days") || "30";
  const days = Number(daysParam);
  if (![7, 30, 90].includes(days)) return apiError("Période de statistiques invalide.");

  const now = new Date();
  const lubumbashiDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lubumbashi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const startOfDay = new Date(`${lubumbashiDate}T00:00:00+02:00`);
  const periodStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const [total, today, pending, revenue, topProducts, recentOrders, settings] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { createdAt: { gte: startOfDay } } }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.groupBy({
        by: ["currency"],
        where: { paymentStatus: "PAID", createdAt: { gte: periodStart } },
        _sum: { total: true },
      }),
      prisma.orderItem.groupBy({
        by: ["productName"],
        where: { order: { status: { not: "CANCELLED" }, createdAt: { gte: periodStart } } },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          reference: true,
          status: true,
          total: true,
          currency: true,
          createdAt: true,
          customer: { select: { name: true } },
        },
      }),
      prisma.restaurantSettings.findUnique({ where: { id: "restaurant" }, select: { currency: true } }),
    ]);

  return apiSuccess({
    periodDays: days,
    totalOrders: total,
    todayOrders: today,
    pendingOrders: pending,
    paidRevenue: revenue.map((item) => ({
      amount: item._sum.total?.toString() ?? "0",
      currency: item.currency,
    })),
    currency: settings?.currency ?? "USD",
    topProducts: topProducts.map((item) => ({
      name: item.productName,
      quantity: item._sum.quantity ?? 0,
    })),
    recentOrders: recentOrders.map((order) => ({
      ...order,
      total: order.total.toString(),
    })),
  });
}
