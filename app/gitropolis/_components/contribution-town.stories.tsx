import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { createContributionPreset } from "../_lib/demo-contributions"
import { ContributionTown } from "./contribution-town"

const meta = {
  title: "Developer/Gitropolis/ContributionTown",
  component: ContributionTown,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="h-dvh w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ContributionTown>

export default meta
type Story = StoryObj<typeof meta>

export const Morning: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    initialTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const GoldenHour: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    initialTimeOfDay: "golden-hour",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const Twilight: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    initialTimeOfDay: "twilight",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const ActiveYear: Story = {
  args: {
    yearContributions: createContributionPreset("active", 7723, 2026),
    availableYears: [2026, 2025, 2024],
    selectedYear: 2026,
    initialTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const SparseArchipelago: Story = {
  args: {
    yearContributions: createContributionPreset("sparse", 1207, 2026),
    initialTimeOfDay: "golden-hour",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const SignedInShareable: Story = {
  args: {
    yearContributions: createContributionPreset("active", 7723, 2026),
    availableYears: [2026, 2025, 2024],
    selectedYear: 2026,
    initialTimeOfDay: "morning",
    disableInitialPopIn: true,
    shareUsername: "octocat",
    user: {
      login: "octocat",
      name: "The Octocat",
      avatarUrl: "https://github.com/octocat.png?size=160",
    },
    onSelectYear: () => undefined,
    onSwitchToHeatmap: () => undefined,
    onSignOut: () => undefined,
  },
}
