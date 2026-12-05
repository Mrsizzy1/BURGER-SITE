import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const zoneSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    fee: z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/),
    active: z.boolean().default(true),
  })
  .strict();

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);

  let input: z.infer<typeof zoneSchema>;
  try {
    input = zoneSchema.parse(await request.json());
  } catch (error) {
    return apiError(
      error instanceof z.ZodError
        ? error.issues[0]?.message || "Zone invalide."
        : "Impossible de lire la zone.",
    );
  }

  try {
    const zone = await prisma.$transaction(async (tx) => {
      const created = await tx.deliveryZone.create({ data: input });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "DELIVERY_ZONE_CREATED",
          entity: "DeliveryZone",
          entityId: created.id,
        },
      });
      return created;
    });
    return apiSuccess({ zone: { ...zone, fee: zone.fee.toString() } }, 201);
  } catch (error) {
    if (error instanceof Error && error.message.includes("P2002")) {
      return apiError("Cette zone existe déjà.", 409);
    }
    console.error("Échec de création de la zone de livraison.", error);
    return apiError("La zone n'a pas pu être enregistrée.", 500);
  }
}
