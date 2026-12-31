import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import ImageScaler from "./"

const meta = {
  title: "Developer/ImageScaler",
  component: ImageScaler,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof ImageScaler>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Panel: Story = {
  args: { variant: "panel" },
}
