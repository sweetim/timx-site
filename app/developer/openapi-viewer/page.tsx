import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import { LandingFeatures, LandingHeader } from "./_components/landing-section"
import OpenApiViewer from "./_components/openapi-viewer"

const pagePath = "/developer/openapi-viewer"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Explore OpenAPI 3.x JSON and YAML specs in your browser. Inspect endpoints, parameters, request/response schemas, security schemes, and lint suggestions."

export const metadata: Metadata = buildPageMetadata({
  title: "OpenAPI & Swagger Viewer Online — JSON/YAML Lint",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/openapi-viewer-og.jpg",
  openGraphImageAlt:
    "OpenAPI and Swagger Viewer Online for exploring JSON and YAML specifications with lint suggestions",
})

export default function OpenApiViewerPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "OpenAPI Viewer", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="OpenAPI Viewer"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/openapi-viewer-og.jpg"
        featureList={[
          "Load OpenAPI 3.x specifications in JSON or YAML via upload, drop, or paste",
          "Browse endpoints grouped by tag with HTTP method badges and auth locks",
          "Inspect path, query, header parameters and color-coded oneOf/anyOf/allOf schemas",
          "Visualize Bearer, API Key, OAuth 2.0, and OpenID Connect security schemes",
          "Built-in spec linter flagging missing summaries, descriptions, operationIds, and error responses",
        ]}
      />
      <OpenApiViewer
        landingHeader={<LandingHeader />}
        landingFeatures={<LandingFeatures />}
      />
      <ToolGuideSection
        identifier="openapi-viewer-guide"
        heading="About OpenAPI 3.x & Swagger Spec Viewer"
        overview="Review internal REST API contracts without spinning up Swagger UI in Docker or uploading confidential specs to hosted documentation platforms. OpenAPI Viewer parses JSON and YAML specifications entirely client-side, resolves component references, displays color-coded schema unions, and audits spec completeness in seconds."
        privacyNote="Runs 100% locally in your browser — no Docker, server, or spec upload required"
        highlights={[
          {
            title: "Tag-grouped endpoint explorer",
            description:
              "Navigate paths by tag with color-coded HTTP methods, parameter tables, inline schema examples, and clear authorization badges.",
          },
          {
            title: "Security & composition clarity",
            description:
              "Inspect Bearer, API Key, OAuth 2.0, and OpenID Connect requirements alongside visually distinguished optional, anyOf, oneOf, and allOf branches.",
          },
          {
            title: "Built-in OpenAPI lint suggestions",
            description:
              "Toggle Suggestions to flag missing summaries, descriptions, operationIds, examples, error responses, server entries, or broken security references.",
          },
        ]}
        steps={[
          "Drop, paste, or select an OpenAPI 3.x JSON or YAML specification file.",
          "Pick an endpoint from the sidebar to review its URL, security scheme, parameters, request body, and response schemas.",
          "Click Suggestions in the top bar to audit completeness warnings and fix spec gaps before shipping.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Does OpenAPI Viewer support both JSON and YAML files?",
            answer:
              "Yes. Upload, drag-and-drop, or paste OpenAPI 3.x documents in either JSON or YAML format and the parser detects and renders them locally.",
          },
          {
            question: "Are my private company API specs sent to a server?",
            answer:
              "No. Spec parsing, $ref resolution, schema rendering, and lint checks execute completely inside your browser.",
          },
          {
            question: "What issues does the built-in OpenAPI linter detect?",
            answer:
              "It checks for missing summaries, missing descriptions, missing operationIds, missing examples, missing error responses, undefined server URLs, undefined security scheme references, and unused security schemes.",
          },
        ]}
        relatedToolSlugs={["json-viewer", "markdown-formatter", "llm-usage"]}
      />
    </>
  )
}
