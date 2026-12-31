import type { LucideIcon } from "lucide-react"
import {
  Binary,
  BookOpen,
  Braces,
  Database,
  FileText,
  Globe,
  Images,
  Monitor,
  QrCode,
  Scale,
} from "lucide-react"

export type ToolCategory =
  | "data-and-apis"
  | "media-and-web"
  | "utilities-and-ai"

export type ToolRuntime = "local" | "network"

export type Tool = {
  name: string
  slug: string
  description: string
  icon: LucideIcon
  category: ToolCategory
  runtime: ToolRuntime
}

export const tools: Tool[] = [
  {
    name: "Bitwise Visualizer",
    slug: "bitwise-visualizer",
    description:
      "Run bitwise AND, OR, XOR, NOT, and shifts on an interactive hex, decimal, and binary grid",
    icon: Binary,
    category: "utilities-and-ai",
    runtime: "local",
  },
  {
    name: "JSON Viewer",
    slug: "json-viewer",
    description:
      "View, format, and validate JSON data with a collapsible tree view",
    icon: Braces,
    category: "data-and-apis",
    runtime: "local",
  },
  {
    name: "Image Editor",
    slug: "image-editor",
    description:
      "Remove backgrounds, crop, scale, convert formats, and stitch screenshots locally",
    icon: Images,
    category: "media-and-web",
    runtime: "local",
  },
  {
    name: "LLM Pricing",
    slug: "llm-usage",
    description:
      "Compare model pricing across LLM providers with live OpenRouter data",
    icon: Scale,
    category: "utilities-and-ai",
    runtime: "network",
  },
  {
    name: "OG Preview",
    slug: "og-preview",
    description:
      "Debug Open Graph and Twitter meta tags and preview social cards for any URL",
    icon: Globe,
    category: "media-and-web",
    runtime: "network",
  },
  {
    name: "DB Explorer",
    slug: "db-explorer",
    description:
      "Browse SQLite files, inspect tables, and run SQL queries in your browser",
    icon: Database,
    category: "data-and-apis",
    runtime: "local",
  },
  {
    name: "Black Screen",
    slug: "black-screen",
    description:
      "Fullscreen pure black display for spotting dead pixels and cleaning your monitor",
    icon: Monitor,
    category: "media-and-web",
    runtime: "local",
  },
  {
    name: "OpenAPI Viewer",
    slug: "openapi-viewer",
    description:
      "Explore OpenAPI 3.x specs, endpoints, parameters, schemas, and lint suggestions",
    icon: BookOpen,
    category: "data-and-apis",
    runtime: "local",
  },
  {
    name: "Markdown Formatter",
    slug: "markdown-formatter",
    description:
      "Format Markdown, align GFM tables with padded columns, and preview output",
    icon: FileText,
    category: "data-and-apis",
    runtime: "local",
  },
  {
    name: "QR Stream",
    slug: "qr-stream",
    description:
      "Encode files into playable QR code streams and scan them back via camera or video",
    icon: QrCode,
    category: "utilities-and-ai",
    runtime: "local",
  },
]
