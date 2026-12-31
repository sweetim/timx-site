import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { ProviderSection } from "./provider-section"
import type { ProviderGroup } from "./types"

const sampleGroup: ProviderGroup = {
  provider: "anthropic",
  models: [
    {
      id: "anthropic/claude-sonnet-4",
      name: "Anthropic: Claude Sonnet 4",
      created: 1747958400,
      context_length: 200000,
      pricing: {
        prompt: "0.000003",
        completion: "0.000015",
        input_cache_read: "0.0000003",
      },
      architecture: {
        input_modalities: ["text", "image"],
        output_modalities: ["text"],
      },
      top_provider: {
        max_completion_tokens: 64000,
      },
    },
    {
      id: "anthropic/claude-haiku-3.5",
      name: "Anthropic: Claude 3.5 Haiku",
      created: 1730764800,
      context_length: 200000,
      pricing: {
        prompt: "0.0000008",
        completion: "0.000004",
        input_cache_read: "0.00000008",
      },
      architecture: {
        input_modalities: ["text"],
        output_modalities: ["text"],
      },
      top_provider: {
        max_completion_tokens: 8192,
      },
    },
  ],
}

const meta = {
  title: "Developer/LlmUsage/ProviderSection",
  component: ProviderSection,
  args: {
    group: sampleGroup,
    sortKey: "created",
    sortDirection: "desc",
    onSort: () => {},
    onToggle: () => {},
  },
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ProviderSection>

export default meta
type Story = StoryObj<typeof meta>

export const Collapsed: Story = {
  args: {
    isExpanded: false,
  },
}

export const Expanded: Story = {
  args: {
    isExpanded: true,
  },
}
