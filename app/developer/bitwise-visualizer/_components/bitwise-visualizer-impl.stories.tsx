import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import BitwiseVisualizer from "./bitwise-visualizer-impl"

const meta = {
  title: "Developer/BitwiseVisualizer",
  component: BitwiseVisualizer,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof BitwiseVisualizer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const MobileViewport: Story = {
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-[375px] border border-dev-border bg-dev-canvas">
        <Story />
      </div>
    ),
  ],
}
