import { ArrowUpRight } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import {
  BreadcrumbListJsonLd,
  type FrequentlyAskedQuestion,
  FrequentlyAskedQuestionsJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import {
  AUTHOR_NAME,
  buildPageMetadata,
  SITE_NAME,
  SITE_ORIGIN,
} from "@/app/_lib/metadata"
import Gitropolis from "./_components/gitropolis"
import { LandingSection } from "./_components/landing-section"

const pageUrl = `${SITE_ORIGIN}/gitropolis`
const pageDescription =
  "Turn any GitHub username's contribution history into an interactive 3D coastal, Kyoto, or Neo-Harbor town you can orbit, share, and export as PNG images."

const gitropolisQuestions: readonly FrequentlyAskedQuestion[] = [
  {
    question: "Do I have to sign in with GitHub to try Gitropolis?",
    answer:
      "No. Enter any public GitHub username or profile URL to build and share a 3D town immediately. Signing in with read-only GitHub OAuth is optional and lets you view your own full contribution history across years.",
  },
  {
    question: "What architectural styles and multi-year layouts are available?",
    answer:
      "Choose between Coastal (pastel harbor), Kyoto (historic timber and tiled canal town), and Neo-Harbor (cyberpunk skyline). Multi-year accounts can switch between Archipelago, Rings, Almanac, and Metropolis layouts or inspect any individual year.",
  },
  {
    question: "How is my GitHub OAuth token handled if I sign in?",
    answer:
      "Your read-only GitHub access token is stored strictly in a server-side httpOnly cookie and is never exposed to client-side JavaScript. You can sign out or revoke the app from GitHub settings at any time.",
  },
  {
    question: "Can I share my 3D GitHub contribution town or export an image?",
    answer:
      "Yes. Every public GitHub user gets a shareable /gitropolis/[username] link that preserves layout and architectural style, plus a one-click PNG snapshot exporter and classic contribution heatmap toggle.",
  },
]

export const metadata: Metadata = buildPageMetadata({
  title: "Gitropolis — 3D GitHub Contribution Graph City",
  description: pageDescription,
  path: "/gitropolis",
  openGraphImagePath: "/gitropolis-og.jpg",
  openGraphImageAlt:
    "Gitropolis — Interactive 3D GitHub Contribution Town in Coastal, Kyoto, and Neo-Harbor styles",
})

function GitropolisGuideSection() {
  return (
    <section
      id="gitropolis-guide"
      aria-labelledby="gitropolis-guide-heading"
      className="border-t border-[#122033]/10 bg-[#f5efe4] text-[#122033]"
    >
      <div className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8 sm:py-16 space-y-12">
        <div className="space-y-3">
          <h2
            id="gitropolis-guide-heading"
            className="font-display text-2xl font-bold tracking-[-0.025em] sm:text-3xl"
          >
            Turn Your GitHub Contribution Graph into a Living 3D Town
          </h2>
          <p className="max-w-3xl text-sm leading-7 text-[#344a63] sm:text-base">
            Gitropolis transforms daily and weekly GitHub commit activity into a
            procedural Townscaper-inspired 3D island built with Three.js and
            custom WebGL2 water shaders. High-commit streaks grow into multi-story
            bell spires, pagodas, or neon towers while lighting cycles smoothly
            through Morning, Golden Hour, Twilight, and Dawn.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#122033]/10 bg-[#fffdf8] p-5">
            <h3 className="font-display text-base font-bold text-[#122033]">
              3 Architectural Worlds
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-[#344a63]">
              Switch live between sunlit Coastal pastel harbors, traditional
              Kyoto canal towns with glowing lanterns, and Neo-Harbor cyberpunk
              skyline towers.
            </p>
          </div>
          <div className="rounded-2xl border border-[#122033]/10 bg-[#fffdf8] p-5">
            <h3 className="font-display text-base font-bold text-[#122033]">
              4 Multi-Year Layouts
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-[#344a63]">
              Explore every year of your coding history as an Archipelago of
              islands, concentric Rings, a folded 365-day Almanac, or one dense
              Metropolis.
            </p>
          </div>
          <div className="rounded-2xl border border-[#122033]/10 bg-[#fffdf8] p-5">
            <h3 className="font-display text-base font-bold text-[#122033]">
              Share Links &amp; PNG Export
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-[#344a63]">
              Inspect individual weeks or days, toggle to a classic GitHub
              heatmap, export high-resolution PNG snapshots, or share your
              interactive town URL.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-display text-xl font-bold text-[#122033]">
            Frequently Asked Questions
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {gitropolisQuestions.map((item) => (
              <div
                key={item.question}
                className="rounded-2xl border border-[#122033]/10 bg-[#fffdf8] p-5"
              >
                <h4 className="font-display text-sm font-bold text-[#122033] sm:text-base">
                  {item.question}
                </h4>
                <p className="mt-1.5 text-sm leading-6 text-[#344a63]">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#122033]/10 bg-[#fffdf8] p-5 sm:p-6">
          <div>
            <h3 className="font-display text-base font-bold text-[#122033]">
              Explore More Free Tools on {SITE_NAME}
            </h3>
            <p className="mt-1 text-sm text-[#344a63]">
              Try 10 local browser utilities including JSON Viewer, SQLite DB
              Explorer, OpenAPI Viewer, Image Editor, and Bitwise Visualizer.
            </p>
          </div>
          <Link
            href="/developer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#122033] px-5 py-2.5 text-sm font-semibold text-[#fffaf2] transition-colors hover:bg-[#d94b2b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
          >
            <span>Browse Developer Tools</span>
            <ArrowUpRight
              className="size-4"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      <footer className="border-t border-[#122033]/10 bg-[#fffaf2]/92 px-5 pt-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-8">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 text-xs font-medium text-[#4e6580]">
          <nav
            aria-label="Gitropolis footer links"
            className="flex flex-wrap items-center gap-6"
          >
            <Link
              href="/"
              className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
            >
              Home
            </Link>
            <Link
              href="/developer"
              className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
            >
              Developer Tools
            </Link>
            <Link
              href="/privacy"
              className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
            >
              Terms
            </Link>
          </nav>
          <span>
            &copy; {new Date().getFullYear()} {AUTHOR_NAME} ({SITE_NAME})
          </span>
        </div>
      </footer>
    </section>
  )
}

export default function GitropolisPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Gitropolis", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="Gitropolis"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/gitropolis-og.jpg"
        featureList={[
          "Procedural 3D GitHub contribution town in Coastal, Kyoto, and Neo-Harbor styles",
          "Multi-year Archipelago, Rings, Almanac, and Metropolis layouts plus single-year views",
          "Automatic Morning, Golden Hour, Twilight, and Dawn lighting cycle with glowing windows",
          "Public username lookup with shareable /gitropolis/[username] URLs and PNG export",
          "Optional read-only GitHub OAuth stored in a server-side httpOnly cookie",
        ]}
      />
      <FrequentlyAskedQuestionsJsonLd items={gitropolisQuestions} />
      <Gitropolis
        landingContent={<LandingSection />}
        belowFoldContent={<GitropolisGuideSection />}
      />
    </>
  )
}
