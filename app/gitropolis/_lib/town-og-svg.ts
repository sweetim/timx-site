import { match } from "ts-pattern"
import { DECK_TOP_Y, STORY_HEIGHT } from "./town-grammar"
import type {
  Point2D,
  TimeOfDayPreset,
  TownCell,
  TownModel,
} from "./town-types"

export type OpenGraphPolygonPrimitive = {
  key: string
  points: string
  fill: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
}

export type OpenGraphCirclePrimitive = {
  key: string
  centerX: number
  centerY: number
  radius: number
  fill: string
  opacity?: number
}

export type OpenGraphLinePrimitive = {
  key: string
  startX: number
  startY: number
  endX: number
  endY: number
  stroke: string
  strokeWidth: number
  opacity?: number
}

export type OpenGraphPrimitive =
  | ({ kind: "polygon" } & OpenGraphPolygonPrimitive)
  | ({ kind: "circle" } & OpenGraphCirclePrimitive)
  | ({ kind: "line" } & OpenGraphLinePrimitive)

export type TownOpenGraphStatistics = {
  totalContributions: number
  activeDays: number
  islandCount: number
  buildingCount: number
  spireCount: number
}

export type TownOpenGraphScene = {
  foamPolygons: OpenGraphPolygonPrimitive[]
  primitives: OpenGraphPrimitive[]
  statistics: TownOpenGraphStatistics
}

type ProjectedPoint = {
  horizontal: number
  vertical: number
  depth: number
}

type RgbColor = {
  red: number
  green: number
  blue: number
}

type ThemePalette = {
  foamOuter: string
  foamInner: string
  seawallSunlit: string
  seawallShaded: string
  seawallBase: string
  courtyardDeck: string
  bridgeDeck: string
  bridgeSide: string
  treeShadow: string
  treeCanopyDark: string
  treeCanopyLight: string
  fountainRim: string
  fountainWater: string
  fountainSparkle: string
  copperRoof: string
  spireFinial: string
  wallShadeTint: RgbColor
  wallShadeMix: number
  windowDark: string
  windowWarm: string
  sunDirectionX: number
  sunDirectionZ: number
  strokeColor: string
}

const SQRT_HALF = Math.SQRT1_2

const THEME_BY_TIME_OF_DAY: Record<TimeOfDayPreset, ThemePalette> = {
  morning: {
    foamOuter: "#dcf4f7",
    foamInner: "#f5fcfd",
    seawallSunlit: "#d7d0c3",
    seawallShaded: "#b8b1a3",
    seawallBase: "#829898",
    courtyardDeck: "#e6dccb",
    bridgeDeck: "#dfd5c5",
    bridgeSide: "#b5aca0",
    treeShadow: "#9ea392",
    treeCanopyDark: "#5f9369",
    treeCanopyLight: "#82b87e",
    fountainRim: "#ded6c7",
    fountainWater: "#58b8c0",
    fountainSparkle: "#e7fbff",
    copperRoof: "#5b9e8d",
    spireFinial: "#ecc064",
    wallShadeTint: { red: 168, green: 192, blue: 222 },
    wallShadeMix: 0.04,
    windowDark: "#385069",
    windowWarm: "#f8f0dc",
    sunDirectionX: 0.62,
    sunDirectionZ: 0.34,
    strokeColor: "rgba(18, 32, 51, 0.16)",
  },
  "golden-hour": {
    foamOuter: "#ffe8cc",
    foamInner: "#fff4e6",
    seawallSunlit: "#d8c3ad",
    seawallShaded: "#a79284",
    seawallBase: "#7a7d84",
    courtyardDeck: "#e4ceb4",
    bridgeDeck: "#dec6ac",
    bridgeSide: "#a58f80",
    treeShadow: "#8d7c6d",
    treeCanopyDark: "#5c7d52",
    treeCanopyLight: "#8ca460",
    fountainRim: "#dcc7b0",
    fountainWater: "#589aa3",
    fountainSparkle: "#fff0d6",
    copperRoof: "#5a8f83",
    spireFinial: "#ffcf6e",
    wallShadeTint: { red: 255, green: 176, blue: 112 },
    wallShadeMix: 0.16,
    windowDark: "#3c3b52",
    windowWarm: "#ffd782",
    sunDirectionX: -0.78,
    sunDirectionZ: 0.44,
    strokeColor: "rgba(38, 24, 28, 0.18)",
  },
  twilight: {
    foamOuter: "#5c8ba4",
    foamInner: "#99bfd2",
    seawallSunlit: "#707d94",
    seawallShaded: "#4c5a72",
    seawallBase: "#32495e",
    courtyardDeck: "#6c758c",
    bridgeDeck: "#677087",
    bridgeSide: "#49546b",
    treeShadow: "#354156",
    treeCanopyDark: "#2d5150",
    treeCanopyLight: "#436d64",
    fountainRim: "#6c778f",
    fountainWater: "#36748a",
    fountainSparkle: "#b8deed",
    copperRoof: "#3d6e6d",
    spireFinial: "#ffd47a",
    wallShadeTint: { red: 56, green: 76, blue: 122 },
    wallShadeMix: 0.36,
    windowDark: "#24304a",
    windowWarm: "#ffcf70",
    sunDirectionX: -0.68,
    sunDirectionZ: -0.52,
    strokeColor: "rgba(12, 18, 34, 0.28)",
  },
}

function parseHexColor(hexColor: string): RgbColor {
  const cleanedHex = hexColor.replace("#", "")
  const numericValue = Number.parseInt(cleanedHex, 16)
  return {
    red: (numericValue >> 16) & 255,
    green: (numericValue >> 8) & 255,
    blue: numericValue & 255,
  }
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)))
}

function formatHexColor(color: RgbColor): string {
  const red = clampByte(color.red).toString(16).padStart(2, "0")
  const green = clampByte(color.green).toString(16).padStart(2, "0")
  const blue = clampByte(color.blue).toString(16).padStart(2, "0")
  return `#${red}${green}${blue}`
}

function mixColors(
  first: RgbColor,
  second: RgbColor,
  amount: number,
): RgbColor {
  return {
    red: first.red + (second.red - first.red) * amount,
    green: first.green + (second.green - first.green) * amount,
    blue: first.blue + (second.blue - first.blue) * amount,
  }
}

function shadeHexColor(
  hexColor: string,
  brightnessFactor: number,
  tintColor: RgbColor,
  tintAmount: number,
): string {
  const tintedColor = mixColors(parseHexColor(hexColor), tintColor, tintAmount)
  return formatHexColor({
    red: tintedColor.red * brightnessFactor,
    green: tintedColor.green * brightnessFactor,
    blue: tintedColor.blue * brightnessFactor,
  })
}

function roundCoordinate(value: number): number {
  return Math.round(value * 10) / 10
}

function formatPolygonPoints(points: { x: number; y: number }[]): string {
  return points
    .map((point) => `${roundCoordinate(point.x)},${roundCoordinate(point.y)}`)
    .join(" ")
}

function projectWorldPoint(
  worldX: number,
  elevation: number,
  worldZ: number,
  islandCenter: Point2D,
): ProjectedPoint {
  const deltaX = worldX - islandCenter.x
  const deltaZ = worldZ - islandCenter.z
  const horizontal = (deltaX - deltaZ) * SQRT_HALF
  const depth = (deltaX + deltaZ) * SQRT_HALF
  const vertical = depth * 0.48 - elevation * 0.92
  return { horizontal, vertical, depth }
}

function computeRoofPeakElevation(cell: TownCell): number {
  const wallTopY = DECK_TOP_Y + cell.storyCount * STORY_HEIGHT
  return match(cell.roofStyle)
    .with("spire", () => wallTopY + 1.92)
    .with("dome", () => wallTopY + 1.05)
    .with("gable", () => wallTopY + 0.68)
    .with("hip", () => wallTopY + 0.62)
    .with("terrace", () => wallTopY + 0.14)
    .exhaustive()
}

function interpolatePoint(
  start: Point2D,
  end: Point2D,
  fraction: number,
): Point2D {
  return {
    x: start.x + (end.x - start.x) * fraction,
    z: start.z + (end.z - start.z) * fraction,
  }
}

export function buildTownOpenGraphScene(
  townModel: TownModel,
  timeOfDay: TimeOfDayPreset,
  viewportWidth: number,
  viewportHeight: number,
): TownOpenGraphScene {
  const theme = THEME_BY_TIME_OF_DAY[timeOfDay]
  const solidCells = townModel.cells.filter((cell) => cell.kind !== "water")

  let activeDays = 0
  let buildingCount = 0
  let spireCount = 0

  for (const cell of solidCells) {
    if (cell.period) {
      activeDays += match(cell.period)
        .with({ granularity: "day" }, (period) =>
          period.contributionCount > 0 ? 1 : 0,
        )
        .with({ granularity: "week" }, (period) => period.activeDayCount)
        .with({ granularity: "calendar-day" }, (period) =>
          period.contributionCount > 0 ? 1 : 0,
        )
        .exhaustive()
    }
    if (cell.kind === "building") {
      buildingCount += 1
      if (cell.roofStyle === "spire") {
        spireCount += 1
      }
    }
  }

  const isLargeScene = solidCells.length > 1000
  const polygonStroke = isLargeScene ? undefined : theme.strokeColor
  const islandCount = townModel.islands.length

  if (solidCells.length === 0) {
    return {
      foamPolygons: [],
      primitives: [],
      statistics: {
        totalContributions: townModel.totalContributions,
        activeDays,
        islandCount,
        buildingCount,
        spireCount,
      },
    }
  }

  let minimumHorizontal = Number.POSITIVE_INFINITY
  let maximumHorizontal = Number.NEGATIVE_INFINITY
  let minimumVertical = Number.POSITIVE_INFINITY
  let maximumVertical = Number.NEGATIVE_INFINITY

  for (const cell of solidCells) {
    const peakElevation =
      cell.kind === "building" ? computeRoofPeakElevation(cell) : DECK_TOP_Y
    for (const corner of cell.quad.corners) {
      const basePoint = projectWorldPoint(
        corner.x,
        0,
        corner.z,
        townModel.islandCenter,
      )
      if (basePoint.horizontal < minimumHorizontal) {
        minimumHorizontal = basePoint.horizontal
      }
      if (basePoint.horizontal > maximumHorizontal) {
        maximumHorizontal = basePoint.horizontal
      }
      if (basePoint.vertical < minimumVertical) {
        minimumVertical = basePoint.vertical
      }
      if (basePoint.vertical > maximumVertical) {
        maximumVertical = basePoint.vertical
      }
    }
    const peakPoint = projectWorldPoint(
      cell.quad.center.x,
      peakElevation,
      cell.quad.center.z,
      townModel.islandCenter,
    )
    if (peakPoint.vertical < minimumVertical) {
      minimumVertical = peakPoint.vertical
    }
  }

  const paddingHorizontal = 56
  const paddingVertical = 44
  const spanHorizontal = Math.max(1, maximumHorizontal - minimumHorizontal)
  const spanVertical = Math.max(1, maximumVertical - minimumVertical)
  const scale = Math.min(
    (viewportWidth - paddingHorizontal * 2) / spanHorizontal,
    (viewportHeight - paddingVertical * 2) / spanVertical,
  )
  const centerHorizontal = (minimumHorizontal + maximumHorizontal) * 0.5
  const centerVertical = (minimumVertical + maximumVertical) * 0.5
  const offsetX = viewportWidth * 0.5
  const offsetY = viewportHeight * 0.54

  const projectToCanvas = (
    worldX: number,
    elevation: number,
    worldZ: number,
  ): { x: number; y: number; depth: number } => {
    const projected = projectWorldPoint(
      worldX,
      elevation,
      worldZ,
      townModel.islandCenter,
    )
    return {
      x: (projected.horizontal - centerHorizontal) * scale + offsetX,
      y: (projected.vertical - centerVertical) * scale + offsetY,
      depth: projected.depth,
    }
  }

  const foamPolygons: OpenGraphPolygonPrimitive[] = []
  const primitives: OpenGraphPrimitive[] = []

  // Soft concentric shoreline foam rings under all solid cells
  for (const cell of solidCells) {
    const outerPoints = cell.quad.corners.map((corner) => {
      const expandedX =
        cell.quad.center.x + (corner.x - cell.quad.center.x) * 1.48
      const expandedZ =
        cell.quad.center.z + (corner.z - cell.quad.center.z) * 1.48
      return projectToCanvas(expandedX, 0, expandedZ)
    })
    foamPolygons.push({
      key: `foam-outer-${cell.cellIndex}`,
      points: formatPolygonPoints(outerPoints),
      fill: theme.foamOuter,
      opacity: 0.42,
    })
  }
  for (const cell of solidCells) {
    const innerPoints = cell.quad.corners.map((corner) => {
      const expandedX =
        cell.quad.center.x + (corner.x - cell.quad.center.x) * 1.2
      const expandedZ =
        cell.quad.center.z + (corner.z - cell.quad.center.z) * 1.2
      return projectToCanvas(expandedX, 0, expandedZ)
    })
    foamPolygons.push({
      key: `foam-inner-${cell.cellIndex}`,
      points: formatPolygonPoints(innerPoints),
      fill: theme.foamInner,
      opacity: 0.72,
    })
  }

  type DrawableItem = {
    depth: number
    render: () => void
  }

  const drawables: DrawableItem[] = []

  for (const bridge of townModel.bridges) {
    const bridgeDepth =
      (bridge.quad.center.x
        - townModel.islandCenter.x
        + bridge.quad.center.z
        - townModel.islandCenter.z)
      * SQRT_HALF

    drawables.push({
      depth: bridgeDepth,
      render: () => {
        const [firstEdgeIndex, secondEdgeIndex] = bridge.edgePair
        const startCenter = interpolatePoint(
          bridge.quad.corners[firstEdgeIndex],
          bridge.quad.corners[(firstEdgeIndex + 1) % 4],
          0.5,
        )
        const endCenter = interpolatePoint(
          bridge.quad.corners[secondEdgeIndex],
          bridge.quad.corners[(secondEdgeIndex + 1) % 4],
          0.5,
        )
        const deltaX = endCenter.x - startCenter.x
        const deltaZ = endCenter.z - startCenter.z
        const length = Math.max(0.01, Math.hypot(deltaX, deltaZ))
        const perpendicularX = (-deltaZ / length) * 0.24
        const perpendicularZ = (deltaX / length) * 0.24
        const bridgeElevation = DECK_TOP_Y + 0.28

        const deckPoints = [
          projectToCanvas(
            startCenter.x + perpendicularX,
            bridgeElevation,
            startCenter.z + perpendicularZ,
          ),
          projectToCanvas(
            endCenter.x + perpendicularX,
            bridgeElevation,
            endCenter.z + perpendicularZ,
          ),
          projectToCanvas(
            endCenter.x - perpendicularX,
            bridgeElevation,
            endCenter.z - perpendicularZ,
          ),
          projectToCanvas(
            startCenter.x - perpendicularX,
            bridgeElevation,
            startCenter.z - perpendicularZ,
          ),
        ]
        primitives.push({
          kind: "polygon",
          key: `bridge-deck-${bridge.cellIndex}`,
          points: formatPolygonPoints(deckPoints),
          fill: theme.bridgeDeck,
          stroke: polygonStroke,
          strokeWidth: 0.6,
        })
        primitives.push({
          kind: "line",
          key: `bridge-rail-${bridge.cellIndex}`,
          startX: roundCoordinate(deckPoints[0].x),
          startY: roundCoordinate(deckPoints[0].y),
          endX: roundCoordinate(deckPoints[1].x),
          endY: roundCoordinate(deckPoints[1].y),
          stroke: theme.bridgeSide,
          strokeWidth: 1.4,
        })
      },
    })
  }

  for (const cell of solidCells) {
    const cellDepth =
      (cell.quad.center.x
        - townModel.islandCenter.x
        + cell.quad.center.z
        - townModel.islandCenter.z)
      * SQRT_HALF

    drawables.push({
      depth: cellDepth,
      render: () => {
        const centerProjected = projectToCanvas(
          cell.quad.center.x,
          0,
          cell.quad.center.z,
        )

        // Render front-facing seawall edges
        for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
          const startCorner = cell.quad.corners[edgeIndex]
          const endCorner = cell.quad.corners[(edgeIndex + 1) % 4]
          const midpointX = (startCorner.x + endCorner.x) * 0.5
          const midpointZ = (startCorner.z + endCorner.z) * 0.5
          const midpointProjected = projectToCanvas(midpointX, 0, midpointZ)

          if (midpointProjected.depth <= centerProjected.depth - 0.02) {
            continue
          }

          const normalX = midpointX - cell.quad.center.x
          const normalZ = midpointZ - cell.quad.center.z
          const normalLength = Math.max(0.01, Math.hypot(normalX, normalZ))
          const sunDot =
            (normalX / normalLength) * theme.sunDirectionX
            + (normalZ / normalLength) * theme.sunDirectionZ
          const seawallColor =
            sunDot >= 0 ? theme.seawallSunlit : theme.seawallShaded

          const bottomStart = projectToCanvas(startCorner.x, 0, startCorner.z)
          const bottomEnd = projectToCanvas(endCorner.x, 0, endCorner.z)
          const topEnd = projectToCanvas(endCorner.x, DECK_TOP_Y, endCorner.z)
          const topStart = projectToCanvas(
            startCorner.x,
            DECK_TOP_Y,
            startCorner.z,
          )

          primitives.push({
            kind: "polygon",
            key: `seawall-${cell.cellIndex}-${edgeIndex}`,
            points: formatPolygonPoints([
              bottomStart,
              bottomEnd,
              topEnd,
              topStart,
            ]),
            fill: seawallColor,
            stroke: polygonStroke,
            strokeWidth: 0.5,
          })

          if (!isLargeScene && cell.exposedWaterEdges[edgeIndex]) {
            const mossEnd = projectToCanvas(
              endCorner.x,
              DECK_TOP_Y * 0.28,
              endCorner.z,
            )
            const mossStart = projectToCanvas(
              startCorner.x,
              DECK_TOP_Y * 0.28,
              startCorner.z,
            )
            primitives.push({
              kind: "polygon",
              key: `seawall-base-${cell.cellIndex}-${edgeIndex}`,
              points: formatPolygonPoints([
                bottomStart,
                bottomEnd,
                mossEnd,
                mossStart,
              ]),
              fill: theme.seawallBase,
              opacity: 0.78,
            })
          }
        }

        if (cell.kind === "courtyard") {
          const deckPoints = cell.quad.corners.map((corner) =>
            projectToCanvas(corner.x, DECK_TOP_Y, corner.z),
          )
          primitives.push({
            kind: "polygon",
            key: `courtyard-${cell.cellIndex}`,
            points: formatPolygonPoints(deckPoints),
            fill: theme.courtyardDeck,
            stroke: polygonStroke,
            strokeWidth: 0.5,
          })
          const featureCenter = projectToCanvas(
            cell.quad.center.x,
            DECK_TOP_Y + 0.08,
            cell.quad.center.z,
          )
          if (cell.courtyardFeature === "garden-tree") {
            primitives.push({
              kind: "circle",
              key: `tree-shadow-${cell.cellIndex}`,
              centerX: roundCoordinate(featureCenter.x),
              centerY: roundCoordinate(featureCenter.y + 1.5),
              radius: roundCoordinate(Math.max(4, scale * 0.34)),
              fill: theme.treeShadow,
              opacity: 0.55,
            })
            primitives.push({
              kind: "circle",
              key: `tree-dark-${cell.cellIndex}`,
              centerX: roundCoordinate(featureCenter.x),
              centerY: roundCoordinate(featureCenter.y - scale * 0.22),
              radius: roundCoordinate(Math.max(4.5, scale * 0.34)),
              fill: theme.treeCanopyDark,
            })
            primitives.push({
              kind: "circle",
              key: `tree-light-${cell.cellIndex}`,
              centerX: roundCoordinate(featureCenter.x + scale * 0.08),
              centerY: roundCoordinate(featureCenter.y - scale * 0.31),
              radius: roundCoordinate(Math.max(3, scale * 0.22)),
              fill: theme.treeCanopyLight,
            })
          } else if (cell.courtyardFeature === "fountain") {
            primitives.push({
              kind: "circle",
              key: `fountain-rim-${cell.cellIndex}`,
              centerX: roundCoordinate(featureCenter.x),
              centerY: roundCoordinate(featureCenter.y),
              radius: roundCoordinate(Math.max(4.5, scale * 0.32)),
              fill: theme.fountainRim,
            })
            primitives.push({
              kind: "circle",
              key: `fountain-water-${cell.cellIndex}`,
              centerX: roundCoordinate(featureCenter.x),
              centerY: roundCoordinate(featureCenter.y - 0.8),
              radius: roundCoordinate(Math.max(3.2, scale * 0.22)),
              fill: theme.fountainWater,
            })
            primitives.push({
              kind: "circle",
              key: `fountain-sparkle-${cell.cellIndex}`,
              centerX: roundCoordinate(featureCenter.x),
              centerY: roundCoordinate(featureCenter.y - 1.2),
              radius: roundCoordinate(Math.max(1.2, scale * 0.07)),
              fill: theme.fountainSparkle,
            })
          }
          return
        }

        // Building footprint slightly inset on deck for crisp architectural step
        const insetCorners = cell.quad.corners.map((corner) =>
          interpolatePoint(cell.quad.center, corner, 0.92),
        ) as [Point2D, Point2D, Point2D, Point2D]
        const wallTopY = DECK_TOP_Y + cell.storyCount * STORY_HEIGHT

        for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
          const startCorner = insetCorners[edgeIndex]
          const endCorner = insetCorners[(edgeIndex + 1) % 4]
          const midpointX = (startCorner.x + endCorner.x) * 0.5
          const midpointZ = (startCorner.z + endCorner.z) * 0.5
          const midpointProjected = projectToCanvas(midpointX, 0, midpointZ)

          if (midpointProjected.depth <= centerProjected.depth - 0.02) {
            continue
          }

          const normalX = midpointX - cell.quad.center.x
          const normalZ = midpointZ - cell.quad.center.z
          const normalLength = Math.max(0.01, Math.hypot(normalX, normalZ))
          const sunDot =
            (normalX / normalLength) * theme.sunDirectionX
            + (normalZ / normalLength) * theme.sunDirectionZ
          const brightness = Math.min(
            1.1,
            Math.max(0.7, 0.88 + sunDot * 0.16 + cell.colorVariation),
          )
          const wallFill = shadeHexColor(
            cell.palette.wallHex,
            brightness,
            theme.wallShadeTint,
            theme.wallShadeMix,
          )

          const bottomStart = projectToCanvas(
            startCorner.x,
            DECK_TOP_Y,
            startCorner.z,
          )
          const bottomEnd = projectToCanvas(
            endCorner.x,
            DECK_TOP_Y,
            endCorner.z,
          )
          const topEnd = projectToCanvas(endCorner.x, wallTopY, endCorner.z)
          const topStart = projectToCanvas(
            startCorner.x,
            wallTopY,
            startCorner.z,
          )

          primitives.push({
            kind: "polygon",
            key: `wall-${cell.cellIndex}-${edgeIndex}`,
            points: formatPolygonPoints([
              bottomStart,
              bottomEnd,
              topEnd,
              topStart,
            ]),
            fill: wallFill,
            stroke: polygonStroke,
            strokeWidth: 0.55,
          })

          // Add crisp architectural windows per story (skip when zoomed out on large archipelagos)
          if (scale >= 6.5) {
            const storyLimit = Math.min(cell.storyCount, 5)
            for (let storyIndex = 0; storyIndex < storyLimit; storyIndex++) {
              const windowBottom = DECK_TOP_Y + storyIndex * STORY_HEIGHT + 0.2
              const windowTop = windowBottom + 0.28
              const windowHash =
                (cell.seed + storyIndex * 31 + edgeIndex * 17) % 10
              const isLit =
                timeOfDay === "twilight"
                  ? windowHash < 6
                  : timeOfDay === "golden-hour"
                    ? windowHash < 3
                    : false
              const windowFill = isLit ? theme.windowWarm : theme.windowDark
              const windowOpacity =
                timeOfDay === "twilight" && isLit ? 0.96 : 0.72

              for (const fraction of [0.3, 0.7]) {
                const leftCorner = interpolatePoint(
                  startCorner,
                  endCorner,
                  fraction - 0.08,
                )
                const rightCorner = interpolatePoint(
                  startCorner,
                  endCorner,
                  fraction + 0.08,
                )
                const windowPolygon = [
                  projectToCanvas(leftCorner.x, windowBottom, leftCorner.z),
                  projectToCanvas(rightCorner.x, windowBottom, rightCorner.z),
                  projectToCanvas(rightCorner.x, windowTop, rightCorner.z),
                  projectToCanvas(leftCorner.x, windowTop, leftCorner.z),
                ]
                primitives.push({
                  kind: "polygon",
                  key: `window-${cell.cellIndex}-${edgeIndex}-${storyIndex}-${fraction}`,
                  points: formatPolygonPoints(windowPolygon),
                  fill: windowFill,
                  opacity: windowOpacity,
                })
              }
            }
          }
        }

        // Roof geometry matching Townscaper roof styles
        const roofCorners = cell.quad.corners.map((corner) =>
          interpolatePoint(cell.quad.center, corner, 0.98),
        ) as [Point2D, Point2D, Point2D, Point2D]
        const roofTopCorners = roofCorners.map((corner) =>
          projectToCanvas(corner.x, wallTopY, corner.z),
        )
        const roofPeakElevation = computeRoofPeakElevation(cell)
        const roofPeakPoint = projectToCanvas(
          cell.quad.center.x,
          roofPeakElevation,
          cell.quad.center.z,
        )

        match(cell.roofStyle)
          .with("terrace", () => {
            primitives.push({
              kind: "polygon",
              key: `roof-terrace-${cell.cellIndex}`,
              points: formatPolygonPoints(roofTopCorners),
              fill: shadeHexColor(
                cell.palette.wallHex,
                1.02,
                theme.wallShadeTint,
                theme.wallShadeMix,
              ),
              stroke: polygonStroke,
              strokeWidth: 0.6,
            })
          })
          .with("gable", () => {
            const ridgeStartWorld =
              cell.roofAxis === 0
                ? interpolatePoint(roofCorners[3], roofCorners[0], 0.5)
                : interpolatePoint(roofCorners[0], roofCorners[1], 0.5)
            const ridgeEndWorld =
              cell.roofAxis === 0
                ? interpolatePoint(roofCorners[2], roofCorners[1], 0.5)
                : interpolatePoint(roofCorners[3], roofCorners[2], 0.5)
            const ridgeStart = projectToCanvas(
              ridgeStartWorld.x,
              roofPeakElevation,
              ridgeStartWorld.z,
            )
            const ridgeEnd = projectToCanvas(
              ridgeEndWorld.x,
              roofPeakElevation,
              ridgeEndWorld.z,
            )

            const gableFaces =
              cell.roofAxis === 0
                ? [
                    {
                      points: [
                        roofTopCorners[0],
                        roofTopCorners[1],
                        ridgeEnd,
                        ridgeStart,
                      ],
                      brightness: 1.04,
                      depth:
                        (roofTopCorners[0].depth + roofTopCorners[1].depth)
                        * 0.5,
                      isWall: false,
                    },
                    {
                      points: [
                        roofTopCorners[2],
                        roofTopCorners[3],
                        ridgeStart,
                        ridgeEnd,
                      ],
                      brightness: 0.84,
                      depth:
                        (roofTopCorners[2].depth + roofTopCorners[3].depth)
                        * 0.5,
                      isWall: false,
                    },
                    {
                      points: [
                        roofTopCorners[3],
                        roofTopCorners[0],
                        ridgeStart,
                      ],
                      brightness: 0.96,
                      depth:
                        (roofTopCorners[3].depth + roofTopCorners[0].depth)
                        * 0.5,
                      isWall: true,
                    },
                    {
                      points: [roofTopCorners[1], roofTopCorners[2], ridgeEnd],
                      brightness: 0.82,
                      depth:
                        (roofTopCorners[1].depth + roofTopCorners[2].depth)
                        * 0.5,
                      isWall: true,
                    },
                  ]
                : [
                    {
                      points: [
                        roofTopCorners[1],
                        roofTopCorners[2],
                        ridgeEnd,
                        ridgeStart,
                      ],
                      brightness: 1.04,
                      depth:
                        (roofTopCorners[1].depth + roofTopCorners[2].depth)
                        * 0.5,
                      isWall: false,
                    },
                    {
                      points: [
                        roofTopCorners[3],
                        roofTopCorners[0],
                        ridgeStart,
                        ridgeEnd,
                      ],
                      brightness: 0.84,
                      depth:
                        (roofTopCorners[3].depth + roofTopCorners[0].depth)
                        * 0.5,
                      isWall: false,
                    },
                    {
                      points: [
                        roofTopCorners[0],
                        roofTopCorners[1],
                        ridgeStart,
                      ],
                      brightness: 0.96,
                      depth:
                        (roofTopCorners[0].depth + roofTopCorners[1].depth)
                        * 0.5,
                      isWall: true,
                    },
                    {
                      points: [roofTopCorners[2], roofTopCorners[3], ridgeEnd],
                      brightness: 0.82,
                      depth:
                        (roofTopCorners[2].depth + roofTopCorners[3].depth)
                        * 0.5,
                      isWall: true,
                    },
                  ]

            gableFaces.sort((first, second) => first.depth - second.depth)
            for (
              let faceIndex = 0;
              faceIndex < gableFaces.length;
              faceIndex++
            ) {
              const face = gableFaces[faceIndex]
              primitives.push({
                kind: "polygon",
                key: `roof-gable-${cell.cellIndex}-${faceIndex}`,
                points: formatPolygonPoints(face.points),
                fill: shadeHexColor(
                  face.isWall ? cell.palette.wallHex : cell.palette.roofHex,
                  face.brightness,
                  theme.wallShadeTint,
                  theme.wallShadeMix,
                ),
                stroke: polygonStroke,
                strokeWidth: 0.55,
              })
            }
          })
          .with("hip", () => {
            const hipFaces = [0, 1, 2, 3].map((edgeIndex) => {
              const nextIndex = (edgeIndex + 1) % 4
              return {
                points: [
                  roofTopCorners[edgeIndex],
                  roofTopCorners[nextIndex],
                  roofPeakPoint,
                ],
                depth:
                  (roofTopCorners[edgeIndex].depth
                    + roofTopCorners[nextIndex].depth)
                  * 0.5,
                brightness: edgeIndex % 2 === 0 ? 1.04 : 0.84,
              }
            })
            hipFaces.sort((first, second) => first.depth - second.depth)
            for (let faceIndex = 0; faceIndex < hipFaces.length; faceIndex++) {
              const face = hipFaces[faceIndex]
              primitives.push({
                kind: "polygon",
                key: `roof-hip-${cell.cellIndex}-${faceIndex}`,
                points: formatPolygonPoints(face.points),
                fill: shadeHexColor(
                  cell.palette.roofHex,
                  face.brightness,
                  theme.wallShadeTint,
                  theme.wallShadeMix,
                ),
                stroke: polygonStroke,
                strokeWidth: 0.5,
              })
            }
          })
          .with("dome", () => {
            const baseColor = cell.domeUseCopper
              ? theme.copperRoof
              : cell.palette.roofHex
            const domeCenter = projectToCanvas(
              cell.quad.center.x,
              wallTopY + 0.36,
              cell.quad.center.z,
            )
            const domeRadius = Math.max(6, scale * 0.56)
            primitives.push({
              kind: "polygon",
              key: `roof-drum-${cell.cellIndex}`,
              points: formatPolygonPoints(roofTopCorners),
              fill: shadeHexColor(
                cell.palette.wallHex,
                0.94,
                theme.wallShadeTint,
                theme.wallShadeMix,
              ),
              stroke: polygonStroke,
              strokeWidth: 0.5,
            })
            primitives.push({
              kind: "circle",
              key: `roof-dome-${cell.cellIndex}`,
              centerX: roundCoordinate(domeCenter.x),
              centerY: roundCoordinate(domeCenter.y),
              radius: roundCoordinate(domeRadius),
              fill: shadeHexColor(
                baseColor,
                0.96,
                theme.wallShadeTint,
                theme.wallShadeMix * 0.6,
              ),
            })
            primitives.push({
              kind: "circle",
              key: `roof-dome-highlight-${cell.cellIndex}`,
              centerX: roundCoordinate(domeCenter.x + domeRadius * 0.22),
              centerY: roundCoordinate(domeCenter.y - domeRadius * 0.24),
              radius: roundCoordinate(domeRadius * 0.48),
              fill: shadeHexColor(
                baseColor,
                1.22,
                theme.wallShadeTint,
                theme.wallShadeMix * 0.4,
              ),
            })
            primitives.push({
              kind: "circle",
              key: `roof-dome-finial-${cell.cellIndex}`,
              centerX: roundCoordinate(domeCenter.x),
              centerY: roundCoordinate(domeCenter.y - domeRadius - 2),
              radius: roundCoordinate(Math.max(1.8, scale * 0.08)),
              fill: theme.spireFinial,
            })
          })
          .with("spire", () => {
            const spireBaseColor = cell.domeUseCopper
              ? theme.copperRoof
              : cell.palette.roofHex
            const spireFaces = [0, 1, 2, 3].map((edgeIndex) => {
              const nextIndex = (edgeIndex + 1) % 4
              return {
                points: [
                  roofTopCorners[edgeIndex],
                  roofTopCorners[nextIndex],
                  roofPeakPoint,
                ],
                depth:
                  (roofTopCorners[edgeIndex].depth
                    + roofTopCorners[nextIndex].depth)
                  * 0.5,
                brightness: edgeIndex % 2 === 0 ? 1.06 : 0.78,
              }
            })
            spireFaces.sort((first, second) => first.depth - second.depth)
            for (
              let faceIndex = 0;
              faceIndex < spireFaces.length;
              faceIndex++
            ) {
              const face = spireFaces[faceIndex]
              primitives.push({
                kind: "polygon",
                key: `roof-spire-${cell.cellIndex}-${faceIndex}`,
                points: formatPolygonPoints(face.points),
                fill: shadeHexColor(
                  spireBaseColor,
                  face.brightness,
                  theme.wallShadeTint,
                  theme.wallShadeMix * 0.6,
                ),
                stroke: polygonStroke,
                strokeWidth: 0.45,
              })
            }
            primitives.push({
              kind: "line",
              key: `roof-spire-needle-${cell.cellIndex}`,
              startX: roundCoordinate(roofPeakPoint.x),
              startY: roundCoordinate(roofPeakPoint.y),
              endX: roundCoordinate(roofPeakPoint.x),
              endY: roundCoordinate(
                roofPeakPoint.y - Math.max(8, scale * 0.42),
              ),
              stroke: theme.spireFinial,
              strokeWidth: 1.8,
            })
            primitives.push({
              kind: "circle",
              key: `roof-spire-finial-${cell.cellIndex}`,
              centerX: roundCoordinate(roofPeakPoint.x),
              centerY: roundCoordinate(
                roofPeakPoint.y - Math.max(8, scale * 0.42),
              ),
              radius: roundCoordinate(Math.max(2, scale * 0.085)),
              fill: theme.spireFinial,
            })
          })
          .exhaustive()
      },
    })
  }

  drawables.sort((first, second) => first.depth - second.depth)
  for (const drawable of drawables) {
    drawable.render()
  }

  return {
    foamPolygons,
    primitives,
    statistics: {
      totalContributions: townModel.totalContributions,
      activeDays,
      islandCount,
      buildingCount,
      spireCount,
    },
  }
}
