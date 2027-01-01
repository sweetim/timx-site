import { cache } from "react"
import type {
  ContributionDay,
  ContributionWeek,
  GithubUser,
  YearContributions,
} from "../_components/types"
import { isValidGithubUsername, MINIMUM_GITHUB_YEAR } from "./share"

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql"
const FALLBACK_COUNTS_BY_LEVEL = [0, 2, 6, 12, 20] as const

export type PublicGithubProfileData = {
  user: GithubUser
  selectedYear: YearContributions
  availableYears: number[]
  yearsByNumber: Record<number, YearContributions>
}

export type PublicGithubDataResult =
  | { status: "ok"; data: PublicGithubProfileData }
  | { status: "not-found" }
  | { status: "invalid-username" }
  | { status: "error"; message: string }

type RawGraphqlDay = {
  date: string
  contributionCount: number
  weekday: number
  color: string
}

type RawGraphqlCalendar = {
  totalContributions: number
  colors: string[]
  weeks: { contributionDays: RawGraphqlDay[] }[]
}

function buildYearFromGraphql(
  year: number,
  rawCalendar: RawGraphqlCalendar,
): YearContributions {
  const paletteColors = rawCalendar.colors ?? []
  return {
    year,
    totalContributions: rawCalendar.totalContributions,
    weeks: rawCalendar.weeks.map((week) => ({
      contributionDays: week.contributionDays.map((day) => ({
        date: day.date,
        contributionCount: day.contributionCount,
        weekday: day.weekday,
        intensityLevel: Math.max(0, paletteColors.indexOf(day.color)),
      })),
    })),
  }
}

function buildGraphqlYearFields(years: number[]): string {
  return years
    .map(
      (year) =>
        `year_${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") {
          contributionCalendar {
            totalContributions
            colors
            weeks {
              contributionDays {
                date
                contributionCount
                weekday
                color
              }
            }
          }
        }`,
    )
    .join("\n")
}

async function fetchViaGraphql(
  username: string,
  targetYear: number,
  token: string,
): Promise<PublicGithubDataResult | null> {
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "timx-gitropolis/1.0",
  }

  try {
    const profileResponse = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({
        query:
          "query($login: String!) { user(login: $login) { login name avatarUrl createdAt } }",
        variables: { login: username },
      }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12_000),
    })

    if (!profileResponse.ok) {
      return null
    }

    const profilePayload = await profileResponse.json()
    if (profilePayload?.errors?.length && !profilePayload?.data?.user) {
      const errorType = profilePayload.errors[0]?.type
      if (errorType === "NOT_FOUND") {
        return { status: "not-found" }
      }
      return null
    }

    const profile = profilePayload?.data?.user
    if (!profile) {
      return { status: "not-found" }
    }

    const currentYear = new Date().getUTCFullYear()
    const createdYear = new Date(profile.createdAt).getUTCFullYear()
    const startYear = Math.max(MINIMUM_GITHUB_YEAR, createdYear)
    const availableYears: number[] = []
    for (let year = currentYear; year >= startYear; year--) {
      availableYears.push(year)
    }

    const yearsResponse = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: `query($login: String!) { user(login: $login) { ${buildGraphqlYearFields(availableYears)} } }`,
        variables: { login: username },
      }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12_000),
    })

    if (!yearsResponse.ok) {
      return null
    }

    const yearsPayload = await yearsResponse.json()
    const userPayload = yearsPayload?.data?.user
    if (!userPayload) {
      return null
    }

    const yearsByNumber: Record<number, YearContributions> = {}
    for (const year of availableYears) {
      const rawCalendar = userPayload[`year_${year}`]?.contributionCalendar as
        | RawGraphqlCalendar
        | undefined
      if (rawCalendar) {
        yearsByNumber[year] = buildYearFromGraphql(year, rawCalendar)
      }
    }

    const populatedYears = availableYears.filter((year) => yearsByNumber[year])
    if (populatedYears.length === 0) {
      return null
    }

    const resolvedYear = yearsByNumber[targetYear]
      ? targetYear
      : populatedYears[0]
    const selectedYear = yearsByNumber[resolvedYear]

    return {
      status: "ok",
      data: {
        user: {
          login: profile.login,
          name: profile.name ?? null,
          avatarUrl: profile.avatarUrl,
        },
        selectedYear,
        availableYears: populatedYears,
        yearsByNumber,
      },
    }
  } catch {
    return null
  }
}

function parseTooltipCount(rawText: string): number | null {
  const normalizedText = rawText.replace(/<[^>]*>/g, " ").trim()
  if (/^no\s+contributions?\b/i.test(normalizedText)) {
    return 0
  }
  const countMatch = normalizedText.match(/^([\d,]+)\s+contributions?\b/i)
  if (!countMatch) {
    return null
  }
  const parsedCount = Number(countMatch[1].replace(/,/g, ""))
  return Number.isFinite(parsedCount) && parsedCount >= 0 ? parsedCount : null
}

function extractAttribute(
  tagMarkup: string,
  attributeName: string,
): string | null {
  const doubleQuotedMatch = tagMarkup.match(
    new RegExp(`\\b${attributeName}="([^"]*)"`, "i"),
  )
  if (doubleQuotedMatch) return doubleQuotedMatch[1]
  const singleQuotedMatch = tagMarkup.match(
    new RegExp(`\\b${attributeName}='([^']*)'`, "i"),
  )
  return singleQuotedMatch ? singleQuotedMatch[1] : null
}

function groupDaysIntoWeeks(days: ContributionDay[]): ContributionWeek[] {
  const sortedDays = [...days].sort((first, second) =>
    first.date.localeCompare(second.date),
  )
  const weeks: ContributionWeek[] = []
  let currentWeek: ContributionDay[] = []

  for (const day of sortedDays) {
    if (day.weekday === 0 && currentWeek.length > 0) {
      weeks.push({ contributionDays: currentWeek })
      currentWeek = []
    }
    currentWeek.push(day)
  }

  if (currentWeek.length > 0) {
    weeks.push({ contributionDays: currentWeek })
  }

  return weeks
}

function extractAvailableYearsFromMarkup(
  markup: string,
  targetYear: number,
  currentYear: number,
): number[] {
  const yearsSet = new Set<number>()
  const yearLinkPattern = /id="year-link-(\d{4})"/gi
  let matchResult: RegExpExecArray | null
  while ((matchResult = yearLinkPattern.exec(markup)) !== null) {
    const parsedYear = Number(matchResult[1])
    if (parsedYear >= MINIMUM_GITHUB_YEAR && parsedYear <= currentYear) {
      yearsSet.add(parsedYear)
    }
  }

  if (yearsSet.size === 0) {
    const oldestFallbackYear = Math.max(MINIMUM_GITHUB_YEAR, currentYear - 5)
    for (let year = currentYear; year >= oldestFallbackYear; year--) {
      yearsSet.add(year)
    }
  }

  if (targetYear >= MINIMUM_GITHUB_YEAR && targetYear <= currentYear) {
    yearsSet.add(targetYear)
  }

  return Array.from(yearsSet).sort((first, second) => second - first)
}

async function fetchViaPublicContributionsMarkup(
  username: string,
  targetYear: number,
): Promise<PublicGithubDataResult> {
  const encodedUsername = encodeURIComponent(username)
  const contributionsUrl = `https://github.com/users/${encodedUsername}/contributions?from=${targetYear}-01-01&to=${targetYear}-12-31`

  try {
    const response = await fetch(contributionsUrl, {
      headers: {
        "User-Agent": "timx-gitropolis/1.0",
        Accept: "text/html",
      },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12_000),
    })

    if (response.status === 404) {
      return { status: "not-found" }
    }
    if (!response.ok) {
      return {
        status: "error",
        message: `GitHub returned HTTP ${response.status} while loading public contributions.`,
      }
    }

    const markup = await response.text()
    const tooltipCountsByElementIdentifier = new Map<string, number>()
    const tooltipPattern =
      /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi
    let tooltipMatch: RegExpExecArray | null
    while ((tooltipMatch = tooltipPattern.exec(markup)) !== null) {
      const parsedCount = parseTooltipCount(tooltipMatch[2])
      if (parsedCount !== null) {
        tooltipCountsByElementIdentifier.set(tooltipMatch[1], parsedCount)
      }
    }

    const daysByDate = new Map<string, ContributionDay>()
    const tableCellPattern = /<td\b[^>]*>/gi
    let cellMatch: RegExpExecArray | null
    while ((cellMatch = tableCellPattern.exec(markup)) !== null) {
      const cellTag = cellMatch[0]
      const dateValue = extractAttribute(cellTag, "data-date")
      if (!dateValue || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        continue
      }

      const rawLevel = extractAttribute(cellTag, "data-level")
      const parsedLevel = rawLevel !== null ? Number(rawLevel) : 0
      const intensityLevel = Number.isFinite(parsedLevel)
        ? Math.min(4, Math.max(0, Math.round(parsedLevel)))
        : 0

      const elementIdentifier = extractAttribute(cellTag, "id")
      const tooltipCount = elementIdentifier
        ? tooltipCountsByElementIdentifier.get(elementIdentifier)
        : undefined
      const contributionCount =
        tooltipCount !== undefined
          ? tooltipCount
          : FALLBACK_COUNTS_BY_LEVEL[intensityLevel]

      const weekday = new Date(`${dateValue}T00:00:00Z`).getUTCDay()
      daysByDate.set(dateValue, {
        date: dateValue,
        contributionCount,
        weekday,
        intensityLevel,
      })
    }

    const days = Array.from(daysByDate.values())
    if (days.length === 0) {
      return {
        status: "error",
        message: "Could not read public GitHub contributions.",
      }
    }

    const weeks = groupDaysIntoWeeks(days)
    let totalContributions = days.reduce(
      (runningTotal, day) => runningTotal + day.contributionCount,
      0,
    )

    if (totalContributions === 0) {
      const headingMatch = markup.match(
        /<h2\b[^>]*>[\s\S]*?([\d,]+)\s+contributions?/i,
      )
      if (headingMatch) {
        const headingTotal = Number(headingMatch[1].replace(/,/g, ""))
        if (Number.isFinite(headingTotal) && headingTotal > 0) {
          totalContributions = headingTotal
        }
      }
    }

    const currentYear = new Date().getUTCFullYear()
    const availableYears = extractAvailableYearsFromMarkup(
      markup,
      targetYear,
      currentYear,
    )
    const selectedYear: YearContributions = {
      year: targetYear,
      totalContributions,
      weeks,
    }

    return {
      status: "ok",
      data: {
        user: {
          login: username,
          name: null,
          avatarUrl: `https://github.com/${encodedUsername}.png?size=160`,
        },
        selectedYear,
        availableYears,
        yearsByNumber: { [targetYear]: selectedYear },
      },
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to load public GitHub contributions."
    return { status: "error", message }
  }
}

export async function fetchPublicGithubContributions(
  username: string,
  requestedYear?: number | null,
): Promise<PublicGithubDataResult> {
  const trimmedUsername = username.trim()
  if (!isValidGithubUsername(trimmedUsername)) {
    return { status: "invalid-username" }
  }

  const currentYear = new Date().getUTCFullYear()
  const targetYear =
    typeof requestedYear === "number"
    && Number.isInteger(requestedYear)
    && requestedYear >= MINIMUM_GITHUB_YEAR
    && requestedYear <= currentYear
      ? requestedYear
      : currentYear

  const githubToken = process.env.GITHUB_TOKEN
  if (githubToken) {
    const graphqlResult = await fetchViaGraphql(
      trimmedUsername,
      targetYear,
      githubToken,
    )
    if (graphqlResult) {
      return graphqlResult
    }
  }

  return fetchViaPublicContributionsMarkup(trimmedUsername, targetYear)
}

export const getCachedPublicGithubContributions = cache(
  fetchPublicGithubContributions,
)
