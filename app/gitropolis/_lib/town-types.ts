import type {
  AllYearsCombineMode,
  ContributionDay,
  YearSelection,
} from "../_components/types"

export type Point2D = {
  x: number
  z: number
}

export type QuadCell = {
  cellIndex: number
  cornerIndices: [number, number, number, number]
  corners: [Point2D, Point2D, Point2D, Point2D]
  center: Point2D
  neighborCellIndices: [
    number | null,
    number | null,
    number | null,
    number | null,
  ]
  radiusFromCenter: number
  angleFromCenter: number
}

export type TownGrid = {
  vertices: Point2D[]
  cells: QuadCell[]
  boundsRadius: number
}

export type TimeOfDayPreset = "morning" | "golden-hour" | "twilight"

export type TownBuildingStyle = "coastal" | "kyoto" | "neo-harbor"

export type RoofStyle = "gable" | "hip" | "terrace" | "dome" | "spire"

export type CellKind = "water" | "courtyard" | "building"

export type CourtyardFeature = "garden-tree" | "fountain" | "plaza"

export type TownCellPeriod =
  | {
      granularity: "day"
      date: string
      contributionCount: number
    }
  | {
      granularity: "week"
      year: number
      startDate: string
      endDate: string
      contributionCount: number
      activeDayCount: number
    }
  | {
      granularity: "calendar-day"
      monthDay: string
      contributionCount: number
      activeYearCount: number
      peakYear: number | null
      peakCount: number
      startYear: number
      endYear: number
    }

export type ArchipelagoIsland = {
  year: number
  totalContributions: number
  center: Point2D
  boundsRadius: number
}

export type TownPaletteColor = {
  name: string
  wallHex: string
  roofHex: string
  shutterHex: string
}

export type TownCell = {
  cellIndex: number
  quad: QuadCell
  day: ContributionDay | null
  period: TownCellPeriod | null
  islandYear: number | null
  kind: CellKind
  storyCount: number
  roofStyle: RoofStyle
  palette: TownPaletteColor
  colorVariation: number
  revealOrder: number
  exposedWaterEdges: [boolean, boolean, boolean, boolean]
  matchingNeighborHeights: [boolean, boolean, boolean, boolean]
  stepDownEdges: [boolean, boolean, boolean, boolean]
  neighborStoryCounts: [number, number, number, number]
  hasChimney: boolean
  hasDormer: boolean
  hasAwning: boolean
  awningEdgeIndex: number | null
  hasStreetLamp: boolean
  streetLampEdgeIndex: number | null
  hasPier: boolean
  pierEdgeIndex: number | null
  courtyardFeature: CourtyardFeature
  buildingLabel: string
  roofAxis: 0 | 1
  domeUseCopper: boolean
  seed: number
}

export type CanalBridge = {
  cellIndex: number
  quad: QuadCell
  edgePair: [0, 2] | [1, 3]
  revealOrder: number
}

export type AlleyClothesline = {
  startPoint: Point2D
  endPoint: Point2D
  height: number
  revealOrder: number
  seed: number
}

export type MooredBoat = {
  position: Point2D
  rotationY: number
  hullHex: string
  stripeHex: string
  scale: number
  phase: number
  revealOrder: number
}

export type ChimneyOutlet = {
  cellIndex: number
  x: number
  y: number
  z: number
  revealOrder: number
  phase: number
}

export type WeathervaneAnchor = {
  cellIndex: number
  x: number
  y: number
  z: number
  revealOrder: number
  phase: number
}

export type TownModel = {
  yearSelection: YearSelection
  combineMode: AllYearsCombineMode | null
  buildingStyle: TownBuildingStyle
  years: number[]
  islands: ArchipelagoIsland[]
  totalContributions: number
  grid: TownGrid
  cells: TownCell[]
  bridges: CanalBridge[]
  clotheslines: AlleyClothesline[]
  boats: MooredBoat[]
  chimneyOutlets: ChimneyOutlet[]
  weathervaneAnchors: WeathervaneAnchor[]
  boundsRadius: number
  islandCenter: Point2D
  maxHeight: number
}
