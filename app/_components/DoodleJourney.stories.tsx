import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import DoodleJourney, { type DoodleJourneyChapter } from "./DoodleJourney"

const sampleChapters: DoodleJourneyChapter[] = [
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
]

const meta = {
  title: "Profile/DoodleJourney",
  component: DoodleJourney,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof DoodleJourney>

export default meta
type Story = StoryObj<typeof meta>

export const EntryStage: Story = {
  args: {
    chapters: sampleChapters,
    initialProgress: 0,
    disableScrollPinning: true,
  },
}

export const Default: Story = {
  args: {
    chapters: sampleChapters,
    initialActiveChapterIndex: 0,
    disableScrollPinning: true,
  },
}

export const RoboticsChapter: Story = {
  args: {
    chapters: sampleChapters,
    initialActiveChapterIndex: 2,
    disableScrollPinning: true,
  },
}

export const EnterpriseGenAiChapter: Story = {
  args: {
    chapters: sampleChapters,
    initialActiveChapterIndex: 4,
    disableScrollPinning: true,
  },
}

export const MobileViewport: Story = {
  args: {
    chapters: sampleChapters,
    initialActiveChapterIndex: 2,
    disableScrollPinning: true,
  },
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
}

export const FinaleDaylight: Story = {
  args: {
    chapters: sampleChapters,
    initialProgress: 0.98,
    disableScrollPinning: true,
  },
}
