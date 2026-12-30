import type { MetadataRoute } from "next";
import { ROBOT_LATIH_AI } from "@/lib/robot";
import { SITE_PRATINJAU, SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (SITE_PRATINJAU) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/", other: { "Content-Signal": "search=yes, ai-train=no" } },
      // Robot yang disebut namanya tidak mengikuti aturan "*", jadi seluruh situs ditutup di sini.
      { userAgent: ROBOT_LATIH_AI, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
