import { apiError, apiSuccess } from "@/lib/api";
import { getPublicRestaurant } from "@/lib/public-data";

export async function GET() {
  try {
    const { configured, ...settings } = await getPublicRestaurant();
    return apiSuccess({ settings, configured });
  } catch {
    return apiError("Les informations du restaurant sont indisponibles.", 503);
  }
}
