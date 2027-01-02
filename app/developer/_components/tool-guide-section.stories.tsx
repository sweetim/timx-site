import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { ToolGuideSection } from "./tool-guide-section"

const meta = {
  title: "Developer/ToolGuideSection",
  component: ToolGuideSection,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof ToolGuideSection>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    identifier: "json-viewer-guide",
    heading: "About JSON Viewer, Formatter & Validator",
    overview:
      "Validate API payloads, format minified JSON responses, unescape nested JSON strings, and explore deeply nested objects in a collapsible tree directly in your browser.",
    privacyNote: "Runs 100% locally in your browser — no data uploaded",
    highlights: [
      {
        title: "Instant syntax validation",
        description:
          "Spot trailing commas, broken quotes, and malformed structures as you paste or edit JSON.",
      },
      {
        title: "Collapsible tree explorer",
        description:
          "Expand or collapse nested objects and arrays with key and item counts at every level.",
      },
      {
        title: "Whitespace & unescape tools",
        description:
          "Reveal hidden spaces and tabs or unwrap double-encoded JSON log strings in one click.",
      },
    ],
    steps: [
      "Paste raw or minified JSON into the editor panel.",
      "Click Format, Minify, or Unescape to transform the payload.",
      "Inspect nested keys and arrays interactively in the tree panel.",
    ],
    frequentlyAskedQuestions: [
      {
        question: "Does this JSON viewer upload my data to a server?",
        answer:
          "No. Parsing, formatting, and tree rendering run strictly in client-side JavaScript inside your browser.",
      },
      {
        question: "Can it unwrap escaped JSON strings from logs?",
        answer:
          "Yes. Use the Unescape action to parse stringified JSON payloads embedded inside log lines or API fields.",
      },
    ],
    relatedToolSlugs: ["openapi-viewer", "markdown-formatter", "db-explorer"],
  },
}
