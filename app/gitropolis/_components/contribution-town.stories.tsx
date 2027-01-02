import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Sparkles } from "lucide-react"
import Link from "next/link"
import { type ReactNode, useState } from "react"
import {
  createContributionPreset,
  createDemoMultiYearContributions,
} from "../_lib/demo-contributions"
import type { TimeOfDayPreset, TownBuildingStyle } from "../_lib/town-types"
import { ContributionTown } from "./contribution-town"
import type { AllYearsCombineMode, YearSelection } from "./types"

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

type InteractiveMobileTownProps = {
  initialBuildingStyle?: TownBuildingStyle
  staticTimeOfDay?: TimeOfDayPreset
  headerRightSlot?: ReactNode
  includeSignOut?: boolean
}

function InteractiveMobileTown({
  initialBuildingStyle = "coastal",
  staticTimeOfDay = "morning",
  headerRightSlot,
  includeSignOut = false,
}: InteractiveMobileTownProps) {
  const [selectedYear, setSelectedYear] = useState<YearSelection>("all")
  const [combineMode, setCombineMode] =
    useState<AllYearsCombineMode>("archipelago")
  const [buildingStyle, setBuildingStyle] =
    useState<TownBuildingStyle>(initialBuildingStyle)

  return (
    <ContributionTown
      yearsContributions={multiYearDemo}
      availableYears={multiYearAvailableYears}
      selectedYear={selectedYear}
      onSelectYear={setSelectedYear}
      combineMode={combineMode}
      onSelectCombineMode={setCombineMode}
      buildingStyle={buildingStyle}
      onSelectBuildingStyle={setBuildingStyle}
      staticTimeOfDay={staticTimeOfDay}
      disableInitialPopIn
      shareUsername="octocat"
      user={{
        login: "octocat",
        name: "The Octocat",
        avatarUrl: "https://github.com/octocat.png?size=160",
      }}
      onSwitchToHeatmap={() => undefined}
      onSignOut={includeSignOut ? () => undefined : undefined}
      headerRightSlot={headerRightSlot}
    />
  )
}

export const MobileSignedIn: Story = {
  render: () => (
    <InteractiveMobileTown
      staticTimeOfDay="morning"
      includeSignOut
    />
  ),
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
}

export const MobileShared: Story = {
  render: () => (
    <InteractiveMobileTown
      staticTimeOfDay="morning"
      headerRightSlot={
        <Link
          href="/gitropolis"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#d94b2b] px-3 text-xs font-semibold text-[#fffaf2] shadow-sm transition-colors hover:bg-[#b83b20] lg:px-4"
        >
          <Sparkles
            className="size-3.5"
            aria-hidden="true"
          />
          Build yours
        </Link>
      }
    />
  ),
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
}

export const MobileTwilight: Story = {
  render: () => (
    <InteractiveMobileTown
      initialBuildingStyle="neo-harbor"
      staticTimeOfDay="twilight"
      includeSignOut
    />
  ),
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
}
