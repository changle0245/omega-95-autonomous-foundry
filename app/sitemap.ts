import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://omega-95-autonomous-foundry.vercel.app", lastModified: new Date("2026-08-09"), changeFrequency: "weekly", priority: 1 }];
}
