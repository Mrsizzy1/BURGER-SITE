import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { productInputSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);

  const { id } = await context.params;
  let input: z.infer<typeof productInputSchema>;
  try {
    input = productInputSchema.parse(await request.json());
  } catch (error) {
    return apiError(
      error instanceof z.ZodError
        ? error.issues[0]?.message || "Les informations du produit sont invalides."
        : "Impossible de lire les informations du produit.",
    );
  }
  if (input.published && (!input.price || Number(input.price) <= 0)) {
    return apiError("Un produit publié doit avoir un prix supérieur à zéro.");
  }

  try {
    const product = await prisma.$transaction(async (tx) => {
      const { options, ...fields } = input;
      const updated = await tx.product.update({
        where: { id },
        data: {
          ...fields,
          price: fields.price,
          imageUrl: fields.imageUrl || null,
          options: {
            deleteMany: {},
            create: options.map((option) => ({
              name: option.name,
              priceDelta: option.priceDelta,
              active: option.active,
            })),
          },
        },
      });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "PRODUCT_UPDATED",
          entity: "Product",
          entityId: id,
        },
      });
      return updated;
    });
    return apiSuccess({ product: { ...product, price: product.price?.toString() ?? "" } });
  } catch (error) {
    if (error instanceof Error && error.message.includes("P2025")) {
      return apiError("Produit introuvable.", 404);
    }
    console.error("Échec de modification du produit.", error);
    return apiError("Le produit n'a pas pu être modifié.", 500);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);
  const { id } = await context.params;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: { archivedAt: new Date(), available: false, published: false },
      });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "PRODUCT_ARCHIVED",
          entity: "Product",
          entityId: id,
        },
      });
    });
    return apiSuccess({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message.includes("P2025")) {
      return apiError("Produit introuvable.", 404);
    }
    console.error("Échec d'archivage du produit.", error);
    return apiError("Le produit n'a pas pu être archivé.", 500);
  }
}
