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
      <div className="relative isolate flex min-h-full flex-col">
        <div
          className="maker-profile-background pointer-events-none fixed inset-0 -z-10"
          aria-hidden="true"
        />
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-14">
          <Profile {...profile} />
        </main>
        <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
          <footer className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/75 bg-white/75 px-5 py-3 text-xs font-medium text-slate-600 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-md">
            <nav
              aria-label="Footer links"
              className="flex flex-wrap items-center gap-4"
            >
              <Link
                href="/developer"
                className="rounded transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                Developer Tools
              </Link>
              <Link
                href="/privacy"
                className="rounded transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="rounded transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                Terms
              </Link>
            </nav>
            <span>&copy; {new Date().getFullYear()} Tim</span>
          </footer>
        </div>
      </div>
    </>
  )
}
