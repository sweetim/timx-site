import type { ContributionDay, YearContributions } from "../_components/types"
import {
  createSeededRandom,
  generateTownGrid,
  selectChronologicalIslandCells,
} from "./town-grid"
import type {
  AlleyClothesline,
  CanalBridge,
  CellKind,
  ChimneyOutlet,
  CourtyardFeature,
  MooredBoat,
  RoofStyle,
  TownCell,
  TownModel,
  TownPaletteColor,
  WeathervaneAnchor,
} from "./town-types"

export const STORY_HEIGHT = 0.72
export const DECK_TOP_Y = 0.52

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

const BOAT_COLORS: { hullHex: string; stripeHex: string }[] = [
  { hullHex: "#f2e8d4", stripeHex: "#c7593e" },
  { hullHex: "#7ca5ba", stripeHex: "#f6efe2" },
  { hullHex: "#d97a64", stripeHex: "#f5ebd6" },
  { hullHex: "#8ab39e", stripeHex: "#f4ebda" },
]

function computeEdgeLength(
  corners: [
    { x: number; z: number },
    { x: number; z: number },
    { x: number; z: number },
    { x: number; z: number },
  ],
  edgeIndex: number,
): number {
  const start = corners[edgeIndex]
  const end = corners[(edgeIndex + 1) % 4]
  return Math.hypot(end.x - start.x, end.z - start.z)
}

function resolveStoryCount(
  day: ContributionDay,
  maximumContribution: number,
  random: () => number,
): number {
  if (day.contributionCount <= 0 || day.intensityLevel <= 0) return 0
  const normalized =
    maximumContribution > 0 ? day.contributionCount / maximumContribution : 0

  if (day.intensityLevel === 1) {
    return normalized > 0.16 && random() > 0.58 ? 2 : 1
  }
  if (day.intensityLevel === 2) {
    return 2
  }
  if (day.intensityLevel === 3) {
    return normalized > 0.45 || random() > 0.5 ? 4 : 3
  }
  return normalized > 0.72 || random() > 0.42 ? 6 : 5
}

function resolveRoofStyle(storyCount: number, random: () => number): RoofStyle {
  if (storyCount >= 5) {
    const roll = random()
    if (roll < 0.48) return "spire"
    if (roll < 0.82) return "dome"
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
): string {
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
}

function parseMonthIndex(dateString: string): number {
  const monthPart = Number(dateString.slice(5, 7))
  if (!Number.isFinite(monthPart) || monthPart < 1 || monthPart > 12) return 0
  return monthPart - 1
}

function estimatePeakY(storyCount: number, roofStyle: RoofStyle): number {
  const wallTopY = DECK_TOP_Y + storyCount * STORY_HEIGHT
  if (roofStyle === "spire") return wallTopY + 1.95
  if (roofStyle === "dome") return wallTopY + 1.25
  if (roofStyle === "gable" || roofStyle === "hip") return wallTopY + 0.88
  return wallTopY + 0.25
}

export function buildTownModel(
  yearContributions: YearContributions,
): TownModel {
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

  let maximumContribution = 0
  for (const day of orderedDays) {
    if (day.contributionCount > maximumContribution) {
      maximumContribution = day.contributionCount
    }
  }

  const cells: TownCell[] = grid.cells.map((quad) => {
    const cellSeed = Math.floor(random() * 1_000_000)
    const cellRandom = createSeededRandom(cellSeed)
    const day = dayByCellIndex.get(quad.cellIndex) ?? null
    const storyCount = day
      ? resolveStoryCount(day, maximumContribution, cellRandom)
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
          : Math.floor(cellRandom() * TOWN_PALETTE.length)
    const palette = TOWN_PALETTE[paletteIndex] ?? TOWN_PALETTE[0]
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
      buildingLabel: resolveBuildingLabel(kind, storyCount, roofStyle, "plaza"),
      roofAxis,
      domeUseCopper: cellRandom() < 0.62,
      seed: cellSeed,
    }
  })

  // Pass 1: Flip enclosed water pockets into cobblestone garden courtyards
  const courtyardPromotions: number[] = []
  for (const cell of cells) {
    if (cell.kind !== "water") continue
    if (!cell.day) continue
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
    )
  }

  // Pass 2: Compute neighbor relationships (water edges, merged walls, step-downs)
  let islandSumX = 0
  let islandSumZ = 0
  let solidCount = 0
  let maxIslandRadius = 4
  let maxHeight = DECK_TOP_Y + 2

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
        const peak = estimatePeakY(cell.storyCount, cell.roofStyle)
        if (peak > maxHeight) maxHeight = peak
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

  const islandCenter =
    solidCount > 0
      ? { x: islandSumX / solidCount, z: islandSumZ / solidCount }
      : { x: 0, z: 0 }

  // Pass 3: Architectural details, chimneys, piers, awnings, lamps
  const chimneyOutlets: ChimneyOutlet[] = []
  const weathervaneAnchors: WeathervaneAnchor[] = []
  let pierCount = 0

  for (const cell of cells) {
    if (cell.kind !== "building") continue
    const localRandom = createSeededRandom(cell.seed + 199)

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
      (cell.roofStyle === "gable" || cell.roofStyle === "hip")
      && localRandom() < 0.44
    ) {
      cell.hasChimney = true
      chimneyOutlets.push({
        cellIndex: cell.cellIndex,
        x: cell.quad.center.x,
        y: estimatePeakY(cell.storyCount, cell.roofStyle) + 0.14,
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

    if (waterEdgeIndices.length > 0 && pierCount < 14 && localRandom() < 0.22) {
      const candidateEdge =
        waterEdgeIndices[Math.floor(localRandom() * waterEdgeIndices.length)]
      const targetNeighbor = cell.quad.neighborCellIndices[candidateEdge]
      if (targetNeighbor !== null && cells[targetNeighbor].kind === "water") {
        cell.hasPier = true
        cell.pierEdgeIndex = candidateEdge
        pierCount += 1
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

    if (cell.roofStyle === "spire") {
      weathervaneAnchors.push({
        cellIndex: cell.cellIndex,
        x: cell.quad.center.x,
        y: estimatePeakY(cell.storyCount, cell.roofStyle) + 0.08,
        z: cell.quad.center.z,
        revealOrder: cell.revealOrder,
        phase: localRandom() * Math.PI * 2,
      })
    }
  }

  // Pass 4: Canal arch bridges spanning 1-cell water gaps between solid cells
  const bridges: CanalBridge[] = []
  for (const cell of cells) {
    if (cell.kind !== "water" || bridges.length >= 10) continue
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
    } else if (solidOneThree && waterZeroTwo) {
      bridges.push({
        cellIndex: cell.cellIndex,
        quad: cell.quad,
        edgePair: [1, 3],
        revealOrder: cell.revealOrder,
      })
    }
  }

  // Pass 5: Catenary clotheslines strung across courtyards & narrow canals
  const clotheslines: AlleyClothesline[] = []
  const usedPairs = new Set<string>()
  for (const cell of cells) {
    if (clotheslines.length >= 12) break
    if (cell.kind === "building") continue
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
      break
    }
  }

  // Pass 6: Moored pastel wooden rowboats in harbor water adjacent to piers/seawalls
  const boats: MooredBoat[] = []
  const usedWaterCells = new Set<number>()
  for (const cell of cells) {
    if (boats.length >= 8) break
    if (
      cell.kind !== "building"
      || !cell.hasPier
      || cell.pierEdgeIndex === null
    ) {
      continue
    }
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
    const boatPalette = BOAT_COLORS[boats.length % BOAT_COLORS.length]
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
  }

  // Fill remaining boat slots near calm exposed waterfront if few piers existed
  if (boats.length < 5) {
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
      const boatPalette = BOAT_COLORS[boats.length % BOAT_COLORS.length]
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
    year: yearContributions.year,
    totalContributions: yearContributions.totalContributions,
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
