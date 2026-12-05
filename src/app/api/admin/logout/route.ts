import { apiError, hasSameOrigin, requireStaff } from "@/lib/api";
import { clearAdminSession } from "@/lib/auth";

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);
  await clearAdminSession();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
