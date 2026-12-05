import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, zones] = await Promise.all([
      prisma.restaurantSettings.findUnique({ where: { id: "restaurant" } }),
      prisma.deliveryZone.findMany({
        where: { active: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, fee: true },
      }),
    ]);
    return apiSuccess({
      enabled: settings?.deliveryEnabled ?? false,
      pickupEnabled: settings?.pickupEnabled ?? false,
      currency: settings?.currency ?? "USD",
      zones: zones.map((zone) => ({ ...zone, fee: zone.fee.toString() })),
    });
  } catch {
    return apiError("Les zones de livraison sont temporairement indisponibles.", 503);
  }
}
