import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import BlackScreenButton from "./black-screen-button"

const meta = {
  title: "Developer/BlackScreenButton",
  component: BlackScreenButton,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof BlackScreenButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
