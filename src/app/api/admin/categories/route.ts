import { z } from "zod";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  active: z.boolean().default(true),
});

export async function GET() {
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);
  return apiSuccess({
    categories: await prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  });
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);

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
  const slug = slugify(input.name);
  if (!slug) return apiError("Le nom de la catégorie est invalide.");

  try {
    const category = await prisma.$transaction(async (tx) => {
      const created = await tx.category.create({ data: { ...input, slug } });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "CATEGORY_CREATED",
          entity: "Category",
          entityId: created.id,
        },
      });
      return created;
    });
    return apiSuccess({ category }, 201);
  } catch (error) {
    if (error instanceof Error && error.message.includes("P2002")) {
      return apiError("Cette catégorie existe déjà.", 409);
    }
    console.error("Échec de création de la catégorie.", error);
    return apiError("La catégorie n'a pas pu être enregistrée.", 500);
  }
}
