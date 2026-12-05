import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const promotionSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().max(1000),
    imageUrl: z.string().trim().max(500).nullable(),
    startsAt: z.string().datetime().nullable(),
    endsAt: z.string().datetime().nullable(),
    active: z.boolean(),
  })
  .strict()
  .refine(
    (value) =>
      !value.startsAt || !value.endsAt || new Date(value.startsAt) < new Date(value.endsAt),
    { message: "La fin de la promotion doit suivre son début." },
  );

export async function GET() {
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);
  return apiSuccess({
    promotions: await prisma.promotion.findMany({ orderBy: { updatedAt: "desc" } }),
  });
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);

  let input: z.infer<typeof promotionSchema>;
  try {
    input = promotionSchema.parse(await request.json());
  } catch (error) {
    return apiError(
      error instanceof z.ZodError
        ? error.issues[0]?.message || "Promotion invalide."
        : "Impossible de lire la promotion.",
    );
  }

  const promotion = await prisma.$transaction(async (tx) => {
    const created = await tx.promotion.create({
      data: {
        ...input,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
      },
    });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "PROMOTION_CREATED",
        entity: "Promotion",
        entityId: created.id,
      },
    });
    return created;
  });
  return apiSuccess({ promotion }, 201);
}
