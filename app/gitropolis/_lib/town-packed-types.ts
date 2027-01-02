import type { TownModel } from "./town-types"

export type MaterialBucketName =
  | "stucco"
  | "roof"
  | "stone"
  | "trim"
  | "window"
  | "foliage"

export type InstancePrototypeIdentifier =
  | "coastal-window-glass"
  | "coastal-window-frame"
  | "coastal-window-mullions"
  | "coastal-window-shutters"
  | "coastal-flower-box-pot"
  | "coastal-flower-box-foliage"
  | "coastal-flower-box-bloom"
  | "coastal-door-stone"
  | "coastal-door-panel"
  | "coastal-door-sconce"
  | "coastal-balcony-stone"
  | "coastal-balcony-iron"
  | "coastal-lamp-pole"
  | "coastal-lamp-globe"
  | "kyoto-window-shoji"
  | "kyoto-window-lattice"
  | "kyoto-lantern-body"
  | "kyoto-lantern-caps"
  | "neo-ribbon-glass"
  | "neo-ribbon-mullion"
  | "neo-sign-brackets"
  | "neo-sign-blade"
  | "neo-pylon-frame"
  | "neo-pylon-glow"

export type InstancePrototypeSpecification = {
  bucket: MaterialBucketName
  castShadow: boolean
  hasInstanceColor: boolean
}

export const INSTANCE_PROTOTYPE_SPECIFICATIONS: Record<
  InstancePrototypeIdentifier,
  InstancePrototypeSpecification
> = {
  "coastal-window-glass": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-window-frame": {
    bucket: "stone",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-window-mullions": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-window-shutters": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: true,
  },
  "coastal-flower-box-pot": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-flower-box-foliage": {
    bucket: "foliage",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-flower-box-bloom": {
    bucket: "foliage",
    castShadow: false,
    hasInstanceColor: true,
  },
  "coastal-door-stone": {
    bucket: "stone",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-door-panel": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: true,
  },
  "coastal-door-sconce": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-balcony-stone": {
    bucket: "stone",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-balcony-iron": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: false,
  },
  "coastal-lamp-pole": {
    bucket: "trim",
    castShadow: true,
    hasInstanceColor: false,
  },
  "coastal-lamp-globe": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: false,
  },
  "kyoto-window-shoji": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: false,
  },
  "kyoto-window-lattice": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: false,
  },
  "kyoto-lantern-body": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: true,
  },
  "kyoto-lantern-caps": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: false,
  },
  "neo-ribbon-glass": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: false,
  },
  "neo-ribbon-mullion": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: false,
  },
  "neo-sign-brackets": {
    bucket: "trim",
    castShadow: false,
    hasInstanceColor: false,
  },
  "neo-sign-blade": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: true,
  },
  "neo-pylon-frame": {
    bucket: "trim",
    castShadow: true,
    hasInstanceColor: false,
  },
  "neo-pylon-glow": {
    bucket: "window",
    castShadow: false,
    hasInstanceColor: true,
  },
}

export type PackedBucketData = {
  positions: Float32Array
  normals: Float32Array
  uvs: Float32Array
  colors: Float32Array
  cellIndices: Float32Array
  revealDelays: Float32Array
  pivots: Float32Array
  windowSeeds: Float32Array
  lampFlags: Float32Array
  swayWeights: Float32Array
  indices: Uint32Array
}

export type PackedInstanceBatch = {
  prototypeIdentifier: InstancePrototypeIdentifier
  count: number
  matrices: Float32Array
  colors: Float32Array | null
  cellIndices: Float32Array
  revealDelays: Float32Array
  pivots: Float32Array
  windowSeeds: Float32Array
}

export type ExactOutletAnchor = {
  cellIndex: number
  x: number
  y: number
  z: number
  revealOrder: number
  phase: number
}

export type PackedCoastlineSignedDistanceField = {
  rgba: Uint8Array
  resolution: number
  worldHalfExtent: number
  maxDistanceWorld: number
  fineMinWorld: number
  fineMaxWorld: number
}

export type PackedTownBuildResult = {
  model: TownModel
  buckets: Record<MaterialBucketName, PackedBucketData>
  instanceBatches: PackedInstanceBatch[]
  exactChimneyOutlets: ExactOutletAnchor[]
  exactWeathervaneAnchors: ExactOutletAnchor[]
  coastlineSignedDistanceField: PackedCoastlineSignedDistanceField
}
