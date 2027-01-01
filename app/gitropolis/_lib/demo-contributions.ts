import type {
  ContributionDay,
  ContributionWeek,
  YearContributions,
} from "../_components/types"
import { createSeededRandom } from "./town-grid"

export type DemoContributionPreset = "balanced" | "active" | "sparse"

export function createContributionPreset(
  preset: DemoContributionPreset,
  seed = 2026,
  year = 2026,
): YearContributions {
  const random = createSeededRandom(seed)
  const startDate = new Date(Date.UTC(year, 0, 1))
  const weeks: ContributionWeek[] = []
  let totalContributions = 0

  const density = preset === "active" ? 0.78 : preset === "sparse" ? 0.36 : 0.61
  const spireChance =
    preset === "active" ? 0.11 : preset === "sparse" ? 0.035 : 0.075

  let currentDays: ContributionDay[] = []
  let wavePhase = 0
  let streakEnergy = 0.5

  for (let dayOffset = 0; dayOffset < 365; dayOffset++) {
    const date = new Date(startDate)
    date.setUTCDate(startDate.getUTCDate() + dayOffset)
    const weekday = date.getUTCDay()

    wavePhase += 0.18 + random() * 0.09
    const neighborhoodWave =
      0.5 + 0.5 * Math.sin(wavePhase) * Math.cos(dayOffset * 0.041 + 0.7)
    streakEnergy = streakEnergy * 0.68 + neighborhoodWave * 0.32

    const isActive = random() < density * (0.45 + streakEnergy * 0.95)
    let contributionCount = 0
    let intensityLevel = 0

    if (isActive) {
      const roll = random()
      if (roll > 1 - spireChance) {
        intensityLevel = 4
        contributionCount = 18 + Math.floor(random() * 14)
      } else if (roll > 0.64) {
        intensityLevel = 3
        contributionCount = 9 + Math.floor(random() * 8)
      } else if (roll > 0.32) {
        intensityLevel = 2
        contributionCount = 4 + Math.floor(random() * 5)
      } else {
        intensityLevel = 1
        contributionCount = 1 + Math.floor(random() * 3)
      }
    }

    totalContributions += contributionCount
    currentDays.push({
      date: date.toISOString().slice(0, 10),
      contributionCount,
      weekday,
      intensityLevel,
    })

    if (currentDays.length === 7 || dayOffset === 364) {
      weeks.push({ contributionDays: currentDays })
      currentDays = []
    }
  }

  return {
    year,
    totalContributions,
    weeks,
  }
}

export function createDemoYearContributions(year = 2026): YearContributions {
  return createContributionPreset("balanced", 4099, year)
}

export function createDemoMultiYearContributions(
  endYear = 2026,
): YearContributions[] {
  const presets: { preset: DemoContributionPreset; seed: number }[] = [
    { preset: "sparse", seed: 1207 },
    { preset: "balanced", seed: 2843 },
    { preset: "active", seed: 7723 },
    { preset: "balanced", seed: 4099 },
  ]

  return presets.map((entry, index) => {
    const year = endYear - (presets.length - 1 - index)
    return createContributionPreset(entry.preset, entry.seed, year)
  })
}
