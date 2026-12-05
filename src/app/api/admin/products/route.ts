import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import { productInputSchema } from "@/lib/validation";

export async function GET() {
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ archivedAt: "asc" }, { updatedAt: "desc" }],
      include: {
        category: { select: { id: true, name: true } },
        options: { orderBy: { name: "asc" } },
      },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return apiSuccess({
    products: products.map((product) => ({
      ...product,
      price: product.price?.toString() ?? "",
    })),
    categories,
  });
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);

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

  const slug = slugify(input.name);
  if (!slug) return apiError("Le nom du produit ne permet pas de créer une adresse valide.");

  try {
    const product = await prisma.$transaction(async (tx) => {
      const { options, ...fields } = input;
      const created = await tx.product.create({
        data: {
          ...fields,
          price: fields.price,
          imageUrl: fields.imageUrl || null,
          slug,
          options: {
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
          action: "PRODUCT_CREATED",
          entity: "Product",
          entityId: created.id,
        },
      });
      return created;
    });
    return apiSuccess(
      { product: { ...product, price: product.price?.toString() ?? "" } },
      201,
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("P2002")) {
      return apiError("Un produit portant ce nom existe déjà.", 409);
    }
    console.error("Échec de création du produit.", error);
    return apiError("Le produit n'a pas pu être enregistré.", 500);
  }
}
