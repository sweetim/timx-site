import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import MarkdownFormatter from "./_components/markdown-formatter"

const pagePath = "/developer/markdown-formatter"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Clean up Markdown and align GitHub Flavored Markdown tables with padded columns, normalized lists, and live preview. Runs locally with zero data uploaded."

export const metadata: Metadata = buildPageMetadata({
  title: "Markdown Formatter & GFM Table Aligner Online",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/markdown-formatter-og.jpg",
  openGraphImageAlt:
    "Markdown Formatter and GitHub Flavored Markdown Table Aligner with live rendered preview",
})

export default function MarkdownFormatterPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "Markdown Formatter", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="Markdown Formatter"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/markdown-formatter-og.jpg"
        featureList={[
          "Align GitHub Flavored Markdown tables with padded columns and alignment markers",
          "Normalize bullet list markers, blank lines, trailing spaces, and heading spacing",
          "Live GitHub Flavored Markdown preview with task lists and code blocks",
          "Copy formatted Markdown, copy rendered HTML, or download as a .md file",
        ]}
      />
      <MarkdownFormatter />
      <ToolGuideSection
        identifier="markdown-formatter-guide"
        heading="About Markdown Formatter & GFM Table Aligner"
        overview="Turn messy README drafts, AI-generated Markdown, and jagged pipe tables into clean, diff-friendly documentation. Paste your Markdown to align GFM columns automatically while honoring left, center, and right alignment syntax, normalize list markers and whitespace, and preview the final rendered document side by side."
        privacyNote="Runs 100% locally in your browser — your documents never leave your device"
        highlights={[
          {
            title: "Padded GFM table alignment",
            description:
              "Auto-sizes every table column cleanly while preserving :--- (left), :---: (center), and ---: (right) Markdown alignment markers.",
          },
          {
            title: "Consistent Markdown style",
            description:
              "Standardizes mixed bullet symbols (*, +, -), collapses excessive blank lines, strips trailing spaces, and keeps heading spacing uniform.",
          },
          {
            title: "Live preview & one-click export",
            description:
              "Switch between Formatted source and rendered Preview, copy either clean Markdown or HTML, or download the result as a .md file.",
          },
        ]}
        steps={[
          "Paste unformatted Markdown into the Input pane (or click Sample to try an example).",
          "Keep Auto-format enabled for instant cleanup or toggle it off to format manually.",
          "Inspect the Formatted Markdown or rendered Preview, then copy Markdown, copy HTML, or download .md.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Does it preserve left, center, and right Markdown table alignment?",
            answer:
              "Yes. The formatter parses :---, :---:, and ---: separator cells and pads each column to match the widest cell while keeping your alignment rules intact.",
          },
          {
            question: "Are GitHub Flavored Markdown features like task lists and strikethrough supported?",
            answer:
              "Yes. Both the formatter and the live preview support GFM tables, strikethrough text, fenced code blocks, blockquotes, and checkbox task lists.",
          },
          {
            question: "Can I copy rendered HTML instead of raw Markdown?",
            answer:
              "Yes. Use the Copy HTML toolbar action to grab the rendered HTML markup for blogs, emails, or rich-text editors.",
          },
        ]}
        relatedToolSlugs={["json-viewer", "openapi-viewer", "llm-usage"]}
      />
    </>
  )
}
