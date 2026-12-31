import type { MetadataRoute } from "next"
import { tools } from "./developer/_lib/tools"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://timx.co"
  const now = new Date("2026-05-20")

  return [
    { url: base, lastModified: now, changeFrequency: "monthly", priority: 1.0 },
    {
      url: `${base}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/developer`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...tools.map((tool) => ({
      url: `${base}/developer/${tool.slug}`,
      lastModified: now,
      changeFrequency: (tool.slug === "llm-usage" ? "weekly" : "monthly") as
        | "weekly"
        | "monthly",
      priority: 0.7,
    })),
    {
      url: `${base}/gitropolis`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ]
}
