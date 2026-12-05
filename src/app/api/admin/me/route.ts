import { apiError, apiSuccess, requireStaff } from "@/lib/api";

export async function GET() {
  const user = await requireStaff();
  if (!user) return apiError("Authentification requise.", 401);
  return apiSuccess({ user });
}
