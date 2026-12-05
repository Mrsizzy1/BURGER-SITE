import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL doit être définie pour créer le seed.");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const categories = [
  { name: "Burgers", slug: "burgers", sortOrder: 1 },
  { name: "Chawarma", slug: "chawarma", sortOrder: 2 },
  { name: "Sandwichs", slug: "sandwichs", sortOrder: 3 },
  { name: "Frites et accompagnements", slug: "accompagnements", sortOrder: 4 },
  { name: "Boissons", slug: "boissons", sortOrder: 5 },
  { name: "Menus et formules", slug: "menus-formules", sortOrder: 6 },
  { name: "Promotions", slug: "promotions", sortOrder: 7 },
];

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 14) {
    throw new Error(
      "Définissez ADMIN_EMAIL et un ADMIN_PASSWORD d'au moins 14 caractères avant le seed.",
    );
  }

  await prisma.restaurantSettings.upsert({
    where: { id: "restaurant" },
    update: {},
    create: { id: "restaurant" },
  });

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, sortOrder: category.sortOrder, active: true },
      create: category,
    });
  }

  const burgers = await prisma.category.findUniqueOrThrow({
    where: { slug: "burgers" },
  });
  const chawarma = await prisma.category.findUniqueOrThrow({
    where: { slug: "chawarma" },
  });
  const sides = await prisma.category.findUniqueOrThrow({
    where: { slug: "accompagnements" },
  });

  for (const item of [
    { name: "Burger Classic", slug: "burger-classic", categoryId: burgers.id },
    { name: "Chawarma viande", slug: "chawarma-viande", categoryId: chawarma.id },
    { name: "Frites", slug: "frites", categoryId: sides.id },
  ]) {
    await prisma.product.upsert({
      where: { slug: item.slug },
      update: {},
      create: {
        ...item,
        description: "",
        price: null,
        available: false,
        published: false,
      },
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: "ADMIN", lockedUntil: null, failedLoginAttempts: 0 },
    create: { email, name: "Administrateur", passwordHash, role: "ADMIN" },
  });

  console.info(`Compte administrateur initialisé : ${email}`);
}

main()
  .catch((error: unknown) => {
    console.error("Échec du seed Prisma.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
