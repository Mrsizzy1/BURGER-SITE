import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { apiError, hasSameOrigin } from "@/lib/api";
import { createAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);

  let input: z.infer<typeof loginSchema>;
  try {
    input = loginSchema.parse(await request.json());
  } catch {
    return apiError("Adresse e-mail ou mot de passe invalide.", 400);
  }

  const email = input.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
    return apiError("Adresse e-mail ou mot de passe invalide.", 401);
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return apiError("Trop de tentatives. Réessayez dans quelques minutes.", 429);
  }

  const validPassword = await bcrypt.compare(input.password, user.passwordHash);
  if (!validPassword) {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: { increment: 1 } },
      select: { failedLoginAttempts: true },
    });
    if (updated.failedLoginAttempts >= 5) {
      await prisma.user.update({
        where: { id: user.id },
        data: { lockedUntil: new Date(Date.now() + 15 * 60 * 1000) },
      });
    }
    return apiError("Adresse e-mail ou mot de passe invalide.", 401);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });
  await prisma.auditLog.create({
    data: { userId: user.id, action: "ADMIN_LOGIN", entity: "User", entityId: user.id },
  });
  await createAdminSession({ userId: user.id, role: user.role });

  return NextResponse.json(
    { user: { name: user.name, role: user.role } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
