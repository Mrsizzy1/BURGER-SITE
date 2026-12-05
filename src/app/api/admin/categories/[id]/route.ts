import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  sortOrder: z.number().int().min(0).max(1000),
  active: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);
  const { id } = await context.params;

  let input: z.infer<typeof categorySchema>;
  try {
    input = categorySchema.parse(await request.json());
  } catch (error) {
    return apiError(
      error instanceof z.ZodError
        ? error.issues[0]?.message || "Catégorie invalide."
        : "Impossible de lire la catégorie.",
    );
  }

  try {
    const category = await prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({
        where: { id },
        data: { ...input, slug: slugify(input.name) },
      });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "CATEGORY_UPDATED",
          entity: "Category",
          entityId: id,
        },
      });
      return updated;
    });
    return apiSuccess({ category });
  } catch (error) {
    if (error instanceof Error && error.message.includes("P2025")) {
      return apiError("Catégorie introuvable.", 404);
    }
    console.error("Échec de modification de la catégorie.", error);
    return apiError("La catégorie n'a pas pu être modifiée.", 500);
  }
}
