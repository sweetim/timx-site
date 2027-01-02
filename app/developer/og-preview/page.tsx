import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import { LandingSection } from "./_components/landing-section"
import OgPreview from "./_components/og-preview"

const pagePath = "/developer/og-preview"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Preview how any HTTPS URL renders on Facebook, LinkedIn, Discord, and WhatsApp. Inspect Open Graph and Twitter Card meta tags and spot missing social tags."

export const metadata: Metadata = buildPageMetadata({
  title: "Open Graph & Twitter Card Preview Debugger",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/og-preview-og.jpg",
  openGraphImageAlt:
    "Open Graph and Twitter Card Preview Debugger for Facebook, LinkedIn, Discord, and WhatsApp",
})

export default function OgPreviewPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "OG Preview", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="OG Preview"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/og-preview-og.jpg"
        featureList={[
          "Inspect og:title, og:description, og:image, og:url, and og:site_name tags",
          "Inspect Twitter Card type, title, description, and image metadata",
          "Preview share cards for Facebook, WhatsApp, Discord, and LinkedIn",
          "Audit raw discovered HTML meta tags and relative URL resolution",
        ]}
      />
      <OgPreview landingContent={<LandingSection />} />
      <ToolGuideSection
        identifier="og-preview-guide"
        heading="About Open Graph & Twitter Card Preview"
        overview="Check how links to your blog posts, documentation, or product landing pages appear before sharing them publicly. OG Preview fetches the target HTTPS page server-side, parses meta tags and fallback titles, resolves relative image paths, and renders realistic platform cards alongside the raw metadata table."
        privacyNote="Fetches only the public HTTPS URL you submit — private and internal hosts are blocked"
        highlights={[
          {
            title: "Multi-platform social cards",
            description:
              "Compare card crops, title truncation, and hostname styling across Facebook, LinkedIn, Discord, and WhatsApp in one view.",
          },
          {
            title: "Open Graph & Twitter audit",
            description:
              "Inspect og:image, og:title, og:description, twitter:card, and canonical metadata to catch missing tags or broken relative paths.",
          },
          {
            title: "Raw HTML tag breakdown",
            description:
              "Review every parsed meta value and decoded HTML entity to debug unexpected quotes, ampersands, or fallback descriptions.",
          },
        ]}
        steps={[
          "Enter any public HTTPS URL into the input bar and click Preview.",
          "Inspect the rendered Facebook, WhatsApp, Discord, and LinkedIn share cards.",
          "Scroll to the Raw Tags table to verify exact og:* and twitter:* values.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "What is the recommended og:image size for social cards?",
            answer:
              "Use a 1200×630 pixel image (1.91:1 aspect ratio) in JPEG or PNG format under 300 KB so large summary cards render crisply without awkward cropping on X, LinkedIn, Facebook, and Discord.",
          },
          {
            question: "Why does OG Preview fetch the URL from a server instead of my browser?",
            answer:
              "Browsers block cross-origin HTML reads due to CORS. Fetching public HTTPS pages on the server mirrors how social media crawlers inspect your page metadata.",
          },
          {
            question: "Why did my updated Open Graph image not refresh on social media?",
            answer:
              "Social platforms aggressively cache OG images. Verify the live HTML here first, then version the image filename or re-scrape the link in the platform's debugger.",
          },
        ]}
        relatedToolSlugs={["image-editor", "openapi-viewer", "json-viewer"]}
      />
    </>
  )
}
