import {
  PERSON_SCHEMA_IDENTIFIER,
  SITE_ORIGIN,
  WEBSITE_SCHEMA_IDENTIFIER,
} from "@/app/_lib/metadata"

export type PostalAddressData = {
  addressLocality: string
  addressCountry: string
}

export type PersonJsonLdProps = {
  name: string
  alternateName?: readonly string[]
  url: string
  jobTitle: string
  description: string
  image?: string
  address?: PostalAddressData
  knowsAbout?: readonly string[]
  sameAs: readonly string[]
}

export type WebSiteJsonLdProps = {
  name: string
  alternateName?: readonly string[]
  url: string
  description: string
}

export type ProfilePageJsonLdProps = {
  name: string
  description: string
  url: string
}

export type WebApplicationJsonLdProps = {
  name: string
  description: string
  url: string
  applicationCategory: string
  featureList?: readonly string[]
  screenshot?: string
}

export type FrequentlyAskedQuestion = {
  question: string
  answer: string
}

export type FrequentlyAskedQuestionsJsonLdProps = {
  items: readonly FrequentlyAskedQuestion[]
}

export type ItemListJsonLdProps = {
  name: string
  description: string
  items: readonly { name: string; url: string; description: string }[]
}

export type BreadcrumbItem = {
  name: string
  url: string
}

export type BreadcrumbListJsonLdProps = {
  items: readonly BreadcrumbItem[]
}

function JsonLdScript({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}

export function WebSiteJsonLd({
  name,
  alternateName,
  url,
  description,
}: WebSiteJsonLdProps) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": WEBSITE_SCHEMA_IDENTIFIER,
        name,
        alternateName,
        url,
        description,
        publisher: {
          "@id": PERSON_SCHEMA_IDENTIFIER,
        },
      }}
    />
  )
}

export function ProfilePageJsonLd({
  name,
  description,
  url,
}: ProfilePageJsonLdProps) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        name,
        description,
        url,
        mainEntity: {
          "@id": PERSON_SCHEMA_IDENTIFIER,
        },
      }}
    />
  )
}

export function PersonJsonLd({
  name,
  alternateName,
  url,
  jobTitle,
  description,
  image,
  address,
  knowsAbout,
  sameAs,
}: PersonJsonLdProps) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "Person",
        "@id": PERSON_SCHEMA_IDENTIFIER,
        name,
        alternateName,
        url,
        jobTitle,
        description,
        image,
        address: address
          ? {
              "@type": "PostalAddress",
              addressLocality: address.addressLocality,
              addressCountry: address.addressCountry,
            }
          : undefined,
        knowsAbout,
        sameAs,
      }}
    />
  )
}

export function ItemListJsonLd({
  name,
  description,
  items,
}: ItemListJsonLdProps) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name,
        description,
        numberOfItems: items.length,
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          url: item.url,
          description: item.description,
        })),
      }}
    />
  )
}

export function BreadcrumbListJsonLd({ items }: BreadcrumbListJsonLdProps) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: item.url,
        })),
      }}
    />
  )
}

export function WebApplicationJsonLd({
  name,
  description,
  url,
  applicationCategory,
  featureList,
  screenshot,
}: WebApplicationJsonLdProps) {
  const resolvedScreenshot =
    screenshot && !screenshot.startsWith("http")
      ? `${SITE_ORIGIN}${screenshot.startsWith("/") ? screenshot : `/${screenshot}`}`
      : screenshot

  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name,
        description,
        url,
        applicationCategory,
        featureList,
        screenshot: resolvedScreenshot,
        isAccessibleForFree: true,
        operatingSystem: "Any",
        browserRequirements:
          "Requires a modern web browser with JavaScript enabled",
        author: {
          "@id": PERSON_SCHEMA_IDENTIFIER,
        },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      }}
    />
  )
}

export function FrequentlyAskedQuestionsJsonLd({
  items,
}: FrequentlyAskedQuestionsJsonLdProps) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: items.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      }}
    />
  )
}
