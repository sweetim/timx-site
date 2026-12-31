import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import ImageExporter from "./"

const meta = {
  title: "Developer/ImageExporter",
  component: ImageExporter,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof ImageExporter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Panel: Story = {
  args: { variant: "panel" },
}
