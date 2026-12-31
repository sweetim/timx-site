import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { LandingSection } from "./landing-section"
import OgPreview from "./og-preview"

const meta = {
  title: "Developer/OgPreview",
  component: OgPreview,
  args: {
    landingContent: <LandingSection />,
  },
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof OgPreview>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
