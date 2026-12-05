import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.APP_URL || "http://localhost:3000";
  return ["", "/menu", "/restaurant", "/contact", "/mentions-legales", "/confidentialite"].map(
    (route) => ({
      url: `${baseUrl}${route}`,
      changeFrequency: route ? "monthly" : "weekly",
      priority: route ? 0.7 : 1,
    }),
  );
}
