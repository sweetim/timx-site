import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import ToolDirectory from "./tool-directory"

const meta = {
  title: "Developer/ToolDirectory",
  component: ToolDirectory,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ToolDirectory>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const CategoryFiltered: Story = {
  args: {
    initialCategory: "data-and-apis",
  },
}

export const SearchFiltered: Story = {
  args: {
    initialQuery: "sql",
  },
}

export const EmptyState: Story = {
  args: {
    initialQuery: "nonexistent",
  },
}
