import { match } from "ts-pattern"
import type { AllYearsCombineMode, YearSelection } from "../_components/types"
import type { TimeOfDayPreset, TownBuildingStyle } from "./town-types"

export const GITROPOLIS_SITE_ORIGIN = "https://timx.co"
export const MINIMUM_GITHUB_YEAR = 2008
export const VALID_TIME_OF_DAY_PRESETS: readonly TimeOfDayPreset[] = [
  "morning",
  "golden-hour",
  "twilight",
]
export const VALID_COMBINE_MODES: readonly AllYearsCombineMode[] = [
  "archipelago",
  "rings",
  "almanac",
  "metropolis",
]
export const VALID_BUILDING_STYLES: readonly TownBuildingStyle[] = [
  "coastal",
  "kyoto",
  "neo-harbor",
]

export type GitropolisShareParameters = {
  origin: string
  username?: string | null
  year?: YearSelection | null
  combineMode?: AllYearsCombineMode | null
  buildingStyle?: TownBuildingStyle | null
  timeOfDay?: TimeOfDayPreset | null
}

const GITHUB_USERNAME_PATTERN =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

function getFirstValue(
  rawValue: string | string[] | null | undefined,
): string | null {
  if (Array.isArray(rawValue)) return rawValue[0] ?? null
  return rawValue ?? null
}

export function isValidGithubUsername(value: string): boolean {
  return GITHUB_USERNAME_PATTERN.test(value)
}

export function normalizeGithubUsernameInput(rawInput: string): string {
  const trimmedInput = rawInput.trim()
  if (!trimmedInput) return ""

  const withoutLeadingAt = trimmedInput.replace(/^@+/, "")
  if (/^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(withoutLeadingAt)) {
    const candidateUrl = /^https?:\/\//i.test(withoutLeadingAt)
      ? withoutLeadingAt
      : `https://${withoutLeadingAt}`
    try {
      const parsedUrl = new URL(candidateUrl)
      const pathSegments = parsedUrl.pathname.split("/").filter(Boolean)
      if (pathSegments.length === 1) {
        return pathSegments[0]
      }
    } catch {
      return withoutLeadingAt
    }
  }

  return withoutLeadingAt
}

export function parseShareYear(
  rawYear: string | string[] | null | undefined,
  fallbackYear?: number,
): number | null {
  const firstValue = getFirstValue(rawYear)?.trim() ?? null
  const currentYear = new Date().getUTCFullYear()

  if (firstValue && /^\d{4}$/.test(firstValue)) {
    const parsedYear = Number(firstValue)
    if (
      Number.isInteger(parsedYear)
      && parsedYear >= MINIMUM_GITHUB_YEAR
      && parsedYear <= currentYear
    ) {
      return parsedYear
    }
  }

  return fallbackYear ?? null
}

export function parseShareYearSelection(
  rawYear: string | string[] | null | undefined,
): YearSelection | null {
  const firstValue = getFirstValue(rawYear)?.trim().toLowerCase() ?? null
  if (firstValue === "all") {
    return "all"
  }
  return parseShareYear(rawYear)
}

export function parseTimeOfDayPreset(
  rawTime: string | string[] | null | undefined,
  fallback: TimeOfDayPreset = "morning",
): TimeOfDayPreset {
  const normalizedValue = getFirstValue(rawTime)?.trim().toLowerCase() ?? null

  return match(normalizedValue)
    .with("morning", () => "morning" as const)
    .with("golden-hour", () => "golden-hour" as const)
    .with("twilight", () => "twilight" as const)
    .otherwise(() => fallback)
}

export function parseCombineMode(
  rawMode: string | string[] | null | undefined,
  fallback: AllYearsCombineMode = "archipelago",
): AllYearsCombineMode {
  const normalizedValue = getFirstValue(rawMode)?.trim().toLowerCase() ?? null

  return match(normalizedValue)
    .with("archipelago", () => "archipelago" as const)
    .with("rings", () => "rings" as const)
    .with("almanac", () => "almanac" as const)
    .with("metropolis", () => "metropolis" as const)
    .otherwise(() => fallback)
}

export function formatCombineModeLabel(mode: AllYearsCombineMode): string {
  return match(mode)
    .with("archipelago", () => "Archipelago")
    .with("rings", () => "Rings")
    .with("almanac", () => "Almanac")
    .with("metropolis", () => "Metropolis")
    .exhaustive()
}

export function parseBuildingStyle(
  rawStyle: string | string[] | null | undefined,
  fallback: TownBuildingStyle = "coastal",
): TownBuildingStyle {
  const normalizedValue = getFirstValue(rawStyle)?.trim().toLowerCase() ?? null

  return match(normalizedValue)
    .with("coastal", () => "coastal" as const)
    .with("kyoto", () => "kyoto" as const)
    .with("neo-harbor", () => "neo-harbor" as const)
    .otherwise(() => fallback)
}

export function formatBuildingStyleLabel(
  buildingStyle: TownBuildingStyle,
): string {
  return match(buildingStyle)
    .with("coastal", () => "Coastal")
    .with("kyoto", () => "Kyoto")
    .with("neo-harbor", () => "Neo-Harbor")
    .exhaustive()
}

export function buildGitropolisShareUrl(
  parameters: GitropolisShareParameters,
): string {
  const normalizedOrigin = parameters.origin.replace(/\/+$/, "")
  const username = parameters.username?.trim() ?? ""

  if (!username || !isValidGithubUsername(username)) {
    return `${normalizedOrigin}/gitropolis`
  }

  const searchParameters = new URLSearchParams()
  const currentYear = new Date().getUTCFullYear()

  const isNumericYear =
    typeof parameters.year === "number"
    && Number.isInteger(parameters.year)
    && parameters.year >= MINIMUM_GITHUB_YEAR
    && parameters.year <= currentYear

  if (isNumericYear) {
    searchParameters.set("year", String(parameters.year))
  } else if (
    parameters.combineMode
    && parameters.combineMode !== "archipelago"
  ) {
    searchParameters.set("mode", parameters.combineMode)
  }

  if (parameters.buildingStyle && parameters.buildingStyle !== "coastal") {
    searchParameters.set("style", parameters.buildingStyle)
  }

  if (parameters.timeOfDay && parameters.timeOfDay !== "morning") {
    searchParameters.set("time", parameters.timeOfDay)
  }

  const queryString = searchParameters.toString()
  const encodedUsername = encodeURIComponent(username)
  const basePath = `${normalizedOrigin}/gitropolis/${encodedUsername}`
  return queryString ? `${basePath}?${queryString}` : basePath
}
