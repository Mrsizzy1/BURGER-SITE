import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [categories, products, settings] = await Promise.all([
      prisma.category.findMany({
        where: { active: true },
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true },
      }),
      prisma.product.findMany({
        where: {
          published: true,
          available: true,
          archivedAt: null,
          price: { not: null },
          category: { active: true },
        },
        orderBy: [{ popular: "desc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          imageUrl: true,
          price: true,
          popular: true,
          preparationMinutes: true,
          categoryId: true,
          options: {
            where: { active: true },
            orderBy: { name: "asc" },
            select: { id: true, name: true, priceDelta: true },
          },
        },
      }),
      prisma.restaurantSettings.findUnique({ where: { id: "restaurant" } }),
    ]);

    return apiSuccess({
      categories,
      products: products.map((product) => ({
        ...product,
        price: product.price?.toString() ?? null,
        options: product.options.map((option) => ({
          ...option,
          priceDelta: option.priceDelta.toString(),
        })),
      })),
      settings: settings
        ? {
            name: settings.name,
            currency: settings.currency,
            pickupEnabled: settings.pickupEnabled,
            deliveryEnabled: settings.deliveryEnabled,
          }
        : null,
    });
  } catch {
    return apiError("Le menu est temporairement indisponible.", 503);
  }
}
