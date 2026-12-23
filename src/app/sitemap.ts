import type { MetadataRoute } from "next";
import { demos } from "@/data/demos";
import { projects } from "@/data/portfolio";

const BASE_URL = "https://anasarfeen.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE_URL, changeFrequency: "monthly", priority: 1 },
    { url: `${BASE_URL}/work`, changeFrequency: "weekly", priority: 0.8 },
    ...projects.map((p) => ({
      url: `${BASE_URL}/work/${p.id}`,
      changeFrequency: "monthly" as const,
      priority: p.featured ? 0.7 : 0.5,
    })),
    { url: `${BASE_URL}/demos`, changeFrequency: "weekly", priority: 0.8 },
    ...demos.map((d) => ({ url: `${BASE_URL}/demos/${d.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    { url: `${BASE_URL}/changelog`, changeFrequency: "weekly", priority: 0.3 },
  ];
}
