import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: "https://omega-95-autonomous-foundry.vercel.app/sitemap.xml" };
}
