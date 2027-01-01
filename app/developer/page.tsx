import type { Metadata } from "next"
import Link from "next/link"
import { BreadcrumbListJsonLd, ItemListJsonLd } from "@/app/_components/json-ld"
import opengraph from "@/app/opengraph.jpg"
import { ToolSeoContent } from "./_components/seo-content"
import ToolDirectory from "./_components/tool-directory"
import { tools } from "./_lib/tools"

const pageDescription =
  "A collection of free developer tools: bitwise visualizer, JSON viewer, image editor, LLM pricing, OG preview, SQLite DB explorer, black screen, OpenAPI viewer, Markdown formatter, and QR stream."

export const metadata: Metadata = {
  title: "Free Developer Tools",
  description: pageDescription,
  alternates: { canonical: "https://timx.co/developer" },
  openGraph: {
    title: "Free Developer Tools",
    description: pageDescription,
    url: "https://timx.co/developer",
    images: [opengraph.src],
  },
}

export default function DeveloperPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: "https://timx.co" },
          { name: "Developer Tools", url: "https://timx.co/developer" },
        ]}
      />
      <ItemListJsonLd
        name="Free Developer Tools"
        description={pageDescription}
        items={tools.map((tool) => ({
          name: tool.name,
          url: `https://timx.co/developer/${tool.slug}`,
          description: tool.description,
        }))}
      />
      <div className="min-h-full bg-dev-canvas flex flex-col">
        <div className="flex-1 flex items-start sm:items-center">
          <ToolDirectory />
        </div>
        <footer className="border-t border-dev-border bg-dev-canvas">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm text-dev-text-secondary flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-4">
              <Link
                href="/privacy"
                className="inline-flex min-h-10 sm:min-h-0 items-center rounded py-1 hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="inline-flex min-h-10 sm:min-h-0 items-center rounded py-1 hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
              >
                Terms of Service
              </Link>
            </div>
            <span>&copy; {new Date().getFullYear()}</span>
          </div>
        </footer>
      </div>
      <ToolSeoContent
        id="developer-tools-seo"
        heading="Free Developer Tools"
        description="Use timx developer tools for everyday web, API, image, database, markdown, binary, QR transfer, and AI development tasks. Tools are free, open source, and require no sign-up — most run completely locally in your browser, while LLM Pricing and OG Preview fetch live external data."
        features={[
          "Inspect and format JSON, Markdown tables, OpenAPI 3.x specs, and SQLite database files locally.",
          "Edit images, remove backgrounds, crop, scale, stitch screenshots, preview Open Graph tags, and check dead pixels.",
          "Visualize bitwise operations, transfer files via QR code streams, and compare live LLM pricing via OpenRouter.",
        ]}
      />
    </>
  )
}
