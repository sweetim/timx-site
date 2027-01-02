import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { BookOpen, Braces, Building2, Database, Images } from "lucide-react"

import CinematicBackdrop from "./CinematicBackdrop"
import Profile from "./Profile"

const meta = {
  title: "Profile/Profile",
  component: Profile,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof Profile>

export default meta
type Story = StoryObj<typeof meta>

const defaultArgs: Story["args"] = {
  title: "Hi, I'm Tim.",
  description:
    "I build practical software for the web, artificial intelligence, robotics, and developer workflows.",
  imageUrl: "/profile-image.webp",
  craftAreas: ["Embedded", "Cloud", "Mobile", "AI", "Robotics", "Blockchain"],
  socialLinks: [
    {
      imageUrl: "https://cdn.simpleicons.org/github/181717",
      linkUrl: "https://github.com",
      label: "GitHub",
    },
    {
      imageUrl: "/linkedin.svg",
      linkUrl: "https://linkedin.com",
      label: "LinkedIn",
    },
    {
      imageUrl: "https://cdn.simpleicons.org/x/181717",
      linkUrl: "https://x.com",
      label: "X",
    },
    {
      imageUrl: "https://cdn.simpleicons.org/gmail/EA4335",
      linkUrl: "mailto:test@example.com",
      label: "Email",
    },
  ],
  spotlightWork: {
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
  },
  featuredApplications: [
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
  ],
  featuredToolLinks: [
    {
      title: "JSON Viewer",
      description: "View, format, and validate JSON data with a tree view.",
      href: "/developer/json-viewer",
      icon: Braces,
      category: "data-and-apis",
    },
    {
      title: "Image Editor",
      description: "Remove backgrounds, crop images, and stitch screenshots.",
      href: "/developer/image-editor",
      icon: Images,
      category: "media-and-web",
    },
    {
      title: "OpenAPI Viewer",
      description: "Browse endpoints, schemas, parameters, and suggestions.",
      href: "/developer/openapi-viewer",
      icon: BookOpen,
      category: "data-and-apis",
    },
    {
      title: "DB Explorer",
      description: "Browse SQLite files and run SQL queries in the browser.",
      href: "/developer/db-explorer",
      icon: Database,
      category: "utilities-and-ai",
    },
  ],
  journeyChapters: [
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
      imageAlt:
        "Miniature embedded circuit board and prototype autonomous shuttle",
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
  ],
  totalToolCount: 10,
}

export const Default: Story = {
  args: defaultArgs,
  render: (args) => (
    <div className="profile-stage relative isolate min-h-screen">
      <CinematicBackdrop position="absolute" />
      <Profile {...args} />
    </div>
  ),
}

export const SingleLink: Story = {
  args: {
    ...defaultArgs,
    socialLinks: [
      {
        imageUrl: "https://cdn.simpleicons.org/github/181717",
        linkUrl: "https://github.com",
        label: "GitHub",
      },
    ],
  },
  render: Default.render,
}

export const WithoutSpotlight: Story = {
  args: {
    ...defaultArgs,
    spotlightWork: undefined,
  },
  render: Default.render,
}
