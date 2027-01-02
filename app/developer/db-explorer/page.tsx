import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import DbExplorer from "./_components/db-explorer"
import { LandingFeatures, LandingHeader } from "./_components/landing-section"

const pagePath = "/developer/db-explorer"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Open and query SQLite (.db, .sqlite, .sqlite3) files directly in your browser using WebAssembly. Browse tables, inspect cells, and run SQL with no upload."

export const metadata: Metadata = buildPageMetadata({
  title: "SQLite Viewer & Online DB Explorer — Query .db",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/db-explorer-og.jpg",
  openGraphImageAlt:
    "SQLite Viewer and Online DB Explorer running client-side with WebAssembly SQL queries",
})

export default function DbExplorerPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "DB Explorer", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="SQLite DB Explorer"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/db-explorer-og.jpg"
        featureList={[
          "Open .db, .sqlite, and .sqlite3 files locally via sql.js WebAssembly",
          "Browse all tables with schema columns and asynchronous row counts",
          "Paginated row inspection with JSON, JSONL, and Markdown cell viewer",
          "Interactive SQL editor with schema-aware table and column autocomplete",
          "Reopen recent local databases quickly via File System Access API",
        ]}
      />
      <DbExplorer
        landingHeader={<LandingHeader />}
        landingFeatures={<LandingFeatures />}
      />
      <ToolGuideSection
        identifier="db-explorer-guide"
        heading="About SQLite Viewer & Online DB Explorer"
        overview="Inspect mobile app databases, local development snapshots, Electron caches, and exported SQLite archives without installing desktop GUI clients or uploading private records. DB Explorer parses your file inside a dedicated Web Worker using sql.js (SQLite compiled to WebAssembly) so the interface stays responsive."
        privacyNote="Runs 100% locally via WebAssembly in a Web Worker — zero database upload"
        highlights={[
          {
            title: "Instant table & schema browsing",
            description:
              "Enumerate every user table from sqlite_master, check row counts asynchronously, and page cleanly through large tables 100 rows at a time.",
          },
          {
            title: "SQL editor with autocomplete",
            description:
              "Write ad-hoc SELECT, JOIN, GROUP BY, or pragma queries in CodeMirror with Ctrl+Space autocomplete for loaded table and column names and Ctrl+Enter execution.",
          },
          {
            title: "Rich cell inspector",
            description:
              "Click any crowded text cell to inspect formatted JSON, JSONL logs, or Markdown content in a dedicated modal viewer.",
          },
        ]}
        steps={[
          "Drag and drop a .db, .sqlite, or .sqlite3 file onto the page or choose one from disk.",
          "Pick a table from the sidebar to browse paginated rows and column structures.",
          "Run custom SQL queries in the query editor (Ctrl+Enter) to filter, aggregate, or join records.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Does SQLite DB Explorer upload my .db or .sqlite file?",
            answer:
              "No. The file is read directly into browser memory and queried locally by SQLite WebAssembly (sql.js) inside a Web Worker. No database contents ever leave your machine.",
          },
          {
            question: "Will running SQL queries modify my original file on disk?",
            answer:
              "No. Queries execute against an in-memory copy of your database, leaving your original SQLite file completely untouched.",
          },
          {
            question: "Which SQLite file extensions are supported?",
            answer:
              "Any valid SQLite 3 database file works, including .db, .sqlite, .sqlite3, and custom extensions exported by iOS, Android, Chrome, or Python apps.",
          },
        ]}
        relatedToolSlugs={["json-viewer", "openapi-viewer", "bitwise-visualizer"]}
      />
    </>
  )
}
