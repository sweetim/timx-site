import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import {
  createContributionPreset,
  createDemoMultiYearContributions,
} from "../_lib/demo-contributions"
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

const multiYearDemo = [...createDemoMultiYearContributions(2026)].sort(
  (first, second) => second.year - first.year,
)
const multiYearAvailableYears = multiYearDemo.map((entry) => entry.year)

export const Morning: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    staticTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const GoldenHour: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    staticTimeOfDay: "golden-hour",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const Twilight: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    staticTimeOfDay: "twilight",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const AllYearsArchipelago: Story = {
  args: {
    yearsContributions: multiYearDemo,
    availableYears: multiYearAvailableYears,
    selectedYear: "all",
    combineMode: "archipelago",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectYear: () => undefined,
    onSelectCombineMode: () => undefined,
  },
}

export const AllYearsRings: Story = {
  args: {
    yearsContributions: multiYearDemo,
    availableYears: multiYearAvailableYears,
    selectedYear: "all",
    combineMode: "rings",
    staticTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectYear: () => undefined,
    onSelectCombineMode: () => undefined,
  },
}

export const AllYearsAlmanac: Story = {
  args: {
    yearsContributions: multiYearDemo,
    availableYears: multiYearAvailableYears,
    selectedYear: "all",
    combineMode: "almanac",
    staticTimeOfDay: "golden-hour",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectYear: () => undefined,
    onSelectCombineMode: () => undefined,
  },
}

export const AllYearsMetropolis: Story = {
  args: {
    yearsContributions: multiYearDemo,
    availableYears: multiYearAvailableYears,
    selectedYear: "all",
    combineMode: "metropolis",
    staticTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectYear: () => undefined,
    onSelectCombineMode: () => undefined,
  },
}

export const ActiveYear: Story = {
  args: {
    yearContributions: createContributionPreset("active", 7723, 2026),
    availableYears: [2026, 2025, 2024],
    selectedYear: 2026,
    staticTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const SparseArchipelago: Story = {
  args: {
    yearContributions: createContributionPreset("sparse", 1207, 2026),
    staticTimeOfDay: "golden-hour",
    disableInitialPopIn: true,
    isDemoMode: true,
  },
}

export const SignedInShareable: Story = {
  args: {
    yearsContributions: multiYearDemo,
    availableYears: multiYearAvailableYears,
    selectedYear: "all",
    combineMode: "archipelago",
    buildingStyle: "coastal",
    disableInitialPopIn: true,
    shareUsername: "octocat",
    user: {
      login: "octocat",
      name: "The Octocat",
      avatarUrl: "https://github.com/octocat.png?size=160",
    },
    onSelectYear: () => undefined,
    onSelectCombineMode: () => undefined,
    onSelectBuildingStyle: () => undefined,
    onSwitchToHeatmap: () => undefined,
    onSignOut: () => undefined,
  },
}

export const KyotoMorning: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    buildingStyle: "kyoto",
    staticTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectBuildingStyle: () => undefined,
  },
}

export const KyotoTwilight: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    buildingStyle: "kyoto",
    staticTimeOfDay: "twilight",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectBuildingStyle: () => undefined,
  },
}

export const NeoHarborMorning: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    buildingStyle: "neo-harbor",
    staticTimeOfDay: "morning",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectBuildingStyle: () => undefined,
  },
}

export const NeoHarborTwilight: Story = {
  args: {
    yearContributions: createContributionPreset("balanced", 4099, 2026),
    buildingStyle: "neo-harbor",
    staticTimeOfDay: "twilight",
    disableInitialPopIn: true,
    isDemoMode: true,
    onSelectBuildingStyle: () => undefined,
  },
}

export const PopInReveal: Story = {
  args: {
    yearsContributions: multiYearDemo,
    availableYears: multiYearAvailableYears,
    selectedYear: "all",
    combineMode: "rings",
    staticTimeOfDay: "twilight",
    disableInitialPopIn: false,
    isDemoMode: true,
    onSelectYear: () => undefined,
    onSelectCombineMode: () => undefined,
  },
}
