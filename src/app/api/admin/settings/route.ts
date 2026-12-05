import { Prisma } from "@prisma/client";
import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const hours = z.record(z.string().max(40), z.string().max(80)).nullable();
const settingsSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    address: z.string().trim().min(5).max(240),
    phone: z.string().trim().min(7).max(24),
    whatsappPhone: z.string().trim().min(7).max(24),
    plusCode: z.string().trim().max(60),
    latitude: z.string().regex(/^-?\d{1,3}(?:\.\d{1,7})?$/),
    longitude: z.string().regex(/^-?\d{1,3}(?:\.\d{1,7})?$/),
    currency: z.enum(["USD", "CDF"]),
    pickupEnabled: z.boolean(),
    deliveryEnabled: z.boolean(),
    openingHours: hours,
  })
  .strict()
  .superRefine((value, context) => {
    const latitude = Number(value.latitude);
    const longitude = Number(value.longitude);
    if (latitude < -90 || latitude > 90) {
      context.addIssue({ code: "custom", path: ["latitude"], message: "Latitude invalide." });
    }
    if (longitude < -180 || longitude > 180) {
      context.addIssue({ code: "custom", path: ["longitude"], message: "Longitude invalide." });
    }
  });

export async function GET() {
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);
  const [settings, zones] = await Promise.all([
    prisma.restaurantSettings.findUnique({ where: { id: "restaurant" } }),
    prisma.deliveryZone.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!settings) return apiError("Configuration du restaurant introuvable.", 503);
  return apiSuccess({
    settings: {
      name: settings.name,
      address: settings.address,
      phone: settings.phone,
      whatsappPhone: settings.whatsappPhone,
      plusCode: settings.plusCode,
      latitude: settings.latitude.toString(),
      longitude: settings.longitude.toString(),
      currency: settings.currency,
      pickupEnabled: settings.pickupEnabled,
      deliveryEnabled: settings.deliveryEnabled,
      openingHours: settings.openingHours,
    },
    whatsappConfigured: Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
    ),
    zones: zones.map((zone) => ({ ...zone, fee: zone.fee.toString() })),
  });
}

export async function PUT(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);

  let input: z.infer<typeof settingsSchema>;
  try {
    input = settingsSchema.parse(await request.json());
  } catch (error) {
    return apiError(
      error instanceof z.ZodError
        ? error.issues[0]?.message || "Configuration invalide."
        : "Impossible de lire la configuration.",
    );
  }

  const settings = await prisma.$transaction(async (tx) => {
    const data = { ...input, openingHours: input.openingHours ?? Prisma.DbNull };
    const saved = await tx.restaurantSettings.upsert({
      where: { id: "restaurant" },
      update: {
        ...data,
        latitude: input.latitude,
        longitude: input.longitude,
      },
      create: {
        id: "restaurant",
        ...data,
        latitude: input.latitude,
        longitude: input.longitude,
      },
    });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "RESTAURANT_SETTINGS_UPDATED",
        entity: "RestaurantSettings",
        entityId: "restaurant",
      },
    });
    return saved;
  });
  return apiSuccess({
    settings: {
      name: settings.name,
      address: settings.address,
      phone: settings.phone,
      whatsappPhone: settings.whatsappPhone,
      plusCode: settings.plusCode,
      latitude: settings.latitude.toString(),
      longitude: settings.longitude.toString(),
      currency: settings.currency,
      pickupEnabled: settings.pickupEnabled,
      deliveryEnabled: settings.deliveryEnabled,
      openingHours: settings.openingHours,
    },
  });
}
