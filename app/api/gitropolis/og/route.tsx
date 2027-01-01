import { ImageResponse } from "next/og"
import type { NextRequest } from "next/server"
import { match } from "ts-pattern"
import {
  createDemoMultiYearContributions,
  createDemoYearContributions,
} from "@/app/gitropolis/_lib/demo-contributions"
import { fetchPublicGithubContributions } from "@/app/gitropolis/_lib/public-github"
import {
  formatCombineModeLabel,
  formatTimeOfDayLabel,
  isValidGithubUsername,
  parseCombineMode,
  parseShareYearSelection,
  parseTimeOfDayPreset,
} from "@/app/gitropolis/_lib/share"
import { buildTownModelForSelection } from "@/app/gitropolis/_lib/town-grammar"
import { buildTownOpenGraphScene } from "@/app/gitropolis/_lib/town-og-svg"
import type { TimeOfDayPreset } from "@/app/gitropolis/_lib/town-types"

const IMAGE_WIDTH = 1200
const IMAGE_HEIGHT = 630
const TOWN_VIEWPORT_WIDTH = 720
const TOWN_VIEWPORT_HEIGHT = 560

type CardTheme = {
  backgroundGradient: string
  cardBackground: string
  cardBorder: string
  primaryText: string
  secondaryText: string
  accentBackground: string
  accentText: string
  pillBackground: string
  pillBorder: string
  monogramBackground: string
  monogramText: string
}

function getCardTheme(timeOfDay: TimeOfDayPreset): CardTheme {
  return match(timeOfDay)
    .with("morning", () => ({
      backgroundGradient:
        "linear-gradient(180deg, #74b8ea 0%, #b4def7 48%, #5ab8c2 100%)",
      cardBackground: "rgba(255, 250, 242, 0.88)",
      cardBorder: "rgba(18, 32, 51, 0.14)",
      primaryText: "#122033",
      secondaryText: "#3a5470",
      accentBackground: "rgba(217, 75, 43, 0.14)",
      accentText: "#a8351c",
      pillBackground: "rgba(255, 255, 255, 0.72)",
      pillBorder: "rgba(18, 32, 51, 0.12)",
      monogramBackground: "#122033",
      monogramText: "#fffaf2",
    }))
    .with("golden-hour", () => ({
      backgroundGradient:
        "linear-gradient(180deg, #5d7fb8 0%, #dfa795 44%, #f4d3aa 68%, #4d8f9d 100%)",
      cardBackground: "rgba(255, 248, 238, 0.88)",
      cardBorder: "rgba(62, 38, 32, 0.16)",
      primaryText: "#231a24",
      secondaryText: "#5a4649",
      accentBackground: "rgba(204, 88, 42, 0.16)",
      accentText: "#9f3c18",
      pillBackground: "rgba(255, 251, 244, 0.74)",
      pillBorder: "rgba(62, 38, 32, 0.14)",
      monogramBackground: "#9f3c18",
      monogramText: "#fff6ea",
    }))
    .with("twilight", () => ({
      backgroundGradient:
        "linear-gradient(180deg, #162442 0%, #2f4673 48%, #6e5f80 72%, #1d4e66 100%)",
      cardBackground: "rgba(15, 23, 42, 0.8)",
      cardBorder: "rgba(255, 255, 255, 0.16)",
      primaryText: "#f8fafc",
      secondaryText: "#cbd5e1",
      accentBackground: "rgba(252, 211, 77, 0.18)",
      accentText: "#fde68a",
      pillBackground: "rgba(30, 41, 59, 0.76)",
      pillBorder: "rgba(255, 255, 255, 0.14)",
      monogramBackground: "#fde68a",
      monogramText: "#0f172a",
    }))
    .exhaustive()
}

async function fetchAvatarDataUrl(
  avatarUrl: string | null,
): Promise<string | null> {
  if (!avatarUrl) return null
  try {
    const response = await fetch(avatarUrl, {
      signal: AbortSignal.timeout(3000),
      next: { revalidate: 3600 },
    })
    if (!response.ok) return null
    const contentType = response.headers.get("content-type") ?? ""
    if (!contentType.startsWith("image/")) return null
    const arrayBuffer = await response.arrayBuffer()
    const base64Data = Buffer.from(arrayBuffer).toString("base64")
    return `data:${contentType.split(";")[0]};base64,${base64Data}`
  } catch {
    return null
  }
}

function getSearchParameter(
  searchParameters: URLSearchParams,
  name: string,
): string | null {
  return searchParameters.get(name) ?? searchParameters.get(`amp;${name}`)
}

export async function GET(request: NextRequest) {
  const searchParameters = request.nextUrl.searchParams
  const rawUsername =
    getSearchParameter(searchParameters, "username")?.trim() ?? ""
  const currentYear = new Date().getUTCFullYear()
  const requestedSelection = parseShareYearSelection(
    getSearchParameter(searchParameters, "year"),
  )
  const combineMode = parseCombineMode(
    getSearchParameter(searchParameters, "mode"),
    "archipelago",
  )
  const hasExplicitTime = Boolean(getSearchParameter(searchParameters, "time"))
  const timeOfDay = parseTimeOfDayPreset(
    getSearchParameter(searchParameters, "time"),
    "morning",
  )
  const hasValidUsername =
    rawUsername.length > 0 && isValidGithubUsername(rawUsername)

  let displayName = "Demo Island"
  let handleLabel = "Explore your commits in 3D"
  let footerPath = "timx.co/gitropolis"
  let avatarDataUrl: string | null = null
  let resolvedSelection = requestedSelection ?? "all"
  let yearsContributions =
    typeof requestedSelection === "number"
      ? [createDemoYearContributions(requestedSelection)]
      : createDemoMultiYearContributions(currentYear)

  if (hasValidUsername) {
    const result = await fetchPublicGithubContributions(
      rawUsername,
      requestedSelection,
    )
    if (result.status === "ok") {
      yearsContributions = Object.values(result.data.yearsByNumber)
      resolvedSelection = result.data.selectedYearSelection
      displayName = result.data.user.name ?? `@${result.data.user.login}`
      handleLabel = result.data.user.name
        ? `@${result.data.user.login}`
        : "Public GitHub town"
      footerPath = `timx.co/gitropolis/${result.data.user.login}`
      avatarDataUrl = await fetchAvatarDataUrl(result.data.user.avatarUrl)
    } else {
      displayName = `@${rawUsername}`
      handleLabel = "Gitropolis preview"
      footerPath = `timx.co/gitropolis/${rawUsername}`
    }
  }

  const townModel = buildTownModelForSelection(
    yearsContributions,
    resolvedSelection,
    combineMode,
  )
  const isCombinedMultiYear =
    townModel.yearSelection === "all" && townModel.years.length > 1
  const yearRangeLabel =
    townModel.years.length > 1
      ? `${townModel.years[0]}–${townModel.years[townModel.years.length - 1]}`
      : String(townModel.years[0] ?? currentYear)
  const scene = buildTownOpenGraphScene(
    townModel,
    timeOfDay,
    TOWN_VIEWPORT_WIDTH,
    TOWN_VIEWPORT_HEIGHT,
  )
  const theme = getCardTheme(timeOfDay)
  const timeOfDayLabel = formatTimeOfDayLabel(timeOfDay)
  const badgeSegments = [yearRangeLabel]
  if (isCombinedMultiYear) {
    badgeSegments.push(formatCombineModeLabel(combineMode))
  }
  if (hasExplicitTime) {
    badgeSegments.push(timeOfDayLabel)
  }
  const badgeText = badgeSegments.join(" · ")
  const contributionSubtitle = isCombinedMultiYear
    ? `contribution${scene.statistics.totalContributions === 1 ? "" : "s"} across ${townModel.years.length} years`
    : `contribution${scene.statistics.totalContributions === 1 ? "" : "s"} in ${yearRangeLabel}`
  const isArchipelagoStats =
    isCombinedMultiYear && combineMode === "archipelago"
  const primaryStatValue = isArchipelagoStats
    ? scene.statistics.islandCount
    : scene.statistics.activeDays.toLocaleString()
  const primaryStatLabel = isArchipelagoStats ? "Year islands" : "Active days"
  const initialCharacter = (
    hasValidUsername ? rawUsername[0] : "G"
  ).toUpperCase()

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "36px 28px 36px 40px",
        backgroundImage: theme.backgroundGradient,
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          width: "418px",
          height: "558px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "34px",
          borderRadius: "28px",
          backgroundColor: theme.cardBackground,
          border: `2px solid ${theme.cardBorder}`,
          boxShadow: "0 20px 50px rgba(15, 23, 42, 0.16)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                padding: "6px 14px",
                borderRadius: "999px",
                backgroundColor: theme.accentBackground,
                color: theme.accentText,
                fontSize: "15px",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              GITROPOLIS
            </div>
            <div
              style={{
                display: "flex",
                padding: "6px 12px",
                borderRadius: "999px",
                backgroundColor: theme.pillBackground,
                border: `1px solid ${theme.pillBorder}`,
                color: theme.secondaryText,
                fontSize: "15px",
                fontWeight: 600,
              }}
            >
              {badgeText}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: "16px",
              marginTop: "32px",
            }}
          >
            {avatarDataUrl ? (
              <img
                src={avatarDataUrl}
                width={68}
                height={68}
                alt=""
                style={{
                  width: "68px",
                  height: "68px",
                  borderRadius: "999px",
                  border: `2px solid ${theme.cardBorder}`,
                }}
              />
            ) : (
              <div
                style={{
                  width: "68px",
                  height: "68px",
                  borderRadius: "999px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme.monogramBackground,
                  color: theme.monogramText,
                  fontSize: "30px",
                  fontWeight: 800,
                }}
              >
                {initialCharacter}
              </div>
            )}

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                maxWidth: "260px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  color: theme.primaryText,
                  fontSize: displayName.length > 16 ? "28px" : "34px",
                  fontWeight: 800,
                  lineHeight: 1.1,
                }}
              >
                {displayName}
              </div>
              <div
                style={{
                  display: "flex",
                  color: theme.secondaryText,
                  fontSize: "19px",
                  fontWeight: 500,
                  marginTop: "4px",
                }}
              >
                {handleLabel}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: "42px",
            }}
          >
            <div
              style={{
                display: "flex",
                color: theme.primaryText,
                fontSize: "68px",
                fontWeight: 800,
                lineHeight: 1,
              }}
            >
              {scene.statistics.totalContributions.toLocaleString()}
            </div>
            <div
              style={{
                display: "flex",
                color: theme.secondaryText,
                fontSize: "22px",
                fontWeight: 600,
                marginTop: "10px",
              }}
            >
              {contributionSubtitle}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "row",
              gap: "12px",
              marginTop: "28px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "12px 16px",
                borderRadius: "16px",
                backgroundColor: theme.pillBackground,
                border: `1px solid ${theme.pillBorder}`,
                minWidth: "152px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  color: theme.primaryText,
                  fontSize: "24px",
                  fontWeight: 800,
                }}
              >
                {primaryStatValue}
              </div>
              <div
                style={{
                  display: "flex",
                  color: theme.secondaryText,
                  fontSize: "14px",
                  fontWeight: 600,
                  marginTop: "2px",
                }}
              >
                {primaryStatLabel}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "12px 16px",
                borderRadius: "16px",
                backgroundColor: theme.pillBackground,
                border: `1px solid ${theme.pillBorder}`,
                minWidth: "152px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  color: theme.primaryText,
                  fontSize: "24px",
                  fontWeight: 800,
                }}
              >
                {scene.statistics.spireCount > 0
                  ? scene.statistics.spireCount
                  : scene.statistics.buildingCount}
              </div>
              <div
                style={{
                  display: "flex",
                  color: theme.secondaryText,
                  fontSize: "14px",
                  fontWeight: 600,
                  marginTop: "2px",
                }}
              >
                {scene.statistics.spireCount > 0 ? "Bell spires" : "Buildings"}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            color: theme.secondaryText,
            fontSize: "17px",
            fontWeight: 600,
          }}
        >
          {footerPath}
        </div>
      </div>

      <div
        style={{
          width: `${TOWN_VIEWPORT_WIDTH}px`,
          height: `${TOWN_VIEWPORT_HEIGHT}px`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width={TOWN_VIEWPORT_WIDTH}
          height={TOWN_VIEWPORT_HEIGHT}
          viewBox={`0 0 ${TOWN_VIEWPORT_WIDTH} ${TOWN_VIEWPORT_HEIGHT}`}
          role="img"
          aria-label={`Isometric illustration of ${displayName}'s Gitropolis coastal town`}
        >
          {scene.foamPolygons.map((polygon) => (
            <polygon
              key={polygon.key}
              points={polygon.points}
              fill={polygon.fill}
              opacity={polygon.opacity}
            />
          ))}
          {scene.primitives.map((primitive) =>
            match(primitive)
              .with({ kind: "polygon" }, (polygon) => (
                <polygon
                  key={polygon.key}
                  points={polygon.points}
                  fill={polygon.fill}
                  stroke={polygon.stroke}
                  strokeWidth={polygon.strokeWidth}
                  opacity={polygon.opacity}
                />
              ))
              .with({ kind: "line" }, (line) => (
                <line
                  key={line.key}
                  x1={line.startX}
                  y1={line.startY}
                  x2={line.endX}
                  y2={line.endY}
                  stroke={line.stroke}
                  strokeWidth={line.strokeWidth}
                  opacity={line.opacity}
                />
              ))
              .with({ kind: "circle" }, (circle) => (
                <circle
                  key={circle.key}
                  cx={circle.centerX}
                  cy={circle.centerY}
                  r={circle.radius}
                  fill={circle.fill}
                  opacity={circle.opacity}
                />
              ))
              .exhaustive(),
          )}
        </svg>
      </div>
    </div>,
    {
      width: IMAGE_WIDTH,
      height: IMAGE_HEIGHT,
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  )
}
