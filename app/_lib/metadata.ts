import type { Metadata } from "next"
import opengraph from "@/app/opengraph.jpg"

export const SITE_ORIGIN = "https://timx.co"
export const SITE_NAME = "timx"
export const AUTHOR_NAME = "Swee Tim Ho"
export const PERSON_SCHEMA_IDENTIFIER = `${SITE_ORIGIN}/#person`
export const WEBSITE_SCHEMA_IDENTIFIER = `${SITE_ORIGIN}/#website`

export type PageMetadataOptions = {
  title: string
  absoluteTitle?: boolean
  description: string
  path: string
  openGraphImagePath?: string
  openGraphImageAlt?: string
  openGraphImageWidth?: number
  openGraphImageHeight?: number
  robots?: Metadata["robots"]
}

export function buildCanonicalUrl(path: string): string {
  if (path === "/" || path === "") {
    return SITE_ORIGIN
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return `${SITE_ORIGIN}${normalizedPath}`
}

export function buildPageMetadata({
  title,
  absoluteTitle = false,
  description,
  path,
  openGraphImagePath,
  openGraphImageAlt,
  openGraphImageWidth = 1200,
  openGraphImageHeight = 630,
  robots,
}: PageMetadataOptions): Metadata {
  const canonicalUrl = buildCanonicalUrl(path)
  const socialTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`
  const resolvedImageUrl = openGraphImagePath ?? opengraph.src
  const resolvedImageWidth = openGraphImagePath
    ? openGraphImageWidth
    : opengraph.width
  const resolvedImageHeight = openGraphImagePath
    ? openGraphImageHeight
    : opengraph.height
  const resolvedImageAlt = openGraphImageAlt ?? socialTitle

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: canonicalUrl },
    authors: [{ name: AUTHOR_NAME, url: SITE_ORIGIN }],
    creator: AUTHOR_NAME,
    robots,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: canonicalUrl,
      title: socialTitle,
      description,
      images: [
        {
          url: resolvedImageUrl,
          width: resolvedImageWidth,
          height: resolvedImageHeight,
          alt: resolvedImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [resolvedImageUrl],
    },
  }
}
