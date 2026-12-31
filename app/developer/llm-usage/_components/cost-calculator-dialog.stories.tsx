import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { CostCalculatorDialog } from "./cost-calculator-dialog"
import type { Model } from "./types"

const sampleModels: Model[] = [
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
    id: "openai/gpt-4.1-mini",
    name: "OpenAI: GPT-4.1 Mini",
    created: 1744588800,
    context_length: 1047576,
    pricing: {
      prompt: "0.0000004",
      completion: "0.0000016",
      input_cache_read: "0.0000001",
    },
    architecture: {
      input_modalities: ["text", "image"],
      output_modalities: ["text"],
    },
    top_provider: {
      max_completion_tokens: 32768,
    },
  },
]

const meta = {
  title: "Developer/LlmUsage/CostCalculatorDialog",
  component: CostCalculatorDialog,
  args: {
    models: sampleModels,
    open: true,
    onClose: () => {},
  },
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof CostCalculatorDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {}
