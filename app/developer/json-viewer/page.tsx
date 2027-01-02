import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import JsonViewer from "./_components/json-viewer"

const pagePath = "/developer/json-viewer"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Format, validate, minify, and explore JSON online with a collapsible tree view, whitespace inspector, and string unescaper. Runs 100% locally in browser."

export const metadata: Metadata = buildPageMetadata({
  title: "JSON Viewer, Formatter & Validator — Tree View",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/json-viewer-og.jpg",
  openGraphImageAlt:
    "JSON Viewer, Formatter and Validator with collapsible tree explorer",
})

export default function JsonViewerPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "JSON Viewer", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="JSON Viewer"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/json-viewer-og.jpg"
        featureList={[
          "Validate JSON syntax with clear error messages",
          "Format (pretty-print) and minify JSON payloads",
          "Explore nested objects and arrays in a collapsible tree view",
          "Reveal hidden spaces and tabs with whitespace inspection",
          "Unescape double-encoded nested JSON strings from logs",
        ]}
      />
      <JsonViewer />
      <ToolGuideSection
        identifier="json-viewer-guide"
        heading="About JSON Viewer, Formatter & Validator"
        overview="Inspect API responses, configuration files, and application logs without pasting sensitive payloads into a remote server. Format or minify raw JSON, catch syntax errors immediately, unwrap escaped JSON strings, and navigate deeply nested structures in a collapsible tree."
        privacyNote="Runs 100% locally in your browser — pasted JSON never leaves your device"
        highlights={[
          {
            title: "Collapsible tree explorer",
            description:
              "Expand and collapse nested objects and arrays with live key counts, item counts, and syntax-colored primitive types.",
          },
          {
            title: "Format, minify & unescape",
            description:
              "Pretty-print minified responses with 2-space indentation, compress payloads for transport, or unwrap escaped JSON strings found inside log fields.",
          },
          {
            title: "Whitespace visibility",
            description:
              "Toggle visible dots and arrows for spaces and tabs to spot trailing whitespace or indentation mismatches in copied payloads.",
          },
        ]}
        steps={[
          "Paste raw, minified, or escaped JSON into the Input panel.",
          "Use Format, Minify, or Unescape from the toolbar to clean or unwrap the data.",
          "Browse the parsed structure in the interactive Tree View panel (or switch tabs on mobile).",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Is it safe to paste sensitive API keys or payloads here?",
            answer:
              "Yes. All JSON parsing, formatting, unescaping, and tree rendering happen client-side in your browser memory with zero network uploads.",
          },
          {
            question: "How does Unescape work for nested JSON strings?",
            answer:
              "When a JSON field or log line contains a stringified JSON document (with escaped quotes like \\\"key\\\"), clicking Unescape parses those nested strings recursively into readable JSON objects.",
          },
          {
            question: "Why is my JSON failing validation?",
            answer:
              "Standard JSON requires double quotes around keys and strings, no trailing commas after the last item, and no JavaScript comments. The error banner highlights the exact parser error.",
          },
        ]}
        relatedToolSlugs={["openapi-viewer", "markdown-formatter", "db-explorer"]}
      />
    </>
  )
}
