import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import DoodleJourney, { type DoodleJourneyChapter } from "./DoodleJourney"

const sampleChapters: DoodleJourneyChapter[] = [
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
