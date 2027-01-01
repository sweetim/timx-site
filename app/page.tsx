import {
  SiDiscord,
  SiDiscordHex,
  SiDocker,
  SiDockerHex,
  SiGithub,
  SiGithubHex,
  SiGitlab,
  SiGitlabHex,
  SiStackoverflow,
  SiStackoverflowHex,
} from "@icons-pack/react-simple-icons"
import { Building2 } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import CinematicBackdrop from "@/app/_components/CinematicBackdrop"
import type { DoodleJourneyChapter } from "@/app/_components/DoodleJourney"
import { ItemListJsonLd, PersonJsonLd } from "@/app/_components/json-ld"
import Profile, {
  type ProfileFeaturedLink,
  type ProfileProps,
} from "@/app/_components/Profile"
import { tools } from "@/app/developer/_lib/tools"
import opengraph from "@/app/opengraph.jpg"

const siteUrl = "https://timx.co"
const homepageTitle = "Tim - Software Maker in Tokyo"
const homepageDescription =
  "Tim is a software maker in Tokyo building practical tools and systems for the web, artificial intelligence, robotics, blockchain, and developer workflows."

const featuredToolSlugs = [
  "bitwise-visualizer",
  "image-editor",
  "db-explorer",
  "openapi-viewer",
]

const spotlightWork: ProfileFeaturedLink = {
  title: "Gitropolis",
  description:
    "Turn your GitHub contribution history into an interactive 3D isometric city.",
  href: "/gitropolis",
  icon: Building2,
  category: "project",
  badge: "Interactive 3D",
}

const journeyChapters: DoodleJourneyChapter[] = [
  {
    identifier: "foundations",
    periodLabel: "2008–2012",
    title: "Foundations & Robot Soccer",
    summary:
      "Studying engineering, earning early awards, and building humanoid soccer robots with teammates.",
    highlights: ["Engineering", "Humanoid Robotics", "Awards"],
    imageUrl: "/journey/chapter-foundations.webp",
    imageAlt: "Miniature humanoid soccer robot and university trophy",
    imageFit: "cover",
  },
  {
    identifier: "embedded-mobility",
    periodLabel: "2012–2016",
    title: "Embedded Systems & Early Mobility",
    summary:
      "Building hardware, microcontrollers, and early autonomous shuttles and delivery prototypes.",
    highlights: ["Embedded", "Microcontrollers", "Autonomous Shuttles"],
    imageUrl: "/journey/chapter-embedded.webp",
    imageAlt: "Miniature embedded circuit board and prototype autonomous shuttle",
    imageFit: "cover",
  },
  {
    identifier: "robotics-scale",
    periodLabel: "2017–2025",
    title: "Public-Road Robotics & Team Scale",
    summary:
      "Pioneering public-road delivery robots in Japan, cloud fleet operations, safety certifications, and scaling international engineering teams from zero.",
    highlights: ["Public-Road Robots", "Fleet Operations", "Team Scaling"],
    imageUrl: "/profile-image.webp",
    imageAlt: "Autonomous delivery robots and studio characters",
    imageFit: "contain",
  },
  {
    identifier: "indie-experiments",
    periodLabel: "2024–Present",
    title: "Indie Tools, AI & Experiments",
    summary:
      "Shipping practical browser developer tools alongside AI, mobile, and blockchain experiments.",
    highlights: ["Developer Tools", "AI", "Blockchain"],
    imageUrl: "/image-editor-og.jpg",
    imageAlt: "Browser-based Image Editor developer tool preview",
    imageFit: "cover",
    actionLink: { label: "Explore tools", href: "/developer" },
  },
  {
    identifier: "enterprise-genai",
    periodLabel: "May 2025–Present",
    title: "Enterprise GenAI & Global Scale",
    summary:
      "Architecting enterprise LLM and MCP frameworks across global UNIQLO teams for measurable productivity gains and cost reductions.",
    highlights: ["Enterprise LLM", "MCP", "Global Teams"],
    imageUrl: "/journey/chapter-genai.webp",
    imageAlt: "Minimalist sunlit retail flagship linked to global AI network",
    imageFit: "cover",
  },
]

function getFeaturedToolLinks(): ProfileFeaturedLink[] {
  const toolBySlug = new Map(tools.map((tool) => [tool.slug, tool]))
  const links: ProfileFeaturedLink[] = []
  for (const slug of featuredToolSlugs) {
    const tool = toolBySlug.get(slug)
    if (!tool) continue
    links.push({
      title: tool.name,
      description: tool.description,
      href: `/developer/${tool.slug}`,
      icon: tool.icon,
      category: tool.category,
    })
  }
  return links
}

export const metadata: Metadata = {
  title: homepageTitle,
  description: homepageDescription,
  alternates: { canonical: siteUrl },
  authors: [{ name: "Tim", url: siteUrl }],
  creator: "Tim",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "timx",
    title: homepageTitle,
    description: homepageDescription,
    images: [opengraph.src],
  },
  twitter: {
    card: "summary_large_image",
    title: homepageTitle,
    description: homepageDescription,
    images: [opengraph.src],
  },
}

function getProfile(): ProfileProps {
  return {
    title: "Hi, I'm Tim.",
    description:
      "I build and scale autonomous ecosystems. My expertise spans pioneering a nation’s first public-road delivery robots, scaling international engineering teams from zero, and architecting enterprise GenAI frameworks for massive productivity gains.",
    imageUrl: "/profile-image.webp",
    craftAreas: ["Embedded", "Mobile", "Cloud", "AI", "Robotics", "Blockchain"],
    socialLinks: [
      {
        icon: SiGitlab,
        color: SiGitlabHex,
        linkUrl: "https://gitlab.com/users/hosweetim/projects",
        label: "GitLab",
      },
      {
        icon: SiGithub,
        color: SiGithubHex,
        linkUrl: "https://github.com/sweetim",
        label: "GitHub",
      },
      {
        icon: SiDiscord,
        color: SiDiscordHex,
        linkUrl: "https://discord.gg/6Wzx6rBShQ",
        label: "Discord",
      },
      {
        icon: SiDocker,
        color: SiDockerHex,
        linkUrl: "https://hub.docker.com/r/timx/",
        label: "Docker Hub",
      },
      {
        imageUrl: "/linkedin.svg",
        linkUrl: "https://www.linkedin.com/in/swee-tim-ho-8a378048",
        label: "LinkedIn",
      },
      {
        icon: SiStackoverflow,
        color: SiStackoverflowHex,
        linkUrl: "https://stackoverflow.com/users/2297825/tim",
        label: "Stack Overflow",
      },
    ],
    featuredToolLinks: getFeaturedToolLinks(),
    journeyChapters,
    spotlightWork,
    totalToolCount: tools.length,
  }
}

export default function Home() {
  const profile = getProfile()
  const listedWork = [spotlightWork, ...profile.featuredToolLinks]

  return (
    <>
      <PersonJsonLd
        name="Tim"
        url={siteUrl}
        jobTitle="Software Developer"
        description={homepageDescription}
        image={`${siteUrl}${opengraph.src}`}
        knowsAbout={[
          "Embedded systems",
          "Mobile development",
          "Cloud computing",
          "Robotics",
          "Artificial intelligence",
          "Blockchain",
          "Web development",
        ]}
        sameAs={[
          "https://github.com/sweetim",
          "https://gitlab.com/users/hosweetim/projects",
          "https://hub.docker.com/r/timx/",
          "https://www.linkedin.com/in/swee-tim-ho-8a378048",
          "https://stackoverflow.com/users/2297825/tim",
        ]}
      />
      <ItemListJsonLd
        name="Free developer tools by Tim"
        description="A collection of free browser-based tools for developers."
        items={listedWork.map(({ title, href, description }) => ({
          name: title,
          url: `${siteUrl}${href}`,
          description,
        }))}
      />
      <div className="profile-stage relative isolate flex min-h-full flex-col">
        <CinematicBackdrop />
        <main className="flex-1">
          <Profile {...profile} />
        </main>
        <footer className="border-t border-[#122033]/10 bg-[#fffaf2]/92 px-5 pt-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:px-8">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 text-xs font-medium text-[#4e6580]">
            <nav
              aria-label="Footer links"
              className="flex flex-wrap items-center gap-6"
            >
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
            <span className="tabular-nums">
              &copy; {new Date().getFullYear()} Tim
            </span>
          </div>
        </footer>
      </div>
    </>
  )
}
