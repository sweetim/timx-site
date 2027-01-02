import { ArrowUpRight, ShieldCheck } from "lucide-react"
import Link from "next/link"
import {
  type FrequentlyAskedQuestion,
  FrequentlyAskedQuestionsJsonLd,
} from "@/app/_components/json-ld"
import { AUTHOR_NAME, SITE_NAME } from "@/app/_lib/metadata"
import { tools } from "../_lib/tools"

export type ToolGuideHighlight = {
  title: string
  description: string
}

export type ToolGuideSectionProps = {
  identifier: string
  heading: string
  overview: string
  privacyNote?: string
  highlights: readonly ToolGuideHighlight[]
  steps?: readonly string[]
  frequentlyAskedQuestions: readonly FrequentlyAskedQuestion[]
  relatedToolSlugs?: readonly string[]
  includeFooter?: boolean
}

export function ToolGuideSection({
  identifier,
  heading,
  overview,
  privacyNote,
  highlights,
  steps,
  frequentlyAskedQuestions,
  relatedToolSlugs = [],
  includeFooter = true,
}: ToolGuideSectionProps) {
  const toolBySlug = new Map(tools.map((tool) => [tool.slug, tool]))
  const relatedTools = relatedToolSlugs
    .map((slug) => toolBySlug.get(slug))
    .filter((tool): tool is (typeof tools)[number] => tool !== undefined)

  return (
    <>
      {frequentlyAskedQuestions.length > 0 ? (
        <FrequentlyAskedQuestionsJsonLd items={frequentlyAskedQuestions} />
      ) : null}
      <section
        id={identifier}
        aria-labelledby={`${identifier}-heading`}
        className="border-t border-dev-border bg-dev-canvas text-dev-text"
      >
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14 space-y-10">
          <div className="space-y-3">
            {privacyNote ? (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-dev-border bg-dev-surface px-3 py-1 text-xs font-medium text-dev-text-secondary">
                <ShieldCheck
                  className="size-3.5 shrink-0 text-dev-accent-green"
                  aria-hidden="true"
                />
                <span>{privacyNote}</span>
              </p>
            ) : null}
            <h2
              id={`${identifier}-heading`}
              className="text-xl sm:text-2xl font-semibold text-dev-text"
            >
              {heading}
            </h2>
            <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-dev-text-secondary">
              {overview}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((highlight) => (
              <div
                key={highlight.title}
                className="rounded-xl border border-dev-border bg-dev-surface p-4"
              >
                <h3 className="text-sm font-semibold text-dev-text">
                  {highlight.title}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-dev-text-secondary">
                  {highlight.description}
                </p>
              </div>
            ))}
          </div>

          {steps && steps.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-semibold text-dev-text">
                How to use
              </h3>
              <ol className="list-decimal list-inside space-y-2 text-sm leading-relaxed text-dev-text-secondary">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          ) : null}

          {frequentlyAskedQuestions.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg font-semibold text-dev-text">
                Frequently asked questions
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {frequentlyAskedQuestions.map((item) => (
                  <div
                    key={item.question}
                    className="rounded-xl border border-dev-border bg-dev-surface p-4"
                  >
                    <h4 className="text-sm font-semibold text-dev-text">
                      {item.question}
                    </h4>
                    <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-dev-text-secondary">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {relatedTools.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-base sm:text-lg font-semibold text-dev-text">
                  Related developer tools
                </h3>
                <Link
                  href="/developer"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-dev-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link rounded"
                >
                  <span>All {tools.length} tools</span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {relatedTools.map((relatedTool) => {
                  const Icon = relatedTool.icon
                  return (
                    <Link
                      key={relatedTool.slug}
                      href={`/developer/${relatedTool.slug}`}
                      className="group rounded-xl border border-dev-border bg-dev-surface p-4 transition-colors hover:border-dev-link/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-dev-text transition-colors group-hover:text-dev-link">
                          <Icon
                            className="size-4 shrink-0 text-dev-link"
                            aria-hidden="true"
                          />
                          <span>{relatedTool.name}</span>
                        </span>
                        <ArrowUpRight
                          className="size-4 shrink-0 text-dev-text-secondary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-dev-link"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-dev-text-secondary">
                        {relatedTool.description}
                      </p>
                    </Link>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>

        {includeFooter ? (
          <footer className="border-t border-dev-border bg-dev-canvas">
            <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs sm:text-sm text-dev-text-secondary sm:px-6">
              <nav
                aria-label="Developer footer links"
                className="flex flex-wrap items-center gap-x-5 gap-y-2"
              >
                <Link
                  href="/developer"
                  className="rounded hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
                >
                  All Tools
                </Link>
                <Link
                  href="/gitropolis"
                  className="rounded hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
                >
                  Gitropolis
                </Link>
                <Link
                  href="/"
                  className="rounded hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
                >
                  Home
                </Link>
                <Link
                  href="/privacy"
                  className="rounded hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/terms"
                  className="rounded hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
                >
                  Terms of Service
                </Link>
              </nav>
              <span>
                Built by{" "}
                <Link
                  href="/"
                  className="text-dev-text hover:text-dev-link hover:underline"
                >
                  {AUTHOR_NAME}
                </Link>{" "}
                ({SITE_NAME})
              </span>
            </div>
          </footer>
        ) : null}
      </section>
    </>
  )
}
