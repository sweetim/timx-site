import { Building2 } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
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
} from "@/app/_components/brand-icons"
import CinematicBackdrop from "@/app/_components/CinematicBackdrop"
import type { DoodleJourneyChapter } from "@/app/_components/DoodleJourney"
import {
  ItemListJsonLd,
  PersonJsonLd,
  ProfilePageJsonLd,
  WebSiteJsonLd,
} from "@/app/_components/json-ld"
import {
  AUTHOR_NAME,
  buildPageMetadata,
  SITE_NAME,
  SITE_ORIGIN,
} from "@/app/_lib/metadata"
import Profile, {
  type ProfileApplicationLink,
  type ProfileFeaturedLink,
  type ProfileProps,
} from "@/app/_components/Profile"
import { tools } from "@/app/developer/_lib/tools"
import opengraph from "@/app/opengraph.jpg"

const homepageTitle = "Swee Tim Ho (Tim) — Robotics, AI & Dev Tools | timx"
const homepageDescription =
  "Swee Tim Ho (Tim) — Tokyo robotics & AI engineer. Built Japan's first public-road delivery robots, enterprise GenAI platforms, and free browser dev tools."

const featuredToolSlugs = [
  "bitwise-visualizer",
  "image-editor",
  "db-explorer",
  "openapi-viewer",
]

const spotlightWork: ProfileFeaturedLink = {
  title: "Gitropolis",
  description:
    "Turn a year of your GitHub commits into a sunlit 3D coastal town you can orbit, share, and export.",
  href: "/gitropolis",
  icon: Building2,
  category: "project",
  badge: "Interactive 3D",
  imageUrl: "/gitropolis-preview.webp",
  imageAlt:
    "Gitropolis 3D sunlit pastel coastal town built from GitHub contributions",
}

const featuredApplications: ProfileApplicationLink[] = [
  {
    title: "Catania Board Game",
    description:
      "Handcrafted hex-island strategy board game with solo AI, pass-and-play, shared-table QR multiplayer, and 8 scenarios.",
    href: "https://apps.apple.com/app/catania-board-game/id6840013808",
    badge: "iPhone & iPad · Game",
    iconUrl: "/apps/catania-icon.webp",
    iconAlt: "Catania Board Game app icon",
  },
  {
    title: "Vispark - Summarize Video",
    description:
      "AI app that turns long videos into scannable visual infographics, timestamped takeaways, and full transcripts in 8 languages.",
    href: "https://apps.apple.com/app/vispark-summarize-video/id6772711095",
    badge: "iPhone · AI",
    iconUrl: "/apps/vispark-icon.webp",
    iconAlt: "Vispark app icon",
  },
]

const journeyChapters: DoodleJourneyChapter[] = [
  {
    identifier: "foundations",
    periodLabel: "2008–2012",
    title: "Foundations & Robot Soccer",
    summary:
      "Trained in engineering, won university awards, and built humanoid soccer robots alongside teammates.",
    highlights: ["Engineering", "Humanoid Robotics", "Awards"],
    imageUrl: "/journey/chapter-foundations.webp",
    imageAlt: "Miniature humanoid soccer robot and university trophy",
    imageFit: "cover",
  },
  {
    identifier: "embedded-mobility",
    periodLabel: "2012–2016",
    title: "Embedded Systems & Autonomy",
    summary:
      "Designed custom hardware and microcontroller systems for early autonomous shuttles and delivery prototypes.",
    highlights: ["Embedded", "Microcontrollers", "Autonomous Shuttles"],
    imageUrl: "/journey/chapter-embedded.webp",
    imageAlt:
      "Miniature embedded circuit board and prototype autonomous shuttle",
    imageFit: "cover",
  },
  {
    identifier: "robotics-scale",
    periodLabel: "2017–2025",
    title: "Delivery Robots & Scaling Teams",
    summary:
      "Pioneered Japan’s first public-road delivery robots — from safety certification and cloud fleet operations to growing international engineering teams from zero.",
    highlights: ["Delivery Robots", "Fleet Operations", "Team Building"],
    imageUrl: "/profile-image.webp",
    imageAlt: "Autonomous delivery robots and studio characters",
    imageFit: "contain",
  },
  {
    identifier: "indie-experiments",
    periodLabel: "2024–Present",
    title: "Browser Tools & Side Experiments",
    summary:
      "Building free, browser-based developer tools alongside hands-on experiments in AI, mobile, and blockchain.",
    highlights: ["Developer Tools", "AI", "Blockchain"],
    imageUrl: "/image-editor-og.jpg",
    imageAlt: "Browser-based Image Editor developer tool preview",
    imageFit: "cover",
    actionLink: { label: "Explore tools", href: "/developer" },
  },
  {
    identifier: "enterprise-genai",
    periodLabel: "May 2025–Present",
    title: "Enterprise GenAI at Global Scale",
    summary:
      "Architecting LLM and MCP frameworks for UNIQLO teams worldwide, driving real productivity gains and lower operating costs.",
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

export const metadata: Metadata = buildPageMetadata({
  title: homepageTitle,
  absoluteTitle: true,
  description: homepageDescription,
  path: "/",
  openGraphImageAlt:
    "Swee Tim Ho (Tim) — Robotics & AI Engineer and Free Developer Tools on timx",
})

function getProfile(): ProfileProps {
  return {
    title: "Hi, I'm Tim.",
    description:
      "I build autonomous systems and the teams behind them — from Japan’s first public-road delivery robots to enterprise GenAI platforms at global scale. Along the way, I ship free browser tools for developers.",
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
    featuredApplications,
    featuredToolLinks: getFeaturedToolLinks(),
    journeyChapters,
    spotlightWork,
    totalToolCount: tools.length,
  }
}

export default function Home() {
  const profile = getProfile()
  const listedWork = [
    spotlightWork,
    ...featuredApplications,
    ...profile.featuredToolLinks,
  ]

  return (
    <>
      <WebSiteJsonLd
        name={SITE_NAME}
        alternateName={["timx.co", "Tim Developer Tools"]}
        url={SITE_ORIGIN}
        description={homepageDescription}
      />
      <ProfilePageJsonLd
        name={homepageTitle}
        description={homepageDescription}
        url={SITE_ORIGIN}
      />
      <PersonJsonLd
        name={AUTHOR_NAME}
        alternateName={["Tim", "timx", "sweetim"]}
        url={SITE_ORIGIN}
        jobTitle="Robotics & AI Engineer"
        description={homepageDescription}
        image={`${SITE_ORIGIN}${opengraph.src}`}
        address={{
          addressLocality: "Tokyo",
          addressCountry: "JP",
        }}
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
          "https://apps.apple.com/developer/swee-tim-ho/id6772711097",
        ]}
      />
      <ItemListJsonLd
        name="Projects, Apps & Developer Tools by Swee Tim Ho (Tim)"
        description="Interactive projects, iOS apps, and free browser-based developer tools built by Swee Tim Ho (Tim)."
        items={listedWork.map(({ title, href, description }) => ({
          name: title,
          url:
            href.startsWith("https://") || href.startsWith("http://")
              ? href
              : `${SITE_ORIGIN}${href}`,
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
                href="/gitropolis"
                className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
              >
                Gitropolis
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
              &copy; {new Date().getFullYear()} {AUTHOR_NAME} ({SITE_NAME})
            </span>
          </div>
        </footer>
      </div>
    </>
  )
}
