import { prisma } from "@/lib/prisma";

export const defaultRestaurant = {
  name: "The Burger King",
  address: "Avenue des Chutes, Lubumbashi, RDC",
  phone: "+243 855 783 726",
  whatsappPhone: "+243 855 783 726",
  plusCode: "8FRC+XH Lubumbashi",
  latitude: "11.6578520",
  longitude: "27.4717640",
  currency: "USD",
  pickupEnabled: true,
  deliveryEnabled: true,
  openingHours: null,
};

export async function getPublicRestaurant() {
  try {
    const settings = await prisma.restaurantSettings.findUnique({
      where: { id: "restaurant" },
    });
    if (!settings) return { ...defaultRestaurant, configured: false };
    return {
      name: settings.name,
      address: settings.address,
      phone: settings.phone,
      whatsappPhone: settings.whatsappPhone,
      plusCode: settings.plusCode,
      latitude: settings.latitude.toString(),
      longitude: settings.longitude.toString(),
      currency: settings.currency,
      pickupEnabled: settings.pickupEnabled,
      deliveryEnabled: settings.deliveryEnabled,
      openingHours: settings.openingHours,
      configured: true,
    };
  } catch (error) {
    console.error("La configuration du restaurant est momentanément inaccessible.", error);
    return { ...defaultRestaurant, configured: false };
  }
}
