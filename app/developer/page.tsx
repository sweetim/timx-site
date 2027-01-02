import type { Metadata } from "next"
import { BreadcrumbListJsonLd, ItemListJsonLd } from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import ToolDirectory from "./_components/tool-directory"
import { ToolGuideSection } from "./_components/tool-guide-section"
import { tools } from "./_lib/tools"

const pageTitle = "Free Online Developer Tools — Browser Utilities"
const pageDescription =
  "Free browser-based developer tools built by Swee Tim Ho: JSON viewer, SQLite explorer, image editor, OpenAPI viewer, bitwise calculator, and more. No signup."

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: "/developer",
  openGraphImageAlt:
    "Free Online Developer Tools — Local Browser Utilities on timx",
})

export default function DeveloperPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
        ]}
      />
      <ItemListJsonLd
        name="Free Online Developer Tools"
        description={pageDescription}
        items={tools.map((tool) => ({
          name: tool.name,
          url: `${SITE_ORIGIN}/developer/${tool.slug}`,
          description: tool.description,
        }))}
      />
      <div className="min-h-full bg-dev-canvas flex flex-col">
        <div className="flex-1 flex items-start sm:items-center">
          <ToolDirectory />
        </div>
        <ToolGuideSection
          identifier="developer-tools-guide"
          heading="Practical Browser-Based Developer Utilities"
          overview="Every tool in the timx developer suite is designed to open fast, work without accounts or paywalls, and handle day-to-day debugging tasks directly in your browser. Local tools process JSON, SQLite databases, OpenAPI specs, Markdown tables, bitwise values, QR streams, and images client-side on your machine."
          privacyNote="Free, open source, and no account required"
          highlights={[
            {
              title: "Data & API inspection",
              description:
                "Validate and explore JSON trees, query SQLite files via WebAssembly, lint OpenAPI 3.x specs, and align GitHub Flavored Markdown tables.",
            },
            {
              title: "Media & web workflows",
              description:
                "Remove image backgrounds locally in Web Workers, crop, resize, convert to ICO/WebP, preview Open Graph social cards, and test displays with Black Screen.",
            },
            {
              title: "Low-level & AI utilities",
              description:
                "Debug 8 to 64-bit hex and binary operations in Bitwise Visualizer, move files offline via QR Stream, and compare live LLM API costs from OpenRouter.",
            },
          ]}
          frequentlyAskedQuestions={[
            {
              question: "Do these developer tools upload my files or code?",
              answer:
                "No for local tools. JSON Viewer, SQLite DB Explorer, Image Editor, OpenAPI Viewer, Markdown Formatter, Bitwise Visualizer, QR Stream, and Black Screen run locally in your browser. Only LLM Pricing (OpenRouter API) and OG Preview (URL metadata fetch) make network requests, marked with a Network badge.",
            },
            {
              question: "Are the timx developer tools free for commercial work?",
              answer:
                "Yes. Every utility is free for personal and commercial projects with no usage limits, watermarks, or sign-up walls, and the source code is public on GitHub.",
            },
            {
              question: "Who builds and maintains timx.co?",
              answer:
                "The site and developer tools are built and maintained by Swee Tim Ho (Tim), a robotics and AI engineer based in Tokyo.",
            },
          ]}
        />
      </div>
    </>
  )
}
