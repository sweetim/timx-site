import { match } from "ts-pattern"
import type {
  AllYearsCombineMode,
  ContributionDay,
  YearContributions,
  YearSelection,
} from "../_components/types"
import {
  computeHexRingCountForCells,
  createSeededRandom,
  generateTownGrid,
  selectChronologicalIslandCells,
} from "./town-grid"
import type {
  AlleyClothesline,
  ArchipelagoIsland,
  CanalBridge,
  CellKind,
  ChimneyOutlet,
  CourtyardFeature,
  MooredBoat,
  Point2D,
  QuadCell,
  RoofStyle,
  TownBuildingStyle,
  TownCell,
  TownCellPeriod,
  TownGrid,
  TownModel,
  TownPaletteColor,
  WeathervaneAnchor,
} from "./town-types"

export const STORY_HEIGHT = 0.72
export const DECK_TOP_Y = 0.52

const ARCHIPELAGO_HEX_RING_COUNT = 3
const ARCHIPELAGO_CHANNEL_GAP = 3.8
const GOLDEN_ANGLE = 2.39996323

const TOWN_PALETTE: TownPaletteColor[] = [
  {
    name: "Terracotta Coral",
    wallHex: "#e38c76",
    roofHex: "#b84d37",
    shutterHex: "#4b7b7c",
  },
  {
    name: "Warm Ochre",
    wallHex: "#ecc682",
    roofHex: "#c25b3e",
    shutterHex: "#5f7a58",
  },
  {
    name: "Buttercream",
    wallHex: "#f2e7ca",
    roofHex: "#ba533b",
    shutterHex: "#56798f",
  },
  {
    name: "Dusty Sage",
    wallHex: "#9fc4b2",
    roofHex: "#c46042",
    shutterHex: "#e8d9bd",
  },
  {
    name: "Nordic Sky",
    wallHex: "#97bad6",
    roofHex: "#b54935",
    shutterHex: "#f2e6cf",
  },
  {
    name: "Muted Rose",
    wallHex: "#dda39c",
    roofHex: "#ac4838",
    shutterHex: "#5a7c70",
  },
  {
    name: "Warm Ivory",
    wallHex: "#f0e9de",
    roofHex: "#c66143",
    shutterHex: "#6f8e9e",
  },
  {
    name: "Lavender Mist",
    wallHex: "#c1b8d6",
    roofHex: "#b44f3d",
    shutterHex: "#ebe2d2",
  },
]

const MONTH_DISTRICT_PALETTES: [number, number][] = [
  [4, 6],
  [0, 2],
  [3, 6],
  [1, 5],
  [0, 1],
  [2, 4],
  [5, 6],
  [1, 3],
  [4, 7],
  [0, 5],
  [3, 2],
  [7, 4],
]

const YEAR_ISLAND_PALETTES: [number, number][] = [
  [0, 2],
  [4, 6],
  [3, 1],
  [5, 7],
  [1, 6],
  [4, 3],
  [0, 5],
  [2, 7],
]

const KYOTO_PALETTE: TownPaletteColor[] = [
  {
    name: "Charred Cedar",
    wallHex: "#3d3532",
    roofHex: "#2f363d",
    shutterHex: "#b83c2c",
  },
  {
    name: "Warm Cedar",
    wallHex: "#6e523e",
    roofHex: "#343b42",
    shutterHex: "#2f4866",
  },
  {
    name: "Shikkui Plaster",
    wallHex: "#f0eadf",
    roofHex: "#363d45",
    shutterHex: "#2f4866",
  },
  {
    name: "Aged Ivory",
    wallHex: "#e6dccb",
    roofHex: "#3a4148",
    shutterHex: "#4c6b53",
  },
  {
    name: "Misty Stone Plaster",
    wallHex: "#cfd3ce",
    roofHex: "#313840",
    shutterHex: "#b83c2c",
  },
  {
    name: "Vermilion Lacquer",
    wallHex: "#b84331",
    roofHex: "#2f363d",
    shutterHex: "#e8dec9",
  },
  {
    name: "Deep Indigo Plaster",
    wallHex: "#3c4e63",
    roofHex: "#323942",
    shutterHex: "#e8dec9",
  },
  {
    name: "Warm Clay Ochre",
    wallHex: "#c69f74",
    roofHex: "#383f47",
    shutterHex: "#c28d48",
  },
]

const NEO_HARBOR_PALETTE: TownPaletteColor[] = [
  {
    name: "Basalt Slate",
    wallHex: "#2b3342",
    roofHex: "#202733",
    shutterHex: "#22e6ff",
  },
  {
    name: "Gunmetal Steel",
    wallHex: "#374151",
    roofHex: "#262f3d",
    shutterHex: "#ff3d9a",
  },
  {
    name: "Titanium Navy",
    wallHex: "#253047",
    roofHex: "#1d2536",
    shutterHex: "#ffb020",
  },
  {
    name: "Weathered Concrete",
    wallHex: "#4a5360",
    roofHex: "#30394a",
    shutterHex: "#36f5a3",
  },
  {
    name: "Anodized Teal",
    wallHex: "#243d47",
    roofHex: "#1e2e38",
    shutterHex: "#22e6ff",
  },
  {
    name: "Smoked Plum Charcoal",
    wallHex: "#362c42",
    roofHex: "#272130",
    shutterHex: "#ff3d9a",
  },
  {
    name: "Carbon Graphite",
    wallHex: "#262b33",
    roofHex: "#1c2129",
    shutterHex: "#b46bff",
  },
  {
    name: "Oxidized Rust Slate",
    wallHex: "#47383a",
    roofHex: "#2e2629",
    shutterHex: "#ffb020",
  },
]

const BOAT_COLORS: { hullHex: string; stripeHex: string }[] = [
  { hullHex: "#f2e8d4", stripeHex: "#c7593e" },
  { hullHex: "#7ca5ba", stripeHex: "#f6efe2" },
  { hullHex: "#d97a64", stripeHex: "#f5ebd6" },
  { hullHex: "#8ab39e", stripeHex: "#f4ebda" },
]

const KYOTO_BOAT_COLORS: { hullHex: string; stripeHex: string }[] = [
  { hullHex: "#593e2e", stripeHex: "#b83c2c" },
  { hullHex: "#473124", stripeHex: "#e8dec9" },
  { hullHex: "#593e2e", stripeHex: "#2f4866" },
  { hullHex: "#473124", stripeHex: "#c28d48" },
]

const NEO_HARBOR_BOAT_COLORS: { hullHex: string; stripeHex: string }[] = [
  { hullHex: "#1e2633", stripeHex: "#22e6ff" },
  { hullHex: "#283142", stripeHex: "#ff3d9a" },
  { hullHex: "#1e2633", stripeHex: "#ffb020" },
  { hullHex: "#283142", stripeHex: "#36f5a3" },
]

function resolvePaletteForStyle(
  buildingStyle: TownBuildingStyle,
): TownPaletteColor[] {
  return match(buildingStyle)
    .with("coastal", () => TOWN_PALETTE)
    .with("kyoto", () => KYOTO_PALETTE)
    .with("neo-harbor", () => NEO_HARBOR_PALETTE)
    .exhaustive()
}

function resolveBoatColorsForStyle(
  buildingStyle: TownBuildingStyle,
): { hullHex: string; stripeHex: string }[] {
  return match(buildingStyle)
    .with("coastal", () => BOAT_COLORS)
    .with("kyoto", () => KYOTO_BOAT_COLORS)
    .with("neo-harbor", () => NEO_HARBOR_BOAT_COLORS)
    .exhaustive()
}

type WeeklyAggregation = {
  year: number
  startDate: string
  endDate: string
  contributionCount: number
  activeDayCount: number
  intensityLevel: number
}

type IntensityScale = {
  thresholdLevelOne: number
  thresholdLevelTwo: number
  thresholdLevelThree: number
  thresholdLevelFour: number
  thresholdLevelFive: number
  maximumValue: number
  resolveIntensity: (contributionCount: number) => number
}

function computeEdgeLength(
  corners: [Point2D, Point2D, Point2D, Point2D],
  edgeIndex: number,
): number {
  const start = corners[edgeIndex]
  const end = corners[(edgeIndex + 1) % 4]
  return Math.hypot(end.x - start.x, end.z - start.z)
}

function interpolateWithinTier(
  contributionCount: number,
  lowerExclusive: number,
  upperInclusive: number,
): number {
  const span = upperInclusive - lowerExclusive
  if (span <= 1) return 0
  return Math.min(1, Math.max(0, (contributionCount - lowerExclusive) / span))
}

function resolveStoryCount(
  contributionCount: number,
  intensityLevel: number,
  intensityScale: IntensityScale,
): number {
  if (contributionCount <= 0 || intensityLevel <= 0) return 0

  return match(intensityLevel)
    .with(1, () => 1)
    .with(2, () => 2)
    .with(3, () => 3)
    .with(4, () =>
      interpolateWithinTier(
        contributionCount,
        intensityScale.thresholdLevelThree,
        intensityScale.thresholdLevelFour,
      ) > 0.5
        ? 5
        : 4,
    )
    .with(5, () =>
      interpolateWithinTier(
        contributionCount,
        intensityScale.thresholdLevelFour,
        intensityScale.thresholdLevelFive,
      ) > 0.5
        ? 7
        : 6,
    )
    .otherwise(() => {
      const progress = interpolateWithinTier(
        contributionCount,
        intensityScale.thresholdLevelFive,
        intensityScale.maximumValue,
      )
      if (progress >= 0.7) return 10
      if (progress >= 0.35) return 9
      return 8
    })
}

function resolveRoofStyle(storyCount: number, random: () => number): RoofStyle {
  if (storyCount >= 8) {
    return random() < 0.62 ? "spire" : "dome"
  }
  if (storyCount >= 6) {
    const roll = random()
    if (roll < 0.4) return "spire"
    if (roll < 0.78) return "dome"
    return "hip"
  }
  if (storyCount >= 3) {
    const roll = random()
    if (roll < 0.48) return "gable"
    if (roll < 0.78) return "hip"
    if (roll < 0.92) return "dome"
    return "terrace"
  }
  if (storyCount === 2) {
    const roll = random()
    if (roll < 0.58) return "gable"
    if (roll < 0.86) return "hip"
    return "terrace"
  }
  return random() < 0.45 ? "terrace" : "gable"
}

function resolveBuildingLabel(
  kind: CellKind,
  storyCount: number,
  roofStyle: RoofStyle,
  courtyardFeature: CourtyardFeature,
  buildingStyle: TownBuildingStyle,
): string {
  return match(buildingStyle)
    .with("coastal", () => {
      if (kind === "water") return "Harbor Water"
      if (kind === "courtyard") {
        if (courtyardFeature === "fountain") return "Fountain Courtyard"
        if (courtyardFeature === "garden-tree") return "Walled Garden"
        return "Cobblestone Plaza"
      }
      if (roofStyle === "spire") return "Bell Spire"
      if (roofStyle === "dome") return "Cupola Tower"
      if (storyCount >= 5) return "Harbor Lighthouse Keep"
      if (storyCount >= 3) return "Canal Townhouse"
      if (storyCount === 2) return "Pastel Residence"
      if (roofStyle === "terrace") return "Quay Terrace"
      return "Harbor Cottage"
    })
    .with("kyoto", () => {
      if (kind === "water") return "Canal Water"
      if (kind === "courtyard") {
        if (courtyardFeature === "fountain") return "Koi Pond"
        if (courtyardFeature === "garden-tree") return "Sakura Garden"
        return "Lantern Courtyard"
      }
      if (roofStyle === "spire") return "Five-Tier Pagoda"
      if (roofStyle === "dome") return "Castle Watchtower"
      if (storyCount >= 5) return "Riverside Keep"
      if (storyCount >= 3) return "Merchant Machiya"
      if (storyCount === 2) return "Tea House"
      if (roofStyle === "terrace") return "Engawa Pavilion"
      return "Canal Cottage"
    })
    .with("neo-harbor", () => {
      if (kind === "water") return "Dark Bay"
      if (kind === "courtyard") {
        if (courtyardFeature === "fountain") return "Holo-Plaza Core"
        if (courtyardFeature === "garden-tree") return "Bio-Dome Planter"
        return "Transit Deck"
      }
      if (roofStyle === "spire") return "Signal Spire"
      if (roofStyle === "dome") return "Radar Geodesic"
      if (storyCount >= 5) return "Arcology Tower"
      if (storyCount >= 3) return "Mega-Block"
      if (storyCount === 2) return "Container Stack"
      if (roofStyle === "terrace") return "Helipad Deck"
      return "Harbor Pod"
    })
    .exhaustive()
}

function parseMonthIndex(dateString: string): number {
  const monthPart = Number(dateString.slice(5, 7))
  if (!Number.isFinite(monthPart) || monthPart < 1 || monthPart > 12) return 0
  return monthPart - 1
}

function estimatePeakY(
  storyCount: number,
  roofStyle: RoofStyle,
  buildingStyle: TownBuildingStyle = "coastal",
): number {
  const wallTopY = DECK_TOP_Y + storyCount * STORY_HEIGHT
  return match(buildingStyle)
    .with("coastal", () => {
      if (roofStyle === "spire") return wallTopY + 1.95
      if (roofStyle === "dome") return wallTopY + 1.25
      if (roofStyle === "gable" || roofStyle === "hip") return wallTopY + 0.88
      return wallTopY + 0.25
    })
    .with("kyoto", () => {
      if (roofStyle === "spire") return wallTopY + 2.55
      if (roofStyle === "dome") return wallTopY + 1.45
      if (roofStyle === "gable" || roofStyle === "hip") return wallTopY + 0.95
      return wallTopY + 0.32
    })
    .with("neo-harbor", () => {
      if (roofStyle === "spire") return wallTopY + 2.45
      if (roofStyle === "dome") return wallTopY + 1.28
      if (roofStyle === "gable" || roofStyle === "hip") return wallTopY + 0.72
      return wallTopY + 0.28
    })
    .exhaustive()
}

function promoteCourtyards(
  cells: TownCell[],
  buildingStyle: TownBuildingStyle,
) {
  const courtyardPromotions: number[] = []
  for (const cell of cells) {
    if (cell.kind !== "water") continue
    if (!cell.period) continue
    let buildingNeighborCount = 0
    let nullNeighborCount = 0
    for (const neighborIndex of cell.quad.neighborCellIndices) {
      if (neighborIndex === null) {
        nullNeighborCount += 1
      } else if (cells[neighborIndex].kind === "building") {
        buildingNeighborCount += 1
      }
    }
    if (buildingNeighborCount >= 3 && nullNeighborCount === 0) {
      courtyardPromotions.push(cell.cellIndex)
    }
  }

  for (const cellIndex of courtyardPromotions) {
    const cell = cells[cellIndex]
    const localRandom = createSeededRandom(cell.seed + 53)
    cell.kind = "courtyard"
    const roll = localRandom()
    cell.courtyardFeature =
      roll < 0.56 ? "garden-tree" : roll < 0.8 ? "fountain" : "plaza"
    cell.buildingLabel = resolveBuildingLabel(
      cell.kind,
      cell.storyCount,
      cell.roofStyle,
      cell.courtyardFeature,
      buildingStyle,
    )
  }
}

function populateTownDetailsAndBuildModel(parameters: {
  yearSelection: YearSelection
  combineMode: AllYearsCombineMode | null
  buildingStyle: TownBuildingStyle
  years: number[]
  totalContributions: number
  grid: TownGrid
  cells: TownCell[]
  islandContributionsByYear: Map<number, number>
  perIslandBudgets: boolean
}): TownModel {
  const {
    yearSelection,
    combineMode,
    buildingStyle,
    years,
    totalContributions,
    grid,
    cells,
    islandContributionsByYear,
    perIslandBudgets,
  } = parameters
  const styleBoatColors = resolveBoatColorsForStyle(buildingStyle)

  const activeIslandCount = Math.max(1, islandContributionsByYear.size)

  // Pass 2: Compute neighbor relationships, overall center, and per-island bounds
  let islandSumX = 0
  let islandSumZ = 0
  let solidCount = 0
  let maxIslandRadius = 4
  let maxHeight = DECK_TOP_Y + 2

  const perIslandPoints = new Map<
    number,
    { sumX: number; sumZ: number; count: number; corners: Point2D[] }
  >()

  for (const cell of cells) {
    if (cell.kind !== "water") {
      islandSumX += cell.quad.center.x
      islandSumZ += cell.quad.center.z
      solidCount += 1
      for (const corner of cell.quad.corners) {
        const cornerRadius = Math.hypot(corner.x, corner.z)
        if (cornerRadius > maxIslandRadius) maxIslandRadius = cornerRadius
      }
      if (cell.kind === "building") {
        const peak = estimatePeakY(
          cell.storyCount,
          cell.roofStyle,
          buildingStyle,
        )
        if (peak > maxHeight) maxHeight = peak
      }

      if (cell.islandYear !== null) {
        let stats = perIslandPoints.get(cell.islandYear)
        if (!stats) {
          stats = { sumX: 0, sumZ: 0, count: 0, corners: [] }
          perIslandPoints.set(cell.islandYear, stats)
        }
        stats.sumX += cell.quad.center.x
        stats.sumZ += cell.quad.center.z
        stats.count += 1
        for (const corner of cell.quad.corners) {
          stats.corners.push(corner)
        }
      }
    }

    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      const neighborIndex = cell.quad.neighborCellIndices[edgeIndex]
      const neighbor = neighborIndex !== null ? cells[neighborIndex] : null
      const neighborHeight =
        neighbor && neighbor.kind === "building" ? neighbor.storyCount : 0
      cell.neighborStoryCounts[edgeIndex] = neighborHeight

      const isSolidNeighbor = neighbor !== null && neighbor.kind !== "water"
      cell.exposedWaterEdges[edgeIndex] =
        cell.kind !== "water" && !isSolidNeighbor

      cell.matchingNeighborHeights[edgeIndex] =
        cell.kind === "building" && neighborHeight >= cell.storyCount

      cell.stepDownEdges[edgeIndex] =
        cell.kind === "building"
        && (neighborHeight === cell.storyCount - 1
          || (cell.storyCount === 1 && neighbor?.kind === "courtyard"))
    }
  }

  const islandCenter: Point2D =
    solidCount > 0
      ? { x: islandSumX / solidCount, z: islandSumZ / solidCount }
      : { x: 0, z: 0 }

  const islands: ArchipelagoIsland[] = []
  for (const year of years) {
    const stats = perIslandPoints.get(year)
    if (!stats || stats.count === 0) continue
    const center: Point2D = {
      x: stats.sumX / stats.count,
      z: stats.sumZ / stats.count,
    }
    let boundsRadius = 2.2
    for (const corner of stats.corners) {
      const distance = Math.hypot(corner.x - center.x, corner.z - center.z)
      if (distance > boundsRadius) boundsRadius = distance
    }
    islands.push({
      year,
      totalContributions: islandContributionsByYear.get(year) ?? 0,
      center,
      boundsRadius,
    })
  }

  // Feature budgets
  const isMetropolis = combineMode === "metropolis"
  const isLargeRings = combineMode === "rings" && cells.length > 500
  const totalPierLimit = perIslandBudgets
    ? 20
    : isMetropolis
      ? 22
      : isLargeRings
        ? 18
        : 14
  const pierLimitPerIsland = perIslandBudgets
    ? Math.max(1, Math.min(3, Math.ceil(16 / activeIslandCount)))
    : totalPierLimit
  const totalBridgeLimit = perIslandBudgets
    ? 14
    : isMetropolis
      ? 16
      : isLargeRings
        ? 12
        : 10
  const bridgeLimitPerIsland = perIslandBudgets ? 2 : totalBridgeLimit
  const totalClotheslineLimit = perIslandBudgets
    ? 16
    : isMetropolis
      ? 18
      : isLargeRings
        ? 14
        : 12
  const clotheslineLimitPerIsland = perIslandBudgets ? 2 : totalClotheslineLimit
  const totalBoatLimit = perIslandBudgets
    ? Math.min(18, Math.max(6, activeIslandCount * 2))
    : isMetropolis
      ? 14
      : isLargeRings
        ? 10
        : 8
  const boatLimitPerIsland = perIslandBudgets
    ? Math.max(1, Math.min(2, Math.ceil(16 / activeIslandCount)))
    : totalBoatLimit

  const pierCountByIsland = new Map<number, number>()
  const bridgeCountByIsland = new Map<number, number>()
  const clotheslineCountByIsland = new Map<number, number>()
  const boatCountByIsland = new Map<number, number>()

  // Pass 3: Architectural details, chimneys, piers, awnings, lamps
  const chimneyOutlets: ChimneyOutlet[] = []
  const weathervaneAnchors: WeathervaneAnchor[] = []
  let pierCount = 0

  for (const cell of cells) {
    if (cell.kind !== "building") continue
    const localRandom = createSeededRandom(cell.seed + 199)
    const islandKey = cell.islandYear ?? 0

    const waterEdgeIndices: number[] = []
    const openEdgeIndices: number[] = []
    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      if (cell.exposedWaterEdges[edgeIndex]) {
        waterEdgeIndices.push(edgeIndex)
        openEdgeIndices.push(edgeIndex)
      } else {
        const neighborIndex = cell.quad.neighborCellIndices[edgeIndex]
        const neighbor = neighborIndex !== null ? cells[neighborIndex] : null
        if (neighbor?.kind === "courtyard") {
          openEdgeIndices.push(edgeIndex)
        }
      }
    }

    if (
      buildingStyle !== "kyoto"
      && (cell.roofStyle === "gable" || cell.roofStyle === "hip")
      && localRandom() < 0.44
    ) {
      cell.hasChimney = true
      chimneyOutlets.push({
        cellIndex: cell.cellIndex,
        x: cell.quad.center.x,
        y: estimatePeakY(cell.storyCount, cell.roofStyle, buildingStyle) + 0.14,
        z: cell.quad.center.z,
        revealOrder: cell.revealOrder,
        phase: localRandom() * Math.PI * 2,
      })
    }

    if (
      cell.roofStyle === "gable"
      && cell.storyCount >= 2
      && openEdgeIndices.length > 0
    ) {
      cell.hasDormer = localRandom() < 0.46
    }

    if (
      cell.storyCount <= 3
      && openEdgeIndices.length > 0
      && localRandom() < 0.34
    ) {
      cell.hasAwning = true
      cell.awningEdgeIndex =
        openEdgeIndices[Math.floor(localRandom() * openEdgeIndices.length)]
    }

    const islandPierCount = pierCountByIsland.get(islandKey) ?? 0
    if (
      waterEdgeIndices.length > 0
      && pierCount < totalPierLimit
      && islandPierCount < pierLimitPerIsland
      && localRandom() < (perIslandBudgets ? 0.34 : 0.22)
    ) {
      const candidateEdge =
        waterEdgeIndices[Math.floor(localRandom() * waterEdgeIndices.length)]
      const targetNeighbor = cell.quad.neighborCellIndices[candidateEdge]
      if (targetNeighbor !== null && cells[targetNeighbor].kind === "water") {
        cell.hasPier = true
        cell.pierEdgeIndex = candidateEdge
        pierCount += 1
        pierCountByIsland.set(islandKey, islandPierCount + 1)
      }
    }

    if (
      openEdgeIndices.length > 0
      && (cell.hasPier || cell.hasAwning || localRandom() < 0.18)
    ) {
      cell.hasStreetLamp = true
      cell.streetLampEdgeIndex =
        cell.pierEdgeIndex
        ?? cell.awningEdgeIndex
        ?? openEdgeIndices[Math.floor(localRandom() * openEdgeIndices.length)]
    }

    if (cell.roofStyle === "spire" && buildingStyle !== "kyoto") {
      weathervaneAnchors.push({
        cellIndex: cell.cellIndex,
        x: cell.quad.center.x,
        y: estimatePeakY(cell.storyCount, cell.roofStyle, buildingStyle) + 0.08,
        z: cell.quad.center.z,
        revealOrder: cell.revealOrder,
        phase: localRandom() * Math.PI * 2,
      })
    }
  }

  // Pass 4: Canal arch bridges spanning 1-cell water gaps between solid cells
  const bridges: CanalBridge[] = []
  for (const cell of cells) {
    if (cell.kind !== "water" || bridges.length >= totalBridgeLimit) continue
    const islandKey = cell.islandYear ?? 0
    const islandBridgeCount = bridgeCountByIsland.get(islandKey) ?? 0
    if (islandBridgeCount >= bridgeLimitPerIsland) continue

    const neighborZero = cell.quad.neighborCellIndices[0]
    const neighborOne = cell.quad.neighborCellIndices[1]
    const neighborTwo = cell.quad.neighborCellIndices[2]
    const neighborThree = cell.quad.neighborCellIndices[3]

    const solidZeroTwo =
      neighborZero !== null
      && neighborTwo !== null
      && cells[neighborZero].kind !== "water"
      && cells[neighborTwo].kind !== "water"
    const waterOneThree =
      (neighborOne === null || cells[neighborOne].kind === "water")
      && (neighborThree === null || cells[neighborThree].kind === "water")

    const solidOneThree =
      neighborOne !== null
      && neighborThree !== null
      && cells[neighborOne].kind !== "water"
      && cells[neighborThree].kind !== "water"
    const waterZeroTwo =
      (neighborZero === null || cells[neighborZero].kind === "water")
      && (neighborTwo === null || cells[neighborTwo].kind === "water")

    if (solidZeroTwo && waterOneThree) {
      bridges.push({
        cellIndex: cell.cellIndex,
        quad: cell.quad,
        edgePair: [0, 2],
        revealOrder: cell.revealOrder,
      })
      bridgeCountByIsland.set(islandKey, islandBridgeCount + 1)
    } else if (solidOneThree && waterZeroTwo) {
      bridges.push({
        cellIndex: cell.cellIndex,
        quad: cell.quad,
        edgePair: [1, 3],
        revealOrder: cell.revealOrder,
      })
      bridgeCountByIsland.set(islandKey, islandBridgeCount + 1)
    }
  }

  // Pass 5: Catenary clotheslines strung across courtyards & narrow canals
  const clotheslines: AlleyClothesline[] = []
  const usedPairs = new Set<string>()
  for (const cell of cells) {
    if (clotheslines.length >= totalClotheslineLimit) break
    if (cell.kind === "building") continue
    const islandKey = cell.islandYear ?? 0
    const islandLineCount = clotheslineCountByIsland.get(islandKey) ?? 0
    if (islandLineCount >= clotheslineLimitPerIsland) continue

    const pairs: [number, number][] = [
      [0, 2],
      [1, 3],
    ]
    for (const [edgeA, edgeB] of pairs) {
      const indexA = cell.quad.neighborCellIndices[edgeA]
      const indexB = cell.quad.neighborCellIndices[edgeB]
      if (indexA === null || indexB === null) continue
      const cellA = cells[indexA]
      const cellB = cells[indexB]
      if (cellA.kind !== "building" || cellB.kind !== "building") continue
      if (cellA.storyCount < 2 || cellB.storyCount < 2) continue
      const pairKey =
        indexA < indexB ? `${indexA}_${indexB}` : `${indexB}_${indexA}`
      if (usedPairs.has(pairKey)) continue
      usedPairs.add(pairKey)
      clotheslines.push({
        startPoint: cellA.quad.center,
        endPoint: cellB.quad.center,
        height:
          DECK_TOP_Y
          + Math.min(cellA.storyCount, cellB.storyCount, 2) * STORY_HEIGHT
          - 0.14,
        revealOrder: Math.max(cellA.revealOrder, cellB.revealOrder),
        seed: cell.seed,
      })
      clotheslineCountByIsland.set(islandKey, islandLineCount + 1)
      break
    }
  }

  // Pass 6: Moored pastel wooden rowboats in harbor water adjacent to piers/seawalls
  const boats: MooredBoat[] = []
  const usedWaterCells = new Set<number>()
  for (const cell of cells) {
    if (boats.length >= totalBoatLimit) break
    if (
      cell.kind !== "building"
      || !cell.hasPier
      || cell.pierEdgeIndex === null
    ) {
      continue
    }
    const islandKey = cell.islandYear ?? 0
    const islandBoatCount = boatCountByIsland.get(islandKey) ?? 0
    if (islandBoatCount >= boatLimitPerIsland) continue

    const waterNeighborIndex = cell.quad.neighborCellIndices[cell.pierEdgeIndex]
    if (
      waterNeighborIndex === null
      || usedWaterCells.has(waterNeighborIndex)
      || cells[waterNeighborIndex].kind !== "water"
    ) {
      continue
    }
    usedWaterCells.add(waterNeighborIndex)
    const waterCell = cells[waterNeighborIndex]
    const boatPalette = styleBoatColors[boats.length % styleBoatColors.length]
    const localRandom = createSeededRandom(cell.seed + 701)
    const angleToBuilding = Math.atan2(
      cell.quad.center.z - waterCell.quad.center.z,
      cell.quad.center.x - waterCell.quad.center.x,
    )
    boats.push({
      position: {
        x: waterCell.quad.center.x + (localRandom() - 0.5) * 0.28,
        z: waterCell.quad.center.z + (localRandom() - 0.5) * 0.28,
      },
      rotationY:
        -angleToBuilding + Math.PI * 0.5 + (localRandom() - 0.5) * 0.45,
      hullHex: boatPalette.hullHex,
      stripeHex: boatPalette.stripeHex,
      scale: 0.92 + localRandom() * 0.16,
      phase: localRandom() * Math.PI * 2,
      revealOrder: cell.revealOrder,
    })
    boatCountByIsland.set(islandKey, islandBoatCount + 1)
  }

  // Ensure each archipelago island gets at least one boat near calm exposed waterfront
  if (perIslandBudgets) {
    for (const cell of cells) {
      if (boats.length >= totalBoatLimit) break
      if (cell.kind !== "water" || usedWaterCells.has(cell.cellIndex)) continue
      const islandKey = cell.islandYear ?? 0
      if ((boatCountByIsland.get(islandKey) ?? 0) >= 1) continue
      const touchesSolid = cell.quad.neighborCellIndices.some(
        (neighborIndex) =>
          neighborIndex !== null && cells[neighborIndex].kind !== "water",
      )
      if (!touchesSolid) continue
      const edgeToOuterWater = cell.quad.neighborCellIndices.some(
        (neighborIndex) =>
          neighborIndex === null || cells[neighborIndex].kind === "water",
      )
      if (!edgeToOuterWater) continue
      usedWaterCells.add(cell.cellIndex)
      const boatPalette = styleBoatColors[boats.length % styleBoatColors.length]
      const localRandom = createSeededRandom(cell.seed + 911)
      boats.push({
        position: cell.quad.center,
        rotationY: localRandom() * Math.PI * 2,
        hullHex: boatPalette.hullHex,
        stripeHex: boatPalette.stripeHex,
        scale: 0.9 + localRandom() * 0.18,
        phase: localRandom() * Math.PI * 2,
        revealOrder: cell.revealOrder,
      })
      boatCountByIsland.set(
        islandKey,
        (boatCountByIsland.get(islandKey) ?? 0) + 1,
      )
    }
  } else if (boats.length < 5) {
    for (const cell of cells) {
      if (boats.length >= 6) break
      if (cell.kind !== "water" || usedWaterCells.has(cell.cellIndex)) continue
      const touchesSolid = cell.quad.neighborCellIndices.some(
        (neighborIndex) =>
          neighborIndex !== null && cells[neighborIndex].kind !== "water",
      )
      if (!touchesSolid) continue
      const edgeToOuterWater = cell.quad.neighborCellIndices.some(
        (neighborIndex) =>
          neighborIndex === null || cells[neighborIndex].kind === "water",
      )
      if (!edgeToOuterWater) continue
      usedWaterCells.add(cell.cellIndex)
      const boatPalette = styleBoatColors[boats.length % styleBoatColors.length]
      const localRandom = createSeededRandom(cell.seed + 911)
      boats.push({
        position: cell.quad.center,
        rotationY: localRandom() * Math.PI * 2,
        hullHex: boatPalette.hullHex,
        stripeHex: boatPalette.stripeHex,
        scale: 0.9 + localRandom() * 0.18,
        phase: localRandom() * Math.PI * 2,
        revealOrder: cell.revealOrder,
      })
    }
  }

  return {
    yearSelection,
    combineMode,
    buildingStyle,
    years,
    islands,
    totalContributions,
    grid,
    cells,
    bridges,
    clotheslines,
    boats,
    chimneyOutlets,
    weathervaneAnchors,
    boundsRadius: maxIslandRadius + 2.2,
    islandCenter,
    maxHeight,
  }
}

export function buildTownModel(
  yearContributions: YearContributions,
  buildingStyle: TownBuildingStyle = "coastal",
): TownModel {
  const stylePalette = resolvePaletteForStyle(buildingStyle)
  const gridSeed = 104729 + yearContributions.year * 7919
  const grid = generateTownGrid(gridSeed)
  const random = createSeededRandom(gridSeed * 3 + 17)

  const orderedDays = yearContributions.weeks
    .flatMap((week) => week.contributionDays)
    .sort((first, second) => first.date.localeCompare(second.date))

  const dayCount = orderedDays.length
  const selectedQuads = selectChronologicalIslandCells(grid, dayCount)
  const dayByCellIndex = new Map<number, ContributionDay>()
  const chronologicalRankByCellIndex = new Map<number, number>()

  for (let index = 0; index < selectedQuads.length; index++) {
    const quad = selectedQuads[index]
    const day = orderedDays[index]
    if (day) {
      dayByCellIndex.set(quad.cellIndex, day)
      chronologicalRankByCellIndex.set(
        quad.cellIndex,
        index / Math.max(1, selectedQuads.length - 1),
      )
    }
  }

  const positiveDailyCounts: number[] = []
  for (const day of orderedDays) {
    if (day.contributionCount > 0) {
      positiveDailyCounts.push(day.contributionCount)
    }
  }
  const intensityScale = assignGlobalIntensityLevels(positiveDailyCounts)

  const cells: TownCell[] = grid.cells.map((quad) => {
    const cellSeed = Math.floor(random() * 1_000_000)
    const cellRandom = createSeededRandom(cellSeed)
    const day = dayByCellIndex.get(quad.cellIndex) ?? null
    const period: TownCellPeriod | null = day
      ? {
          granularity: "day",
          date: day.date,
          contributionCount: day.contributionCount,
        }
      : null
    const townIntensityLevel = day
      ? intensityScale.resolveIntensity(day.contributionCount)
      : 0
    const storyCount = day
      ? resolveStoryCount(
          day.contributionCount,
          townIntensityLevel,
          intensityScale,
        )
      : 0
    const kind: CellKind = storyCount > 0 ? "building" : "water"

    const monthIndex = day ? parseMonthIndex(day.date) : 0
    const pair = MONTH_DISTRICT_PALETTES[monthIndex] ?? [0, 2]
    const paletteRoll = cellRandom()
    const paletteIndex =
      paletteRoll < 0.5
        ? pair[0]
        : paletteRoll < 0.84
          ? pair[1]
          : Math.floor(cellRandom() * stylePalette.length)
    const palette = stylePalette[paletteIndex] ?? stylePalette[0]
    const roofStyle = resolveRoofStyle(storyCount, cellRandom)

    const edgeLengthZero = computeEdgeLength(quad.corners, 0)
    const edgeLengthOne = computeEdgeLength(quad.corners, 1)
    const roofAxis: 0 | 1 = edgeLengthZero >= edgeLengthOne ? 0 : 1

    const chronologicalProgress =
      chronologicalRankByCellIndex.get(quad.cellIndex) ?? 0
    const radialNormalized = Math.min(
      1,
      quad.radiusFromCenter / grid.boundsRadius,
    )
    const revealOrder = Math.min(
      1,
      Math.max(
        0,
        radialNormalized * 0.52
          + chronologicalProgress * 0.42
          + cellRandom() * 0.06,
      ),
    )

    return {
      cellIndex: quad.cellIndex,
      quad,
      day,
      period,
      islandYear: yearContributions.year,
      kind,
      storyCount,
      roofStyle,
      palette,
      colorVariation: (cellRandom() - 0.5) * 0.08,
      revealOrder,
      exposedWaterEdges: [false, false, false, false],
      matchingNeighborHeights: [false, false, false, false],
      stepDownEdges: [false, false, false, false],
      neighborStoryCounts: [0, 0, 0, 0],
      hasChimney: false,
      hasDormer: false,
      hasAwning: false,
      awningEdgeIndex: null,
      hasStreetLamp: false,
      streetLampEdgeIndex: null,
      hasPier: false,
      pierEdgeIndex: null,
      courtyardFeature: "plaza",
      buildingLabel: resolveBuildingLabel(
        kind,
        storyCount,
        roofStyle,
        "plaza",
        buildingStyle,
      ),
      roofAxis,
      domeUseCopper: cellRandom() < 0.62,
      seed: cellSeed,
    }
  })

  promoteCourtyards(cells, buildingStyle)

  const islandContributionsByYear = new Map<number, number>([
    [yearContributions.year, yearContributions.totalContributions],
  ])

  return populateTownDetailsAndBuildModel({
    yearSelection: yearContributions.year,
    combineMode: null,
    buildingStyle,
    years: [yearContributions.year],
    totalContributions: yearContributions.totalContributions,
    grid,
    cells,
    islandContributionsByYear,
    perIslandBudgets: false,
  })
}

function aggregateYearIntoWeeks(
  yearContributions: YearContributions,
): WeeklyAggregation[] {
  const entries: WeeklyAggregation[] = []

  for (const week of yearContributions.weeks) {
    if (week.contributionDays.length === 0) continue
    const sortedDays = [...week.contributionDays].sort((first, second) =>
      first.date.localeCompare(second.date),
    )
    let contributionCount = 0
    let activeDayCount = 0
    for (const day of sortedDays) {
      contributionCount += day.contributionCount
      if (day.contributionCount > 0) {
        activeDayCount += 1
      }
    }
    entries.push({
      year: yearContributions.year,
      startDate: sortedDays[0].date,
      endDate: sortedDays[sortedDays.length - 1].date,
      contributionCount,
      activeDayCount,
      intensityLevel: 0,
    })
  }

  entries.sort((first, second) =>
    first.startDate.localeCompare(second.startDate),
  )
  return entries
}

function computePercentileValue(
  sortedValues: number[],
  percentile: number,
): number {
  if (sortedValues.length === 0) return 0
  const index = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.floor((sortedValues.length - 1) * percentile)),
  )
  return sortedValues[index]
}

function placeArchipelagoIslands(radii: number[]): Point2D[] {
  const count = radii.length
  if (count === 0) return []
  if (count === 1) return [{ x: 0, z: 0 }]

  const placements: Point2D[] = []

  if (count === 2) {
    const distance = radii[0] + radii[1] + ARCHIPELAGO_CHANNEL_GAP
    const angle = 0.42
    placements.push({
      x: -Math.cos(angle) * distance * 0.5,
      z: -Math.sin(angle) * distance * 0.5,
    })
    placements.push({
      x: Math.cos(angle) * distance * 0.5,
      z: Math.sin(angle) * distance * 0.5,
    })
    return placements
  }

  placements.push({ x: 0, z: 0 })

  for (let islandIndex = 1; islandIndex < count; islandIndex++) {
    const currentRadius = radii[islandIndex]
    const baseAngle = 0.45 + islandIndex * GOLDEN_ANGLE
    let bestPosition: Point2D = { x: 0, z: 0 }
    let bestScore = Number.POSITIVE_INFINITY

    const candidateCount = 24
    for (
      let candidateIndex = 0;
      candidateIndex < candidateCount;
      candidateIndex++
    ) {
      const candidateAngle =
        baseAngle + (candidateIndex / candidateCount) * Math.PI * 2
      const directionX = Math.cos(candidateAngle)
      const directionZ = Math.sin(candidateAngle)

      // Compute exact minimum radial distance along this ray without colliding with any placed island
      let minimumDistance = 0
      for (
        let placedIndex = 0;
        placedIndex < placements.length;
        placedIndex++
      ) {
        const placed = placements[placedIndex]
        const requiredSeparation =
          currentRadius + radii[placedIndex] + ARCHIPELAGO_CHANNEL_GAP
        const projection = placed.x * directionX + placed.z * directionZ
        const perpSquared =
          placed.x * placed.x + placed.z * placed.z - projection * projection
        const sepSquared = requiredSeparation * requiredSeparation
        if (perpSquared < sepSquared) {
          const hitDistance =
            projection + Math.sqrt(Math.max(0, sepSquared - perpSquared))
          if (hitDistance > minimumDistance) {
            minimumDistance = hitDistance
          }
        }
      }

      // Slight preference toward the golden-angle ray to keep the spiral organic
      const angleDifference = Math.abs(
        Math.atan2(
          Math.sin(candidateAngle - baseAngle),
          Math.cos(candidateAngle - baseAngle),
        ),
      )
      const score = minimumDistance + angleDifference * 0.35
      if (score < bestScore) {
        bestScore = score
        bestPosition = {
          x: directionX * minimumDistance,
          z: directionZ * minimumDistance,
        }
      }
    }

    placements.push(bestPosition)
  }

  // Center the bounding box of all island circles at (0, 0) so SDF water frames symmetrically
  let minX = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let minZ = Number.POSITIVE_INFINITY
  let maxZ = Number.NEGATIVE_INFINITY
  for (let index = 0; index < count; index++) {
    const position = placements[index]
    const radius = radii[index]
    if (position.x - radius < minX) minX = position.x - radius
    if (position.x + radius > maxX) maxX = position.x + radius
    if (position.z - radius < minZ) minZ = position.z - radius
    if (position.z + radius > maxZ) maxZ = position.z + radius
  }
  const shiftX = -(minX + maxX) * 0.5
  const shiftZ = -(minZ + maxZ) * 0.5

  return placements.map((position) => ({
    x: position.x + shiftX,
    z: position.z + shiftZ,
  }))
}

export function buildArchipelagoTownModel(
  yearsContributions: YearContributions[],
  buildingStyle: TownBuildingStyle = "coastal",
): TownModel {
  const stylePalette = resolvePaletteForStyle(buildingStyle)
  const sortedYearsData = [...yearsContributions].sort(
    (first, second) => first.year - second.year,
  )
  const allYearNumbers = sortedYearsData.map((entry) => entry.year)

  if (sortedYearsData.length === 1) {
    return buildTownModel(sortedYearsData[0], buildingStyle)
  }

  const activeYearsData = sortedYearsData.filter(
    (entry) => entry.totalContributions > 0,
  )
  const totalContributions = sortedYearsData.reduce(
    (sum, entry) => sum + entry.totalContributions,
    0,
  )

  if (activeYearsData.length === 0) {
    return {
      yearSelection: "all",
      combineMode: "archipelago",
      buildingStyle,
      years: allYearNumbers,
      islands: [],
      totalContributions,
      grid: { vertices: [], cells: [], boundsRadius: 8 },
      cells: [],
      bridges: [],
      clotheslines: [],
      boats: [],
      chimneyOutlets: [],
      weathervaneAnchors: [],
      boundsRadius: 8,
      islandCenter: { x: 0, z: 0 },
      maxHeight: DECK_TOP_Y + 2,
    }
  }

  // Step 1: Aggregate every active year into chronological weekly entries
  const weeklyEntriesByYear = new Map<number, WeeklyAggregation[]>()
  const positiveWeeklyCounts: number[] = []

  for (const yearData of activeYearsData) {
    const weeklyEntries = aggregateYearIntoWeeks(yearData)
    weeklyEntriesByYear.set(yearData.year, weeklyEntries)
    for (const entry of weeklyEntries) {
      if (entry.contributionCount > 0) {
        positiveWeeklyCounts.push(entry.contributionCount)
      }
    }
  }

  // Step 2: Global cross-year 6-level percentile intensity thresholds
  const intensityScale = assignGlobalIntensityLevels(positiveWeeklyCounts)

  for (const weeklyEntries of weeklyEntriesByYear.values()) {
    for (const entry of weeklyEntries) {
      entry.intensityLevel = intensityScale.resolveIntensity(
        entry.contributionCount,
      )
    }
  }

  // Step 3: Generate each year's local relaxed mini-island
  type LocalIsland = {
    year: number
    totalContributions: number
    grid: TownGrid
    cells: TownCell[]
    localCenter: Point2D
    solidRadius: number
  }

  const localIslands: LocalIsland[] = activeYearsData.map(
    (yearData, islandIndex) => {
      const year = yearData.year
      const islandSeed = 104729 + year * 7919
      const islandGrid = generateTownGrid(
        islandSeed,
        ARCHIPELAGO_HEX_RING_COUNT,
      )
      const random = createSeededRandom(islandSeed * 3 + 17)
      const weeklyEntries = weeklyEntriesByYear.get(year) ?? []
      const selectedQuads = selectChronologicalIslandCells(
        islandGrid,
        weeklyEntries.length,
        {
          bandWidth: 1.35,
          lobePhaseOffset: (year % 17) * 0.73,
        },
      )

      const weekByCellIndex = new Map<number, WeeklyAggregation>()
      const chronologicalRankByCellIndex = new Map<number, number>()
      for (let index = 0; index < selectedQuads.length; index++) {
        const quad = selectedQuads[index]
        const weekEntry = weeklyEntries[index]
        if (weekEntry) {
          weekByCellIndex.set(quad.cellIndex, weekEntry)
          chronologicalRankByCellIndex.set(
            quad.cellIndex,
            index / Math.max(1, selectedQuads.length - 1),
          )
        }
      }

      const islandPalettePair = YEAR_ISLAND_PALETTES[
        islandIndex % YEAR_ISLAND_PALETTES.length
      ] ?? [0, 2]

      const cells: TownCell[] = islandGrid.cells.map((quad) => {
        const cellSeed = Math.floor(random() * 1_000_000)
        const cellRandom = createSeededRandom(cellSeed)
        const weekEntry = weekByCellIndex.get(quad.cellIndex) ?? null
        const period: TownCellPeriod | null = weekEntry
          ? {
              granularity: "week",
              year: weekEntry.year,
              startDate: weekEntry.startDate,
              endDate: weekEntry.endDate,
              contributionCount: weekEntry.contributionCount,
              activeDayCount: weekEntry.activeDayCount,
            }
          : null
        const storyCount = weekEntry
          ? resolveStoryCount(
              weekEntry.contributionCount,
              weekEntry.intensityLevel,
              intensityScale,
            )
          : 0
        const kind: CellKind = storyCount > 0 ? "building" : "water"

        const paletteRoll = cellRandom()
        const paletteIndex =
          paletteRoll < 0.5
            ? islandPalettePair[0]
            : paletteRoll < 0.84
              ? islandPalettePair[1]
              : Math.floor(cellRandom() * stylePalette.length)
        const palette = stylePalette[paletteIndex] ?? stylePalette[0]
        const roofStyle = resolveRoofStyle(storyCount, cellRandom)

        const edgeLengthZero = computeEdgeLength(quad.corners, 0)
        const edgeLengthOne = computeEdgeLength(quad.corners, 1)
        const roofAxis: 0 | 1 = edgeLengthZero >= edgeLengthOne ? 0 : 1

        const chronologicalProgress =
          chronologicalRankByCellIndex.get(quad.cellIndex) ?? 0
        const radialNormalized = Math.min(
          1,
          quad.radiusFromCenter / Math.max(0.01, islandGrid.boundsRadius),
        )
        const localReveal = Math.min(
          1,
          Math.max(
            0,
            radialNormalized * 0.52
              + chronologicalProgress * 0.42
              + cellRandom() * 0.06,
          ),
        )
        const islandProgress =
          islandIndex / Math.max(1, activeYearsData.length - 1)
        const revealOrder = Math.min(
          1,
          Math.max(
            0,
            islandProgress * 0.6 + localReveal * 0.36 + cellRandom() * 0.04,
          ),
        )

        return {
          cellIndex: quad.cellIndex,
          quad,
          day: null,
          period,
          islandYear: year,
          kind,
          storyCount,
          roofStyle,
          palette,
          colorVariation: (cellRandom() - 0.5) * 0.08,
          revealOrder,
          exposedWaterEdges: [false, false, false, false],
          matchingNeighborHeights: [false, false, false, false],
          stepDownEdges: [false, false, false, false],
          neighborStoryCounts: [0, 0, 0, 0],
          hasChimney: false,
          hasDormer: false,
          hasAwning: false,
          awningEdgeIndex: null,
          hasStreetLamp: false,
          streetLampEdgeIndex: null,
          hasPier: false,
          pierEdgeIndex: null,
          courtyardFeature: "plaza",
          buildingLabel: resolveBuildingLabel(
            kind,
            storyCount,
            roofStyle,
            "plaza",
            buildingStyle,
          ),
          roofAxis,
          domeUseCopper: cellRandom() < 0.62,
          seed: cellSeed,
        }
      })

      promoteCourtyards(cells, buildingStyle)

      let sumX = 0
      let sumZ = 0
      let solidCount = 0
      for (const cell of cells) {
        if (cell.kind === "water") continue
        sumX += cell.quad.center.x
        sumZ += cell.quad.center.z
        solidCount += 1
      }
      const localCenter: Point2D =
        solidCount > 0
          ? { x: sumX / solidCount, z: sumZ / solidCount }
          : { x: 0, z: 0 }

      let solidRadius = 2.2
      for (const cell of cells) {
        if (cell.kind === "water") continue
        for (const corner of cell.quad.corners) {
          const distance = Math.hypot(
            corner.x - localCenter.x,
            corner.z - localCenter.z,
          )
          if (distance > solidRadius) solidRadius = distance
        }
      }

      return {
        year,
        totalContributions: yearData.totalContributions,
        grid: islandGrid,
        cells,
        localCenter,
        solidRadius,
      }
    },
  )

  // Step 4: Place mini-islands with non-overlapping open-water channels
  const placedCenters = placeArchipelagoIslands(
    localIslands.map((island) => island.solidRadius),
  )

  // Step 5: Merge vertices and cells with strict offset invariants
  const mergedVertices: Point2D[] = []
  const mergedQuads: QuadCell[] = []
  const mergedCells: TownCell[] = []
  const islandContributionsByYear = new Map<number, number>()
  let maxMergedBoundsRadius = 4

  for (let islandIndex = 0; islandIndex < localIslands.length; islandIndex++) {
    const localIsland = localIslands[islandIndex]
    const targetCenter = placedCenters[islandIndex]
    const translateX = targetCenter.x - localIsland.localCenter.x
    const translateZ = targetCenter.z - localIsland.localCenter.z
    const vertexOffset = mergedVertices.length
    const cellOffset = mergedCells.length

    islandContributionsByYear.set(
      localIsland.year,
      localIsland.totalContributions,
    )

    for (const vertex of localIsland.grid.vertices) {
      const shiftedX = vertex.x + translateX
      const shiftedZ = vertex.z + translateZ
      mergedVertices.push({ x: shiftedX, z: shiftedZ })
      const radius = Math.hypot(shiftedX, shiftedZ)
      if (radius > maxMergedBoundsRadius) maxMergedBoundsRadius = radius
    }

    for (const localCell of localIsland.cells) {
      const localQuad = localCell.quad
      const remappedCornerIndices: [number, number, number, number] = [
        localQuad.cornerIndices[0] + vertexOffset,
        localQuad.cornerIndices[1] + vertexOffset,
        localQuad.cornerIndices[2] + vertexOffset,
        localQuad.cornerIndices[3] + vertexOffset,
      ]
      const remappedCorners: [Point2D, Point2D, Point2D, Point2D] = [
        mergedVertices[remappedCornerIndices[0]],
        mergedVertices[remappedCornerIndices[1]],
        mergedVertices[remappedCornerIndices[2]],
        mergedVertices[remappedCornerIndices[3]],
      ]
      const remappedCenter: Point2D = {
        x: localQuad.center.x + translateX,
        z: localQuad.center.z + translateZ,
      }
      const remappedNeighbors: [
        number | null,
        number | null,
        number | null,
        number | null,
      ] = [
        localQuad.neighborCellIndices[0] !== null
          ? localQuad.neighborCellIndices[0] + cellOffset
          : null,
        localQuad.neighborCellIndices[1] !== null
          ? localQuad.neighborCellIndices[1] + cellOffset
          : null,
        localQuad.neighborCellIndices[2] !== null
          ? localQuad.neighborCellIndices[2] + cellOffset
          : null,
        localQuad.neighborCellIndices[3] !== null
          ? localQuad.neighborCellIndices[3] + cellOffset
          : null,
      ]
      const remappedCellIndex = localCell.cellIndex + cellOffset
      const remappedQuad: QuadCell = {
        cellIndex: remappedCellIndex,
        cornerIndices: remappedCornerIndices,
        corners: remappedCorners,
        center: remappedCenter,
        neighborCellIndices: remappedNeighbors,
        radiusFromCenter: Math.hypot(remappedCenter.x, remappedCenter.z),
        angleFromCenter: Math.atan2(remappedCenter.z, remappedCenter.x),
      }
      mergedQuads.push(remappedQuad)
      mergedCells.push({
        ...localCell,
        cellIndex: remappedCellIndex,
        quad: remappedQuad,
      })
    }
  }

  const mergedGrid: TownGrid = {
    vertices: mergedVertices,
    cells: mergedQuads,
    boundsRadius: maxMergedBoundsRadius,
  }

  return populateTownDetailsAndBuildModel({
    yearSelection: "all",
    combineMode: "archipelago",
    buildingStyle,
    years: localIslands.map((island) => island.year),
    totalContributions,
    grid: mergedGrid,
    cells: mergedCells,
    islandContributionsByYear,
    perIslandBudgets: true,
  })
}

function createEmptyCombinedModel(
  combineMode: AllYearsCombineMode,
  years: number[],
  totalContributions: number,
  buildingStyle: TownBuildingStyle,
): TownModel {
  return {
    yearSelection: "all",
    combineMode,
    buildingStyle,
    years,
    islands: [],
    totalContributions,
    grid: { vertices: [], cells: [], boundsRadius: 8 },
    cells: [],
    bridges: [],
    clotheslines: [],
    boats: [],
    chimneyOutlets: [],
    weathervaneAnchors: [],
    boundsRadius: 8,
    islandCenter: { x: 0, z: 0 },
    maxHeight: DECK_TOP_Y + 2,
  }
}

function trimOuterInactiveYears(
  sortedYears: YearContributions[],
): YearContributions[] {
  const firstActiveIndex = sortedYears.findIndex(
    (entry) => entry.totalContributions > 0,
  )
  if (firstActiveIndex === -1) return []
  let lastActiveIndex = firstActiveIndex
  for (let index = sortedYears.length - 1; index > firstActiveIndex; index--) {
    if (sortedYears[index].totalContributions > 0) {
      lastActiveIndex = index
      break
    }
  }
  return sortedYears.slice(firstActiveIndex, lastActiveIndex + 1)
}

function assignGlobalIntensityLevels(positiveValues: number[]): IntensityScale {
  const sorted = [...positiveValues].sort((first, second) => first - second)
  const thresholdLevelOne = computePercentileValue(sorted, 0.25)
  const thresholdLevelTwo = computePercentileValue(sorted, 0.5)
  const thresholdLevelThree = computePercentileValue(sorted, 0.72)
  const thresholdLevelFour = computePercentileValue(sorted, 0.88)
  const thresholdLevelFive = computePercentileValue(sorted, 0.97)
  const maximumValue = sorted[sorted.length - 1] ?? 0
  return {
    thresholdLevelOne,
    thresholdLevelTwo,
    thresholdLevelThree,
    thresholdLevelFour,
    thresholdLevelFive,
    maximumValue,
    resolveIntensity: (contributionCount: number) => {
      if (contributionCount <= 0) return 0
      if (contributionCount <= thresholdLevelOne) return 1
      if (contributionCount <= thresholdLevelTwo) return 2
      if (contributionCount <= thresholdLevelThree) return 3
      if (contributionCount <= thresholdLevelFour) return 4
      if (contributionCount <= thresholdLevelFive) return 5
      return 6
    },
  }
}

export function buildRingsTownModel(
  yearsContributions: YearContributions[],
  buildingStyle: TownBuildingStyle = "coastal",
): TownModel {
  const stylePalette = resolvePaletteForStyle(buildingStyle)
  const sortedYearsData = [...yearsContributions].sort(
    (first, second) => first.year - second.year,
  )
  if (sortedYearsData.length === 1) {
    return buildTownModel(sortedYearsData[0], buildingStyle)
  }

  const allYearNumbers = sortedYearsData.map((entry) => entry.year)
  const totalContributions = sortedYearsData.reduce(
    (sum, entry) => sum + entry.totalContributions,
    0,
  )
  const trimmedYears = trimOuterInactiveYears(sortedYearsData)
  if (trimmedYears.length === 0) {
    return createEmptyCombinedModel(
      "rings",
      allYearNumbers,
      totalContributions,
      buildingStyle,
    )
  }

  type RingWeeklyEntry = WeeklyAggregation & { yearIndex: number }
  const allWeeklyEntries: RingWeeklyEntry[] = []
  const positiveWeeklyCounts: number[] = []
  const islandContributionsByYear = new Map<number, number>()

  for (let yearIndex = 0; yearIndex < trimmedYears.length; yearIndex++) {
    const yearData = trimmedYears[yearIndex]
    islandContributionsByYear.set(yearData.year, yearData.totalContributions)
    const weeklyEntries = aggregateYearIntoWeeks(yearData)
    for (const entry of weeklyEntries) {
      allWeeklyEntries.push({ ...entry, yearIndex })
      if (entry.contributionCount > 0) {
        positiveWeeklyCounts.push(entry.contributionCount)
      }
    }
  }

  const intensityScale = assignGlobalIntensityLevels(positiveWeeklyCounts)
  for (const entry of allWeeklyEntries) {
    entry.intensityLevel = intensityScale.resolveIntensity(
      entry.contributionCount,
    )
  }

  const firstYear = trimmedYears[0].year
  const lastYear = trimmedYears[trimmedYears.length - 1].year
  const gridSeed = 104729 + firstYear * 7919 + lastYear * 131
  const hexRingCount = computeHexRingCountForCells(
    allWeeklyEntries.length,
    4,
    11,
  )
  const grid = generateTownGrid(gridSeed, hexRingCount)
  const random = createSeededRandom(gridSeed * 3 + 29)
  const selectedQuads = selectChronologicalIslandCells(
    grid,
    allWeeklyEntries.length,
    { bandWidth: 1.55 },
  )

  const weekByCellIndex = new Map<number, RingWeeklyEntry>()
  const chronologicalRankByCellIndex = new Map<number, number>()
  for (let index = 0; index < selectedQuads.length; index++) {
    const quad = selectedQuads[index]
    const weekEntry = allWeeklyEntries[index]
    if (weekEntry) {
      weekByCellIndex.set(quad.cellIndex, weekEntry)
      chronologicalRankByCellIndex.set(
        quad.cellIndex,
        index / Math.max(1, selectedQuads.length - 1),
      )
    }
  }

  const cells: TownCell[] = grid.cells.map((quad) => {
    const cellSeed = Math.floor(random() * 1_000_000)
    const cellRandom = createSeededRandom(cellSeed)
    const weekEntry = weekByCellIndex.get(quad.cellIndex) ?? null
    const period: TownCellPeriod | null = weekEntry
      ? {
          granularity: "week",
          year: weekEntry.year,
          startDate: weekEntry.startDate,
          endDate: weekEntry.endDate,
          contributionCount: weekEntry.contributionCount,
          activeDayCount: weekEntry.activeDayCount,
        }
      : null
    const storyCount = weekEntry
      ? resolveStoryCount(
          weekEntry.contributionCount,
          weekEntry.intensityLevel,
          intensityScale,
        )
      : 0
    const kind: CellKind = storyCount > 0 ? "building" : "water"

    const pair = weekEntry
      ? (YEAR_ISLAND_PALETTES[
          weekEntry.yearIndex % YEAR_ISLAND_PALETTES.length
        ] ?? [0, 2])
      : [0, 2]
    const paletteRoll = cellRandom()
    const paletteIndex =
      paletteRoll < 0.5
        ? pair[0]
        : paletteRoll < 0.84
          ? pair[1]
          : Math.floor(cellRandom() * stylePalette.length)
    const palette = stylePalette[paletteIndex] ?? stylePalette[0]
    const roofStyle = resolveRoofStyle(storyCount, cellRandom)

    const edgeLengthZero = computeEdgeLength(quad.corners, 0)
    const edgeLengthOne = computeEdgeLength(quad.corners, 1)
    const roofAxis: 0 | 1 = edgeLengthZero >= edgeLengthOne ? 0 : 1

    const chronologicalProgress =
      chronologicalRankByCellIndex.get(quad.cellIndex) ?? 0
    const radialNormalized = Math.min(
      1,
      quad.radiusFromCenter / Math.max(0.01, grid.boundsRadius),
    )
    const revealOrder = Math.min(
      1,
      Math.max(
        0,
        radialNormalized * 0.52
          + chronologicalProgress * 0.42
          + cellRandom() * 0.06,
      ),
    )

    return {
      cellIndex: quad.cellIndex,
      quad,
      day: null,
      period,
      islandYear: weekEntry?.year ?? null,
      kind,
      storyCount,
      roofStyle,
      palette,
      colorVariation: (cellRandom() - 0.5) * 0.08,
      revealOrder,
      exposedWaterEdges: [false, false, false, false],
      matchingNeighborHeights: [false, false, false, false],
      stepDownEdges: [false, false, false, false],
      neighborStoryCounts: [0, 0, 0, 0],
      hasChimney: false,
      hasDormer: false,
      hasAwning: false,
      awningEdgeIndex: null,
      hasStreetLamp: false,
      streetLampEdgeIndex: null,
      hasPier: false,
      pierEdgeIndex: null,
      courtyardFeature: "plaza",
      buildingLabel: resolveBuildingLabel(
        kind,
        storyCount,
        roofStyle,
        "plaza",
        buildingStyle,
      ),
      roofAxis,
      domeUseCopper: cellRandom() < 0.62,
      seed: cellSeed,
    }
  })

  promoteCourtyards(cells, buildingStyle)

  return populateTownDetailsAndBuildModel({
    yearSelection: "all",
    combineMode: "rings",
    buildingStyle,
    years: trimmedYears.map((entry) => entry.year),
    totalContributions,
    grid,
    cells,
    islandContributionsByYear,
    perIslandBudgets: false,
  })
}

export function buildAlmanacTownModel(
  yearsContributions: YearContributions[],
  buildingStyle: TownBuildingStyle = "coastal",
): TownModel {
  const stylePalette = resolvePaletteForStyle(buildingStyle)
  const sortedYearsData = [...yearsContributions].sort(
    (first, second) => first.year - second.year,
  )
  if (sortedYearsData.length === 1) {
    return buildTownModel(sortedYearsData[0], buildingStyle)
  }

  const allYearNumbers = sortedYearsData.map((entry) => entry.year)
  const totalContributions = sortedYearsData.reduce(
    (sum, entry) => sum + entry.totalContributions,
    0,
  )
  if (totalContributions === 0 || sortedYearsData.length === 0) {
    return createEmptyCombinedModel(
      "almanac",
      allYearNumbers,
      totalContributions,
      buildingStyle,
    )
  }

  type FoldedCalendarDay = {
    monthDay: string
    contributionCount: number
    activeYearCount: number
    peakYear: number | null
    peakCount: number
    intensityLevel: number
  }

  const startYear = sortedYearsData[0].year
  const endYear = sortedYearsData[sortedYearsData.length - 1].year
  const foldedByMonthDay = new Map<string, FoldedCalendarDay>()
  const islandContributionsByYear = new Map<number, number>()

  for (const yearData of sortedYearsData) {
    islandContributionsByYear.set(yearData.year, yearData.totalContributions)
    for (const week of yearData.weeks) {
      for (const day of week.contributionDays) {
        const monthDay = day.date.slice(5, 10)
        if (!/^\d{2}-\d{2}$/.test(monthDay)) continue
        let entry = foldedByMonthDay.get(monthDay)
        if (!entry) {
          entry = {
            monthDay,
            contributionCount: 0,
            activeYearCount: 0,
            peakYear: null,
            peakCount: 0,
            intensityLevel: 0,
          }
          foldedByMonthDay.set(monthDay, entry)
        }
        entry.contributionCount += day.contributionCount
        if (day.contributionCount > 0) {
          entry.activeYearCount += 1
          if (day.contributionCount > entry.peakCount) {
            entry.peakCount = day.contributionCount
            entry.peakYear = yearData.year
          }
        }
      }
    }
  }

  const foldedEntries = Array.from(foldedByMonthDay.values()).sort(
    (first, second) => first.monthDay.localeCompare(second.monthDay),
  )
  const positiveTotals = foldedEntries
    .map((entry) => entry.contributionCount)
    .filter((count) => count > 0)
  const intensityScale = assignGlobalIntensityLevels(positiveTotals)
  for (const entry of foldedEntries) {
    entry.intensityLevel = intensityScale.resolveIntensity(
      entry.contributionCount,
    )
  }

  const gridSeed = 104729 + startYear * 3571 + endYear * 997
  const grid = generateTownGrid(gridSeed)
  const random = createSeededRandom(gridSeed * 3 + 41)
  const selectedQuads = selectChronologicalIslandCells(
    grid,
    foldedEntries.length,
  )

  const entryByCellIndex = new Map<number, FoldedCalendarDay>()
  const chronologicalRankByCellIndex = new Map<number, number>()
  for (let index = 0; index < selectedQuads.length; index++) {
    const quad = selectedQuads[index]
    const entry = foldedEntries[index]
    if (entry) {
      entryByCellIndex.set(quad.cellIndex, entry)
      chronologicalRankByCellIndex.set(
        quad.cellIndex,
        index / Math.max(1, selectedQuads.length - 1),
      )
    }
  }

  const cells: TownCell[] = grid.cells.map((quad) => {
    const cellSeed = Math.floor(random() * 1_000_000)
    const cellRandom = createSeededRandom(cellSeed)
    const entry = entryByCellIndex.get(quad.cellIndex) ?? null
    const period: TownCellPeriod | null = entry
      ? {
          granularity: "calendar-day",
          monthDay: entry.monthDay,
          contributionCount: entry.contributionCount,
          activeYearCount: entry.activeYearCount,
          peakYear: entry.peakYear,
          peakCount: entry.peakCount,
          startYear,
          endYear,
        }
      : null
    const storyCount = entry
      ? resolveStoryCount(
          entry.contributionCount,
          entry.intensityLevel,
          intensityScale,
        )
      : 0
    const kind: CellKind = storyCount > 0 ? "building" : "water"

    const monthPart = entry ? Number(entry.monthDay.slice(0, 2)) : 1
    const monthIndex =
      Number.isFinite(monthPart) && monthPart >= 1 && monthPart <= 12
        ? monthPart - 1
        : 0
    const pair = MONTH_DISTRICT_PALETTES[monthIndex] ?? [0, 2]
    const paletteRoll = cellRandom()
    const paletteIndex =
      paletteRoll < 0.5
        ? pair[0]
        : paletteRoll < 0.84
          ? pair[1]
          : Math.floor(cellRandom() * stylePalette.length)
    const palette = stylePalette[paletteIndex] ?? stylePalette[0]
    const roofStyle = resolveRoofStyle(storyCount, cellRandom)

    const edgeLengthZero = computeEdgeLength(quad.corners, 0)
    const edgeLengthOne = computeEdgeLength(quad.corners, 1)
    const roofAxis: 0 | 1 = edgeLengthZero >= edgeLengthOne ? 0 : 1

    const chronologicalProgress =
      chronologicalRankByCellIndex.get(quad.cellIndex) ?? 0
    const radialNormalized = Math.min(
      1,
      quad.radiusFromCenter / Math.max(0.01, grid.boundsRadius),
    )
    const revealOrder = Math.min(
      1,
      Math.max(
        0,
        radialNormalized * 0.52
          + chronologicalProgress * 0.42
          + cellRandom() * 0.06,
      ),
    )

    return {
      cellIndex: quad.cellIndex,
      quad,
      day: null,
      period,
      islandYear: entry?.peakYear ?? null,
      kind,
      storyCount,
      roofStyle,
      palette,
      colorVariation: (cellRandom() - 0.5) * 0.08,
      revealOrder,
      exposedWaterEdges: [false, false, false, false],
      matchingNeighborHeights: [false, false, false, false],
      stepDownEdges: [false, false, false, false],
      neighborStoryCounts: [0, 0, 0, 0],
      hasChimney: false,
      hasDormer: false,
      hasAwning: false,
      awningEdgeIndex: null,
      hasStreetLamp: false,
      streetLampEdgeIndex: null,
      hasPier: false,
      pierEdgeIndex: null,
      courtyardFeature: "plaza",
      buildingLabel: resolveBuildingLabel(
        kind,
        storyCount,
        roofStyle,
        "plaza",
        buildingStyle,
      ),
      roofAxis,
      domeUseCopper: cellRandom() < 0.62,
      seed: cellSeed,
    }
  })

  promoteCourtyards(cells, buildingStyle)

  return populateTownDetailsAndBuildModel({
    yearSelection: "all",
    combineMode: "almanac",
    buildingStyle,
    years: allYearNumbers,
    totalContributions,
    grid,
    cells,
    islandContributionsByYear,
    perIslandBudgets: false,
  })
}

export function buildMetropolisTownModel(
  yearsContributions: YearContributions[],
  buildingStyle: TownBuildingStyle = "coastal",
): TownModel {
  const stylePalette = resolvePaletteForStyle(buildingStyle)
  const sortedYearsData = [...yearsContributions].sort(
    (first, second) => first.year - second.year,
  )
  if (sortedYearsData.length === 1) {
    return buildTownModel(sortedYearsData[0], buildingStyle)
  }

  const allYearNumbers = sortedYearsData.map((entry) => entry.year)
  const totalContributions = sortedYearsData.reduce(
    (sum, entry) => sum + entry.totalContributions,
    0,
  )
  const trimmedYears = trimOuterInactiveYears(sortedYearsData)
  if (trimmedYears.length === 0) {
    return createEmptyCombinedModel(
      "metropolis",
      allYearNumbers,
      totalContributions,
      buildingStyle,
    )
  }

  type MetropolisDay = {
    day: ContributionDay
    year: number
    yearIndex: number
    intensityLevel: number
  }
  const orderedDays: MetropolisDay[] = []
  const positiveDailyCounts: number[] = []
  const islandContributionsByYear = new Map<number, number>()

  for (let yearIndex = 0; yearIndex < trimmedYears.length; yearIndex++) {
    const yearData = trimmedYears[yearIndex]
    islandContributionsByYear.set(yearData.year, yearData.totalContributions)
    const yearDays = yearData.weeks
      .flatMap((week) => week.contributionDays)
      .sort((first, second) => first.date.localeCompare(second.date))
    for (const day of yearDays) {
      orderedDays.push({
        day,
        year: yearData.year,
        yearIndex,
        intensityLevel: 0,
      })
      if (day.contributionCount > 0) {
        positiveDailyCounts.push(day.contributionCount)
      }
    }
  }

  const intensityScale = assignGlobalIntensityLevels(positiveDailyCounts)
  for (const entry of orderedDays) {
    entry.intensityLevel = intensityScale.resolveIntensity(
      entry.day.contributionCount,
    )
  }

  const firstYear = trimmedYears[0].year
  const lastYear = trimmedYears[trimmedYears.length - 1].year
  const gridSeed = 104729 + firstYear * 5381 + lastYear * 313
  const hexRingCount = computeHexRingCountForCells(orderedDays.length, 6, 26)
  const grid = generateTownGrid(gridSeed, hexRingCount)
  const random = createSeededRandom(gridSeed * 3 + 53)
  const selectedQuads = selectChronologicalIslandCells(
    grid,
    orderedDays.length,
    { bandWidth: 1.8 },
  )

  const dayEntryByCellIndex = new Map<number, MetropolisDay>()
  const chronologicalRankByCellIndex = new Map<number, number>()
  for (let index = 0; index < selectedQuads.length; index++) {
    const quad = selectedQuads[index]
    const entry = orderedDays[index]
    if (entry) {
      dayEntryByCellIndex.set(quad.cellIndex, entry)
      chronologicalRankByCellIndex.set(
        quad.cellIndex,
        index / Math.max(1, selectedQuads.length - 1),
      )
    }
  }

  const cells: TownCell[] = grid.cells.map((quad) => {
    const cellSeed = Math.floor(random() * 1_000_000)
    const cellRandom = createSeededRandom(cellSeed)
    const entry = dayEntryByCellIndex.get(quad.cellIndex) ?? null
    const period: TownCellPeriod | null = entry
      ? {
          granularity: "day",
          date: entry.day.date,
          contributionCount: entry.day.contributionCount,
        }
      : null
    const storyCount = entry
      ? resolveStoryCount(
          entry.day.contributionCount,
          entry.intensityLevel,
          intensityScale,
        )
      : 0
    const kind: CellKind = storyCount > 0 ? "building" : "water"

    const pair = entry
      ? (YEAR_ISLAND_PALETTES[
          entry.yearIndex % YEAR_ISLAND_PALETTES.length
        ] ?? [0, 2])
      : [0, 2]
    const paletteRoll = cellRandom()
    const paletteIndex =
      paletteRoll < 0.5
        ? pair[0]
        : paletteRoll < 0.84
          ? pair[1]
          : Math.floor(cellRandom() * stylePalette.length)
    const palette = stylePalette[paletteIndex] ?? stylePalette[0]
    const roofStyle = resolveRoofStyle(storyCount, cellRandom)

    const edgeLengthZero = computeEdgeLength(quad.corners, 0)
    const edgeLengthOne = computeEdgeLength(quad.corners, 1)
    const roofAxis: 0 | 1 = edgeLengthZero >= edgeLengthOne ? 0 : 1

    const chronologicalProgress =
      chronologicalRankByCellIndex.get(quad.cellIndex) ?? 0
    const radialNormalized = Math.min(
      1,
      quad.radiusFromCenter / Math.max(0.01, grid.boundsRadius),
    )
    const revealOrder = Math.min(
      1,
      Math.max(
        0,
        radialNormalized * 0.52
          + chronologicalProgress * 0.42
          + cellRandom() * 0.06,
      ),
    )

    return {
      cellIndex: quad.cellIndex,
      quad,
      day: entry?.day ?? null,
      period,
      islandYear: entry?.year ?? null,
      kind,
      storyCount,
      roofStyle,
      palette,
      colorVariation: (cellRandom() - 0.5) * 0.08,
      revealOrder,
      exposedWaterEdges: [false, false, false, false],
      matchingNeighborHeights: [false, false, false, false],
      stepDownEdges: [false, false, false, false],
      neighborStoryCounts: [0, 0, 0, 0],
      hasChimney: false,
      hasDormer: false,
      hasAwning: false,
      awningEdgeIndex: null,
      hasStreetLamp: false,
      streetLampEdgeIndex: null,
      hasPier: false,
      pierEdgeIndex: null,
      courtyardFeature: "plaza",
      buildingLabel: resolveBuildingLabel(
        kind,
        storyCount,
        roofStyle,
        "plaza",
        buildingStyle,
      ),
      roofAxis,
      domeUseCopper: cellRandom() < 0.62,
      seed: cellSeed,
    }
  })

  promoteCourtyards(cells, buildingStyle)

  return populateTownDetailsAndBuildModel({
    yearSelection: "all",
    combineMode: "metropolis",
    buildingStyle,
    years: trimmedYears.map((entry) => entry.year),
    totalContributions,
    grid,
    cells,
    islandContributionsByYear,
    perIslandBudgets: false,
  })
}

export function buildTownModelForSelection(
  years: YearContributions[],
  selection: YearSelection,
  combineMode: AllYearsCombineMode = "archipelago",
  buildingStyle: TownBuildingStyle = "coastal",
): TownModel {
  return match(selection)
    .with("all", () =>
      match(combineMode)
        .with("archipelago", () =>
          buildArchipelagoTownModel(years, buildingStyle),
        )
        .with("rings", () => buildRingsTownModel(years, buildingStyle))
        .with("almanac", () => buildAlmanacTownModel(years, buildingStyle))
        .with("metropolis", () =>
          buildMetropolisTownModel(years, buildingStyle),
        )
        .exhaustive(),
    )
    .otherwise((targetYear) => {
      const sortedNewestFirst = [...years].sort(
        (first, second) => second.year - first.year,
      )
      const matchedYear =
        sortedNewestFirst.find((entry) => entry.year === targetYear)
        ?? sortedNewestFirst[0]
      if (!matchedYear) {
        return createEmptyCombinedModel(combineMode, [], 0, buildingStyle)
      }
      return buildTownModel(matchedYear, buildingStyle)
    })
}
