import type { Metadata } from "next"
import Link from "next/link"
import { BreadcrumbListJsonLd } from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"

const pageDescription =
  "Read the timx.co privacy policy covering client-side developer tools, OpenRouter pricing fetches, OG Preview server requests, Gitropolis OAuth, and analytics."

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy — Browser Tools & Gitropolis",
  description: pageDescription,
  path: "/privacy",
  openGraphImageAlt: "Privacy Policy for timx.co",
})

export default function PrivacyPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Privacy Policy", url: `${SITE_ORIGIN}/privacy` },
        ]}
      />
      <main className="flex justify-center items-center min-h-full bg-neutral-200 p-6">
        <div className="max-w-2xl w-full space-y-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold text-slate-900">
              Privacy Policy
            </h1>
            <p className="text-slate-700 leading-relaxed">
              Last updated: January 2027
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Local-first browser tools
            </h2>
            <p className="text-slate-700 leading-relaxed">
              Local developer utilities on timx.co — including JSON Viewer,
              SQLite DB Explorer, Image Editor, OpenAPI Viewer, Markdown
              Formatter, Bitwise Visualizer, QR Stream, and Black Screen —
              process your files and text entirely inside your browser. No
              pasted text, database files, specs, or images are uploaded to any
              timx.co server.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Image Editor AI model
            </h2>
            <p className="text-slate-700 leading-relaxed">
              Image editing runs in your browser. When you use AI background
              removal, the open-source model weights download locally and run
              inside a Web Worker. Your images stay on your device and are never
              sent to an external service.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Network-enabled tools
            </h2>
            <p className="text-slate-700 leading-relaxed">
              Two developer tools perform external network requests by design:
              LLM Pricing fetches public model pricing directly from the
              OpenRouter API in your browser, and OG Preview fetches the public
              HTTPS URL you submit through a server action solely to parse its
              HTML meta tags without storing the result.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Gitropolis &amp; GitHub OAuth
            </h2>
            <p className="text-slate-700 leading-relaxed">
              Entering a public GitHub username on Gitropolis loads publicly
              available contribution data without sign-in. If you choose to sign
              in with GitHub, timx.co requests read-only user access and stores
              your OAuth access token strictly in an httpOnly cookie on your
              browser so client JavaScript cannot read it. Signing out clears
              the cookie immediately.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Analytics &amp; hosting logs
            </h2>
            <p className="text-slate-700 leading-relaxed">
              timx.co uses Google Analytics for aggregate page-view insights and
              is hosted on Vercel behind Cloudflare, which may process standard
              server access logs (such as IP address and browser user agent) for
              security, caching, and delivery.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Changes</h2>
            <p className="text-slate-700 leading-relaxed">
              This policy may be updated from time to time. The &ldquo;last
              updated&rdquo; date at the top reflects the most recent change.
            </p>
          </div>

          <nav
            aria-label="Legal navigation"
            className="flex flex-wrap items-center gap-6 pt-4 text-sm font-medium"
          >
            <Link
              href="/"
              className="text-blue-700 hover:text-blue-900 hover:underline"
            >
              Home
            </Link>
            <Link
              href="/developer"
              className="text-blue-700 hover:text-blue-900 hover:underline"
            >
              Developer Tools
            </Link>
            <Link
              href="/gitropolis"
              className="text-blue-700 hover:text-blue-900 hover:underline"
            >
              Gitropolis
            </Link>
            <Link
              href="/terms"
              className="text-blue-700 hover:text-blue-900 hover:underline"
            >
              Terms of Service
            </Link>
          </nav>
        </div>
      </main>
    </>
  )
}
