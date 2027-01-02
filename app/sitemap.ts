import type { MetadataRoute } from "next"
import { SITE_ORIGIN } from "./_lib/metadata"
import { tools } from "./developer/_lib/tools"

const LAST_UPDATED_DATE = new Date("2027-01-02")

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_ORIGIN,
      lastModified: LAST_UPDATED_DATE,
      changeFrequency: "monthly",
      priority: 1.0,
    },
    {
      url: `${SITE_ORIGIN}/developer`,
      lastModified: LAST_UPDATED_DATE,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...tools.map((tool) => ({
      url: `${SITE_ORIGIN}/developer/${tool.slug}`,
      lastModified: LAST_UPDATED_DATE,
      changeFrequency: (tool.slug === "llm-usage" ? "weekly" : "monthly") as
        | "weekly"
        | "monthly",
      priority: 0.8,
    })),
    {
      url: `${SITE_ORIGIN}/gitropolis`,
      lastModified: LAST_UPDATED_DATE,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_ORIGIN}/privacy`,
      lastModified: LAST_UPDATED_DATE,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_ORIGIN}/terms`,
      lastModified: LAST_UPDATED_DATE,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ]
}
