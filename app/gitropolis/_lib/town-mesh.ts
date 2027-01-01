import * as THREE from "three"
import { DECK_TOP_Y, STORY_HEIGHT } from "./town-grammar"
import { createSeededRandom } from "./town-grid"
import type {
  AlleyClothesline,
  CanalBridge,
  Point2D,
  TownCell,
  TownModel,
} from "./town-types"

export type MaterialBucketName =
  | "stucco"
  | "roof"
  | "stone"
  | "trim"
  | "window"
  | "foliage"

export type TownMeshBundle = {
  buckets: Record<MaterialBucketName, THREE.BufferGeometry>
  pickingGeometry: THREE.BufferGeometry
  triangleToCellIndex: Int32Array
  exactChimneyOutlets: {
    cellIndex: number
    x: number
    y: number
    z: number
    revealOrder: number
    phase: number
  }[]
  exactWeathervaneAnchors: {
    cellIndex: number
    x: number
    y: number
    z: number
    revealOrder: number
    phase: number
  }[]
}

type Vector3Tuple = [number, number, number]

type UvTuple = [number, number]

type VertexMeta = {
  cellIndex: number
  revealDelay: number
  pivotX: number
  pivotY: number
  pivotZ: number
  windowSeed: number
  isLamp: number
  swayWeight: number
}

type GeometryBucketBuilder = {
  positions: number[]
  uvs: number[]
  colors: number[]
  cellIndices: number[]
  revealDelays: number[]
  pivots: number[]
  windowSeeds: number[]
  lampFlags: number[]
  swayWeights: number[]
}

const SEAWALL_BOTTOM_Y = -0.62
const WALL_OPEN_INSET = 0.044
const EAVE_OVERHANG = 0.088
const REVEAL_WAVE_SECONDS = 2.6

const WORKING_COLOR = new THREE.Color()
const WET_MOSS_COLOR = new THREE.Color("#48695e")
const DAMP_STONE_COLOR = new THREE.Color("#969081")
const LIMESTONE_COLOR = new THREE.Color("#e4dcc9")
const COBBLESTONE_COLOR = new THREE.Color("#d5cab3")
const DARK_IRON_COLOR = new THREE.Color("#313a42")
const TIMBER_COLOR = new THREE.Color("#73533d")
const LIGHT_WOOD_COLOR = new THREE.Color("#8f6c4f")
const COPPER_DOME_COLOR = new THREE.Color("#68a192")
const SLATE_SPIRE_COLOR = new THREE.Color("#4f6f83")
const BRASS_FINIAL_COLOR = new THREE.Color("#d9b15f")
const WINDOW_GLASS_COLOR = new THREE.Color("#2b4156")
const LAMP_CORE_COLOR = new THREE.Color("#ffe09d")
const FOUNTAIN_WATER_COLOR = new THREE.Color("#56b5c4")
const CREAM_AWNING_COLOR = new THREE.Color("#f5eee0")
const TERRACOTTA_POT_COLOR = new THREE.Color("#bd6041")
const FOLIAGE_PALETTE = [
  new THREE.Color("#6e9463"),
  new THREE.Color("#7da16c"),
  new THREE.Color("#5a8255"),
  new THREE.Color("#8aaa72"),
]
const FLOWER_PALETTE = [
  new THREE.Color("#e67764"),
  new THREE.Color("#f2c86c"),
  new THREE.Color("#e89aa2"),
]
const LAUNDRY_PALETTE = [
  new THREE.Color("#f4ead6"),
  new THREE.Color("#de7d68"),
  new THREE.Color("#8cb3ce"),
  new THREE.Color("#e6bd6b"),
  new THREE.Color("#9cc0a9"),
  new THREE.Color("#cfa0b0"),
]

function createBucketBuilder(): GeometryBucketBuilder {
  return {
    positions: [],
    uvs: [],
    colors: [],
    cellIndices: [],
    revealDelays: [],
    pivots: [],
    windowSeeds: [],
    lampFlags: [],
    swayWeights: [],
  }
}

function finalizeBucket(builder: GeometryBucketBuilder): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(builder.positions, 3),
  )
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(builder.uvs, 2))
  geometry.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(builder.colors, 3),
  )
  geometry.setAttribute(
    "aCellIndex",
    new THREE.Float32BufferAttribute(builder.cellIndices, 1),
  )
  geometry.setAttribute(
    "aRevealDelay",
    new THREE.Float32BufferAttribute(builder.revealDelays, 1),
  )
  geometry.setAttribute(
    "aPivot",
    new THREE.Float32BufferAttribute(builder.pivots, 3),
  )
  geometry.setAttribute(
    "aWindowSeed",
    new THREE.Float32BufferAttribute(builder.windowSeeds, 1),
  )
  geometry.setAttribute(
    "aIsLamp",
    new THREE.Float32BufferAttribute(builder.lampFlags, 1),
  )
  geometry.setAttribute(
    "aSwayWeight",
    new THREE.Float32BufferAttribute(builder.swayWeights, 1),
  )
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

function pushVertex(
  bucket: GeometryBucketBuilder,
  point: Vector3Tuple,
  uv: UvTuple,
  red: number,
  green: number,
  blue: number,
  meta: VertexMeta,
  swayOverride?: number,
) {
  bucket.positions.push(point[0], point[1], point[2])
  bucket.uvs.push(uv[0], uv[1])
  bucket.colors.push(red, green, blue)
  bucket.cellIndices.push(meta.cellIndex)
  bucket.revealDelays.push(meta.revealDelay)
  bucket.pivots.push(meta.pivotX, meta.pivotY, meta.pivotZ)
  bucket.windowSeeds.push(meta.windowSeed)
  bucket.lampFlags.push(meta.isLamp)
  bucket.swayWeights.push(swayOverride ?? meta.swayWeight)
}

function computeFaceNormal(
  first: Vector3Tuple,
  second: Vector3Tuple,
  third: Vector3Tuple,
): Vector3Tuple {
  const edgeAX = second[0] - first[0]
  const edgeAY = second[1] - first[1]
  const edgeAZ = second[2] - first[2]
  const edgeBX = third[0] - first[0]
  const edgeBY = third[1] - first[1]
  const edgeBZ = third[2] - first[2]
  return [
    edgeAY * edgeBZ - edgeAZ * edgeBY,
    edgeAZ * edgeBX - edgeAX * edgeBZ,
    edgeAX * edgeBY - edgeAY * edgeBX,
  ]
}

function pushTriangle(
  bucket: GeometryBucketBuilder,
  first: Vector3Tuple,
  second: Vector3Tuple,
  third: Vector3Tuple,
  uvFirst: UvTuple,
  uvSecond: UvTuple,
  uvThird: UvTuple,
  colorFirst: Vector3Tuple,
  colorSecond: Vector3Tuple,
  colorThird: Vector3Tuple,
  meta: VertexMeta,
  expectedNormal?: Vector3Tuple,
  swayFirst?: number,
  swaySecond?: number,
  swayThird?: number,
) {
  let shouldFlip = false
  if (expectedNormal) {
    const normal = computeFaceNormal(first, second, third)
    const dot =
      normal[0] * expectedNormal[0]
      + normal[1] * expectedNormal[1]
      + normal[2] * expectedNormal[2]
    if (dot < 0) shouldFlip = true
  }

  if (shouldFlip) {
    pushVertex(
      bucket,
      first,
      uvFirst,
      colorFirst[0],
      colorFirst[1],
      colorFirst[2],
      meta,
      swayFirst,
    )
    pushVertex(
      bucket,
      third,
      uvThird,
      colorThird[0],
      colorThird[1],
      colorThird[2],
      meta,
      swayThird,
    )
    pushVertex(
      bucket,
      second,
      uvSecond,
      colorSecond[0],
      colorSecond[1],
      colorSecond[2],
      meta,
      swaySecond,
    )
  } else {
    pushVertex(
      bucket,
      first,
      uvFirst,
      colorFirst[0],
      colorFirst[1],
      colorFirst[2],
      meta,
      swayFirst,
    )
    pushVertex(
      bucket,
      second,
      uvSecond,
      colorSecond[0],
      colorSecond[1],
      colorSecond[2],
      meta,
      swaySecond,
    )
    pushVertex(
      bucket,
      third,
      uvThird,
      colorThird[0],
      colorThird[1],
      colorThird[2],
      meta,
      swayThird,
    )
  }
}

function pushQuad(
  bucket: GeometryBucketBuilder,
  first: Vector3Tuple,
  second: Vector3Tuple,
  third: Vector3Tuple,
  fourth: Vector3Tuple,
  colorFirst: Vector3Tuple,
  colorSecond: Vector3Tuple,
  colorThird: Vector3Tuple,
  colorFourth: Vector3Tuple,
  meta: VertexMeta,
  expectedNormal?: Vector3Tuple,
  uvScaleX = 1,
  uvScaleY = 1,
) {
  const uvFirst: UvTuple = [0, 0]
  const uvSecond: UvTuple = [uvScaleX, 0]
  const uvThird: UvTuple = [uvScaleX, uvScaleY]
  const uvFourth: UvTuple = [0, uvScaleY]
  pushTriangle(
    bucket,
    first,
    second,
    third,
    uvFirst,
    uvSecond,
    uvThird,
    colorFirst,
    colorSecond,
    colorThird,
    meta,
    expectedNormal,
  )
  pushTriangle(
    bucket,
    first,
    third,
    fourth,
    uvFirst,
    uvThird,
    uvFourth,
    colorFirst,
    colorThird,
    colorFourth,
    meta,
    expectedNormal,
  )
}

function pushFlatQuad(
  bucket: GeometryBucketBuilder,
  first: Vector3Tuple,
  second: Vector3Tuple,
  third: Vector3Tuple,
  fourth: Vector3Tuple,
  color: THREE.Color,
  occlusion: number,
  meta: VertexMeta,
  expectedNormal?: Vector3Tuple,
  uvScaleX = 1,
  uvScaleY = 1,
) {
  const tinted = shadeColorTuple(color, occlusion)
  pushQuad(
    bucket,
    first,
    second,
    third,
    fourth,
    tinted,
    tinted,
    tinted,
    tinted,
    meta,
    expectedNormal,
    uvScaleX,
    uvScaleY,
  )
}

function shadeColorTuple(color: THREE.Color, occlusion: number): Vector3Tuple {
  // Subtle cool-indigo shift in crevices keeps shadows luminous like painted clay
  const darkness = Math.max(0, 1 - occlusion)
  const red = color.r * occlusion * (1 - darkness * 0.14)
  const green = color.g * occlusion * (1 - darkness * 0.06)
  const blue = color.b * Math.min(1.06, occlusion * (1 + darkness * 0.16))
  return [
    Math.max(0, Math.min(1, red)),
    Math.max(0, Math.min(1, green)),
    Math.max(0, Math.min(1, blue)),
  ]
}

function applyMicroWobble(
  x: number,
  y: number,
  z: number,
  wobbleScale: number,
): Vector3Tuple {
  if (wobbleScale <= 0) return [x, y, z]
  // Deterministic continuous spatial function so shared edges warp identically (watertight!)
  const offsetX = Math.sin(x * 1.97 + z * 1.53 + y * 2.11) * 0.011 * wobbleScale
  const offsetY = Math.sin(x * 1.61 - z * 2.03 + y * 1.37) * 0.006 * wobbleScale
  const offsetZ = Math.cos(x * 1.43 + z * 2.19 - y * 1.71) * 0.011 * wobbleScale
  return [x + offsetX, y + offsetY, z + offsetZ]
}

function mapQuadPoint(
  corners: [Point2D, Point2D, Point2D, Point2D],
  u: number,
  v: number,
  y: number,
  wobbleScale = 1,
): Vector3Tuple {
  const inverseU = 1 - u
  const inverseV = 1 - v
  const x =
    corners[0].x * inverseU * inverseV
    + corners[1].x * u * inverseV
    + corners[2].x * u * v
    + corners[3].x * inverseU * v
  const z =
    corners[0].z * inverseU * inverseV
    + corners[1].z * u * inverseV
    + corners[2].z * u * v
    + corners[3].z * inverseU * v
  return applyMicroWobble(x, y, z, wobbleScale)
}

function edgeLocalToUV(
  edgeIndex: number,
  t: number,
  inset: number,
): [number, number] {
  if (edgeIndex === 0) return [t, inset]
  if (edgeIndex === 1) return [1 - inset, t]
  if (edgeIndex === 2) return [1 - t, 1 - inset]
  return [inset, 1 - t]
}

function computeEdgeOutwardNormal(
  corners: [Point2D, Point2D, Point2D, Point2D],
  edgeIndex: number,
): Vector3Tuple {
  const start = corners[edgeIndex]
  const end = corners[(edgeIndex + 1) % 4]
  const edgeX = end.x - start.x
  const edgeZ = end.z - start.z
  const length = Math.max(0.0001, Math.hypot(edgeX, edgeZ))
  return [-edgeZ / length, 0, edgeX / length]
}

function computeEdgeTangent(
  corners: [Point2D, Point2D, Point2D, Point2D],
  edgeIndex: number,
): Vector3Tuple {
  const start = corners[edgeIndex]
  const end = corners[(edgeIndex + 1) % 4]
  const edgeX = end.x - start.x
  const edgeZ = end.z - start.z
  const length = Math.max(0.0001, Math.hypot(edgeX, edgeZ))
  return [edgeX / length, 0, edgeZ / length]
}

function computeEdgeLength(
  corners: [Point2D, Point2D, Point2D, Point2D],
  edgeIndex: number,
): number {
  const start = corners[edgeIndex]
  const end = corners[(edgeIndex + 1) % 4]
  return Math.hypot(end.x - start.x, end.z - start.z)
}

function pushLocalBox(
  bucket: GeometryBucketBuilder,
  center: Vector3Tuple,
  right: Vector3Tuple,
  up: Vector3Tuple,
  forward: Vector3Tuple,
  halfWidth: number,
  halfHeight: number,
  halfDepth: number,
  color: THREE.Color,
  occlusion: number,
  meta: VertexMeta,
  topOcclusion = occlusion,
  bottomOcclusion = occlusion * 0.72,
) {
  const makeCorner = (sx: number, sy: number, sz: number): Vector3Tuple => [
    center[0]
      + right[0] * sx * halfWidth
      + up[0] * sy * halfHeight
      + forward[0] * sz * halfDepth,
    center[1]
      + right[1] * sx * halfWidth
      + up[1] * sy * halfHeight
      + forward[1] * sz * halfDepth,
    center[2]
      + right[2] * sx * halfWidth
      + up[2] * sy * halfHeight
      + forward[2] * sz * halfDepth,
  ]

  const c000 = makeCorner(-1, -1, -1)
  const c100 = makeCorner(1, -1, -1)
  const c110 = makeCorner(1, 1, -1)
  const c010 = makeCorner(-1, 1, -1)
  const c001 = makeCorner(-1, -1, 1)
  const c101 = makeCorner(1, -1, 1)
  const c111 = makeCorner(1, 1, 1)
  const c011 = makeCorner(-1, 1, 1)

  const sideColor = shadeColorTuple(color, occlusion)
  const topColor = shadeColorTuple(color, topOcclusion)
  const bottomColor = shadeColorTuple(color, bottomOcclusion)

  // +forward
  pushQuad(
    bucket,
    c001,
    c101,
    c111,
    c011,
    sideColor,
    sideColor,
    sideColor,
    sideColor,
    meta,
    forward,
  )
  // -forward
  pushQuad(
    bucket,
    c100,
    c000,
    c010,
    c110,
    sideColor,
    sideColor,
    sideColor,
    sideColor,
    meta,
    [-forward[0], -forward[1], -forward[2]],
  )
  // +right
  pushQuad(
    bucket,
    c101,
    c100,
    c110,
    c111,
    sideColor,
    sideColor,
    sideColor,
    sideColor,
    meta,
    right,
  )
  // -right
  pushQuad(
    bucket,
    c000,
    c001,
    c011,
    c010,
    sideColor,
    sideColor,
    sideColor,
    sideColor,
    meta,
    [-right[0], -right[1], -right[2]],
  )
  // +up
  pushQuad(
    bucket,
    c011,
    c111,
    c110,
    c010,
    topColor,
    topColor,
    topColor,
    topColor,
    meta,
    up,
  )
  // -up
  pushQuad(
    bucket,
    c000,
    c100,
    c101,
    c001,
    bottomColor,
    bottomColor,
    bottomColor,
    bottomColor,
    meta,
    [-up[0], -up[1], -up[2]],
  )
}

function pushAxisBox(
  bucket: GeometryBucketBuilder,
  centerX: number,
  centerY: number,
  centerZ: number,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  color: THREE.Color,
  occlusion: number,
  meta: VertexMeta,
  topOcclusion = occlusion,
) {
  pushLocalBox(
    bucket,
    [centerX, centerY, centerZ],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    sizeX * 0.5,
    sizeY * 0.5,
    sizeZ * 0.5,
    color,
    occlusion,
    meta,
    topOcclusion,
  )
}

function pushLowPolySphere(
  bucket: GeometryBucketBuilder,
  center: Vector3Tuple,
  radiusX: number,
  radiusY: number,
  radiusZ: number,
  color: THREE.Color,
  meta: VertexMeta,
  swayAmount = 0,
  latSegments = 5,
  lonSegments = 8,
) {
  for (let lat = 0; lat < latSegments; lat++) {
    const phi0 = (lat / latSegments) * Math.PI
    const phi1 = ((lat + 1) / latSegments) * Math.PI
    const sin0 = Math.sin(phi0)
    const cos0 = Math.cos(phi0)
    const sin1 = Math.sin(phi1)
    const cos1 = Math.cos(phi1)

    // Bottom of canopy puff darker, sunlit crown brighter
    const occ0 = 0.68 + 0.34 * ((cos0 + 1) * 0.5)
    const occ1 = 0.68 + 0.34 * ((cos1 + 1) * 0.5)
    const sway0 = swayAmount * Math.max(0, 0.3 + 0.7 * ((cos0 + 1) * 0.5))
    const sway1 = swayAmount * Math.max(0, 0.3 + 0.7 * ((cos1 + 1) * 0.5))

    const col0 = shadeColorTuple(color, occ0)
    const col1 = shadeColorTuple(color, occ1)

    for (let lon = 0; lon < lonSegments; lon++) {
      const theta0 = (lon / lonSegments) * Math.PI * 2
      const theta1 = ((lon + 1) / lonSegments) * Math.PI * 2

      const p00: Vector3Tuple = [
        center[0] + sin0 * Math.cos(theta0) * radiusX,
        center[1] + cos0 * radiusY,
        center[2] + sin0 * Math.sin(theta0) * radiusZ,
      ]
      const p10: Vector3Tuple = [
        center[0] + sin1 * Math.cos(theta0) * radiusX,
        center[1] + cos1 * radiusY,
        center[2] + sin1 * Math.sin(theta0) * radiusZ,
      ]
      const p11: Vector3Tuple = [
        center[0] + sin1 * Math.cos(theta1) * radiusX,
        center[1] + cos1 * radiusY,
        center[2] + sin1 * Math.sin(theta1) * radiusZ,
      ]
      const p01: Vector3Tuple = [
        center[0] + sin0 * Math.cos(theta1) * radiusX,
        center[1] + cos0 * radiusY,
        center[2] + sin0 * Math.sin(theta1) * radiusZ,
      ]

      const midX = (p00[0] + p11[0]) * 0.5 - center[0]
      const midY = (p00[1] + p11[1]) * 0.5 - center[1]
      const midZ = (p00[2] + p11[2]) * 0.5 - center[2]
      const expected: Vector3Tuple = [midX, midY, midZ]

      if (lat > 0) {
        pushTriangle(
          bucket,
          p00,
          p01,
          p11,
          [0, 0],
          [1, 0],
          [1, 1],
          col0,
          col0,
          col1,
          meta,
          expected,
          sway0,
          sway0,
          sway1,
        )
      }
      if (lat < latSegments - 1) {
        pushTriangle(
          bucket,
          p00,
          p11,
          p10,
          [0, 0],
          [1, 1],
          [0, 1],
          col0,
          col1,
          col1,
          meta,
          expected,
          sway0,
          sway1,
          sway1,
        )
      }
    }
  }
}

function pushCylinder(
  bucket: GeometryBucketBuilder,
  centerX: number,
  bottomY: number,
  topY: number,
  centerZ: number,
  bottomRadius: number,
  topRadius: number,
  segments: number,
  color: THREE.Color,
  bottomOcclusion: number,
  topOcclusion: number,
  meta: VertexMeta,
  capTop = true,
  capBottom = false,
) {
  const bottomColor = shadeColorTuple(color, bottomOcclusion)
  const topColor = shadeColorTuple(color, topOcclusion)

  for (let segment = 0; segment < segments; segment++) {
    const angle0 = (segment / segments) * Math.PI * 2
    const angle1 = ((segment + 1) / segments) * Math.PI * 2
    const cos0 = Math.cos(angle0)
    const sin0 = Math.sin(angle0)
    const cos1 = Math.cos(angle1)
    const sin1 = Math.sin(angle1)

    const b0: Vector3Tuple = [
      centerX + cos0 * bottomRadius,
      bottomY,
      centerZ + sin0 * bottomRadius,
    ]
    const b1: Vector3Tuple = [
      centerX + cos1 * bottomRadius,
      bottomY,
      centerZ + sin1 * bottomRadius,
    ]
    const t1: Vector3Tuple = [
      centerX + cos1 * topRadius,
      topY,
      centerZ + sin1 * topRadius,
    ]
    const t0: Vector3Tuple = [
      centerX + cos0 * topRadius,
      topY,
      centerZ + sin0 * topRadius,
    ]

    const midAngle = (angle0 + angle1) * 0.5
    const radialNormal: Vector3Tuple = [
      Math.cos(midAngle),
      0.15,
      Math.sin(midAngle),
    ]
    pushQuad(
      bucket,
      b0,
      b1,
      t1,
      t0,
      bottomColor,
      bottomColor,
      topColor,
      topColor,
      meta,
      radialNormal,
    )

    if (capTop && topRadius > 0.001) {
      pushTriangle(
        bucket,
        [centerX, topY, centerZ],
        t1,
        t0,
        [0.5, 0.5],
        [1, 0],
        [0, 1],
        topColor,
        topColor,
        topColor,
        meta,
        [0, 1, 0],
      )
    }
    if (capBottom && bottomRadius > 0.001) {
      pushTriangle(
        bucket,
        [centerX, bottomY, centerZ],
        b0,
        b1,
        [0.5, 0.5],
        [0, 1],
        [1, 0],
        bottomColor,
        bottomColor,
        bottomColor,
        meta,
        [0, -1, 0],
      )
    }
  }
}

function seawallColorAtY(y: number): Vector3Tuple {
  if (y <= 0.04) {
    return [WET_MOSS_COLOR.r, WET_MOSS_COLOR.g, WET_MOSS_COLOR.b]
  }
  if (y <= 0.24) {
    const factor = (y - 0.04) / 0.2
    WORKING_COLOR.copy(WET_MOSS_COLOR).lerp(DAMP_STONE_COLOR, factor)
    return [WORKING_COLOR.r, WORKING_COLOR.g, WORKING_COLOR.b]
  }
  const factor = Math.min(1, (y - 0.24) / (DECK_TOP_Y - 0.24))
  WORKING_COLOR.copy(DAMP_STONE_COLOR).lerp(LIMESTONE_COLOR, factor)
  return [WORKING_COLOR.r, WORKING_COLOR.g, WORKING_COLOR.b]
}

function buildStreetLamp(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  x: number,
  baseY: number,
  z: number,
  meta: VertexMeta,
) {
  // Cast-iron pedestal & slender pole
  pushCylinder(
    buckets.trim,
    x,
    baseY,
    baseY + 0.14,
    z,
    0.048,
    0.032,
    6,
    DARK_IRON_COLOR,
    0.85,
    0.95,
    meta,
  )
  pushCylinder(
    buckets.trim,
    x,
    baseY + 0.14,
    baseY + 0.54,
    z,
    0.022,
    0.017,
    6,
    DARK_IRON_COLOR,
    0.95,
    1.0,
    meta,
  )
  // Glowing lantern globe
  const lampMeta: VertexMeta = { ...meta, isLamp: 1, windowSeed: 0 }
  pushLowPolySphere(
    buckets.window,
    [x, baseY + 0.6, z],
    0.056,
    0.068,
    0.056,
    LAMP_CORE_COLOR,
    lampMeta,
    0,
    4,
    6,
  )
  // Tiny conical cap
  pushCylinder(
    buckets.trim,
    x,
    baseY + 0.65,
    baseY + 0.72,
    z,
    0.075,
    0.008,
    6,
    DARK_IRON_COLOR,
    0.95,
    1.0,
    meta,
  )
}

function buildPlinthAndCourtyard(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  meta: VertexMeta,
) {
  const corners = cell.quad.corners
  const isCourtyard = cell.kind === "courtyard"
  const deckColor = isCourtyard ? COBBLESTONE_COLOR : LIMESTONE_COLOR
  const deckOcc = isCourtyard ? 0.94 : 0.98

  // Solid deck top (u,v in [0,1] welds neighboring solid cells seamlessly)
  const p0 = mapQuadPoint(corners, 0, 0, DECK_TOP_Y, 0.6)
  const p1 = mapQuadPoint(corners, 1, 0, DECK_TOP_Y, 0.6)
  const p2 = mapQuadPoint(corners, 1, 1, DECK_TOP_Y, 0.6)
  const p3 = mapQuadPoint(corners, 0, 1, DECK_TOP_Y, 0.6)
  pushFlatQuad(
    buckets.stone,
    p0,
    p1,
    p2,
    p3,
    deckColor,
    deckOcc,
    meta,
    [0, 1, 0],
    1.2,
    1.2,
  )

  // Exposed battered seawalls with wet mossy waterline gradient + coping ledge
  for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
    if (!cell.exposedWaterEdges[edgeIndex]) continue
    const outward = computeEdgeOutwardNormal(corners, edgeIndex)

    const levels = [
      { y: SEAWALL_BOTTOM_Y, inset: -0.09 },
      { y: 0.04, inset: -0.032 },
      { y: 0.24, inset: -0.012 },
      { y: DECK_TOP_Y, inset: 0 },
    ]
    for (let layer = 0; layer < levels.length - 1; layer++) {
      const lower = levels[layer]
      const upper = levels[layer + 1]
      const [u0L, v0L] = edgeLocalToUV(edgeIndex, 0, lower.inset)
      const [u1L, v1L] = edgeLocalToUV(edgeIndex, 1, lower.inset)
      const [u0U, v0U] = edgeLocalToUV(edgeIndex, 0, upper.inset)
      const [u1U, v1U] = edgeLocalToUV(edgeIndex, 1, upper.inset)

      const b0 = mapQuadPoint(corners, u0L, v0L, lower.y, 0.6)
      const b1 = mapQuadPoint(corners, u1L, v1L, lower.y, 0.6)
      const t1 = mapQuadPoint(corners, u1U, v1U, upper.y, 0.6)
      const t0 = mapQuadPoint(corners, u0U, v0U, upper.y, 0.6)

      const lowerColor = seawallColorAtY(lower.y)
      const upperColor = seawallColorAtY(upper.y)
      pushQuad(
        buckets.stone,
        b0,
        b1,
        t1,
        t0,
        lowerColor,
        lowerColor,
        upperColor,
        upperColor,
        meta,
        outward,
        1.4,
        0.5,
      )
    }

    // Protruding limestone coping ledge along waterline deck rim
    const copeTop = DECK_TOP_Y + 0.025
    const copeBottom = DECK_TOP_Y - 0.085
    const copeOut = -0.048
    const copeIn = 0.055
    const [cu0O, cv0O] = edgeLocalToUV(edgeIndex, 0, copeOut)
    const [cu1O, cv1O] = edgeLocalToUV(edgeIndex, 1, copeOut)
    const [cu0I, cv0I] = edgeLocalToUV(edgeIndex, 0, copeIn)
    const [cu1I, cv1I] = edgeLocalToUV(edgeIndex, 1, copeIn)

    const cB0 = mapQuadPoint(corners, cu0O, cv0O, copeBottom, 0.5)
    const cB1 = mapQuadPoint(corners, cu1O, cv1O, copeBottom, 0.5)
    const cT1 = mapQuadPoint(corners, cu1O, cv1O, copeTop, 0.5)
    const cT0 = mapQuadPoint(corners, cu0O, cv0O, copeTop, 0.5)
    const iT0 = mapQuadPoint(corners, cu0I, cv0I, copeTop, 0.5)
    const iT1 = mapQuadPoint(corners, cu1I, cv1I, copeTop, 0.5)
    const iB0 = mapQuadPoint(corners, cu0I, cv0I, copeBottom, 0.5)
    const iB1 = mapQuadPoint(corners, cu1I, cv1I, copeBottom, 0.5)

    pushFlatQuad(
      buckets.stone,
      cB0,
      cB1,
      cT1,
      cT0,
      LIMESTONE_COLOR,
      1.0,
      meta,
      outward,
    )
    pushFlatQuad(
      buckets.stone,
      cT0,
      cT1,
      iT1,
      iT0,
      LIMESTONE_COLOR,
      1.03,
      meta,
      [0, 1, 0],
    )
    pushFlatQuad(
      buckets.stone,
      iB0,
      iB1,
      cB1,
      cB0,
      LIMESTONE_COLOR,
      0.65,
      meta,
      [0, -1, 0],
    )
  }

  if (!isCourtyard) return

  // Courtyard micro-architecture
  const random = createSeededRandom(cell.seed + 307)
  const centerX = cell.quad.center.x
  const centerZ = cell.quad.center.z

  if (cell.courtyardFeature === "garden-tree") {
    // Raised octagonal limestone planter curb + soil
    pushCylinder(
      buckets.stone,
      centerX,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.14,
      centerZ,
      0.44,
      0.42,
      8,
      LIMESTONE_COLOR,
      0.85,
      1.0,
      meta,
    )
    pushCylinder(
      buckets.foliage,
      centerX,
      DECK_TOP_Y + 0.13,
      DECK_TOP_Y + 0.16,
      centerZ,
      0.36,
      0.36,
      8,
      FOLIAGE_PALETTE[2],
      0.9,
      1.0,
      meta,
    )

    // Gnarled trunk
    pushCylinder(
      buckets.trim,
      centerX,
      DECK_TOP_Y + 0.14,
      DECK_TOP_Y + 0.72,
      centerZ,
      0.085,
      0.055,
      6,
      TIMBER_COLOR,
      0.78,
      0.92,
      meta,
    )

    // Layered painterly canopy puffs with gentle wind sway
    const puffOffsets: [number, number, number, number][] = [
      [0, 0.95, 0, 0.34],
      [-0.2, 0.82, 0.14, 0.25],
      [0.21, 0.86, -0.1, 0.26],
      [0.05, 1.14, -0.08, 0.22],
    ]
    for (let index = 0; index < puffOffsets.length; index++) {
      const [ox, oy, oz, rad] = puffOffsets[index]
      const leafColor =
        FOLIAGE_PALETTE[(index + cell.cellIndex) % FOLIAGE_PALETTE.length]
      pushLowPolySphere(
        buckets.foliage,
        [centerX + ox, DECK_TOP_Y + oy, centerZ + oz],
        rad * 1.08,
        rad * 0.92,
        rad * 1.02,
        leafColor,
        meta,
        0.048,
        5,
        7,
      )
    }
    // Blossom flecks around planter rim
    for (let flowerIndex = 0; flowerIndex < 4; flowerIndex++) {
      const angle = (flowerIndex / 4) * Math.PI * 2 + random() * 0.8
      const flowerColor = FLOWER_PALETTE[flowerIndex % FLOWER_PALETTE.length]
      pushLowPolySphere(
        buckets.foliage,
        [
          centerX + Math.cos(angle) * 0.26,
          DECK_TOP_Y + 0.2,
          centerZ + Math.sin(angle) * 0.26,
        ],
        0.045,
        0.04,
        0.045,
        flowerColor,
        meta,
        0.018,
        3,
        5,
      )
    }
  } else if (cell.courtyardFeature === "fountain") {
    pushCylinder(
      buckets.stone,
      centerX,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.2,
      centerZ,
      0.44,
      0.46,
      8,
      LIMESTONE_COLOR,
      0.82,
      1.0,
      meta,
    )
    // Bright turquoise water basin surface
    const waterMeta: VertexMeta = { ...meta, isLamp: 0.15 }
    pushCylinder(
      buckets.window,
      centerX,
      DECK_TOP_Y + 0.19,
      DECK_TOP_Y + 0.215,
      centerZ,
      0.37,
      0.37,
      8,
      FOUNTAIN_WATER_COLOR,
      1.0,
      1.05,
      waterMeta,
    )
    pushCylinder(
      buckets.stone,
      centerX,
      DECK_TOP_Y + 0.18,
      DECK_TOP_Y + 0.48,
      centerZ,
      0.1,
      0.075,
      6,
      LIMESTONE_COLOR,
      0.88,
      1.0,
      meta,
    )
    pushCylinder(
      buckets.stone,
      centerX,
      DECK_TOP_Y + 0.46,
      DECK_TOP_Y + 0.54,
      centerZ,
      0.19,
      0.16,
      8,
      LIMESTONE_COLOR,
      0.92,
      1.02,
      meta,
    )
    pushLowPolySphere(
      buckets.window,
      [centerX, DECK_TOP_Y + 0.62, centerZ],
      0.06,
      0.09,
      0.06,
      FOUNTAIN_WATER_COLOR,
      waterMeta,
      0.025,
      4,
      6,
    )
  } else {
    // Cozy cobblestone plaza with streetlamp + stone bench + small shrub
    buildStreetLamp(buckets, centerX + 0.18, DECK_TOP_Y, centerZ - 0.16, meta)
    pushAxisBox(
      buckets.stone,
      centerX - 0.22,
      DECK_TOP_Y + 0.12,
      centerZ + 0.18,
      0.4,
      0.06,
      0.16,
      LIMESTONE_COLOR,
      0.95,
      meta,
    )
    pushAxisBox(
      buckets.stone,
      centerX - 0.35,
      DECK_TOP_Y + 0.06,
      centerZ + 0.18,
      0.06,
      0.12,
      0.14,
      LIMESTONE_COLOR,
      0.78,
      meta,
    )
    pushAxisBox(
      buckets.stone,
      centerX - 0.09,
      DECK_TOP_Y + 0.06,
      centerZ + 0.18,
      0.06,
      0.12,
      0.14,
      LIMESTONE_COLOR,
      0.78,
      meta,
    )
    pushCylinder(
      buckets.trim,
      centerX - 0.32,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.14,
      centerZ - 0.26,
      0.1,
      0.12,
      6,
      TERRACOTTA_POT_COLOR,
      0.86,
      0.98,
      meta,
    )
    pushLowPolySphere(
      buckets.foliage,
      [centerX - 0.32, DECK_TOP_Y + 0.24, centerZ - 0.26],
      0.13,
      0.12,
      0.13,
      FOLIAGE_PALETTE[0],
      meta,
      0.03,
      4,
      6,
    )
  }
}

function buildFacadeWindow(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  baseCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  shutterColor: THREE.Color,
  width: number,
  height: number,
  hasFlowerBox: boolean,
  flowerColor: THREE.Color,
  windowSeed: number,
  meta: VertexMeta,
) {
  const up: Vector3Tuple = [0, 1, 0]
  const glassMeta: VertexMeta = { ...meta, windowSeed, isLamp: 0 }

  // Deep recessed window glass slightly inside the frame
  pushLocalBox(
    buckets.window,
    [
      baseCenter[0] + outward[0] * 0.012,
      baseCenter[1],
      baseCenter[2] + outward[2] * 0.012,
    ],
    tangent,
    up,
    outward,
    width * 0.44,
    height * 0.44,
    0.012,
    WINDOW_GLASS_COLOR,
    0.85,
    glassMeta,
  )

  // Cream frame surround (top lintel, side jambs, bottom sill)
  const frameDepth = 0.026
  // Sill (protrudes slightly more)
  pushLocalBox(
    buckets.stone,
    [
      baseCenter[0] + outward[0] * 0.026,
      baseCenter[1] - height * 0.48,
      baseCenter[2] + outward[2] * 0.026,
    ],
    tangent,
    up,
    outward,
    width * 0.56,
    0.028,
    0.042,
    LIMESTONE_COLOR,
    0.92,
    meta,
    1.03,
  )
  // Lintel / arch hood
  pushLocalBox(
    buckets.stone,
    [
      baseCenter[0] + outward[0] * 0.02,
      baseCenter[1] + height * 0.49,
      baseCenter[2] + outward[2] * 0.02,
    ],
    tangent,
    up,
    outward,
    width * 0.53,
    0.03,
    0.034,
    LIMESTONE_COLOR,
    0.95,
    meta,
    1.02,
  )
  // Left & right jambs
  for (const side of [-1, 1]) {
    pushLocalBox(
      buckets.stone,
      [
        baseCenter[0] + tangent[0] * side * width * 0.46 + outward[0] * 0.015,
        baseCenter[1],
        baseCenter[2] + tangent[2] * side * width * 0.46 + outward[2] * 0.015,
      ],
      tangent,
      up,
      outward,
      0.022,
      height * 0.46,
      frameDepth,
      LIMESTONE_COLOR,
      0.86,
      meta,
    )
  }

  // Mullion crossbars
  pushLocalBox(
    buckets.trim,
    [
      baseCenter[0] + outward[0] * 0.024,
      baseCenter[1] + height * 0.04,
      baseCenter[2] + outward[2] * 0.024,
    ],
    tangent,
    up,
    outward,
    width * 0.42,
    0.01,
    0.01,
    LIMESTONE_COLOR,
    0.95,
    meta,
  )
  pushLocalBox(
    buckets.trim,
    [
      baseCenter[0] + outward[0] * 0.024,
      baseCenter[1],
      baseCenter[2] + outward[2] * 0.024,
    ],
    tangent,
    up,
    outward,
    0.01,
    height * 0.42,
    0.01,
    LIMESTONE_COLOR,
    0.95,
    meta,
  )

  // Wooden flanking shutters
  for (const side of [-1, 1]) {
    pushLocalBox(
      buckets.trim,
      [
        baseCenter[0] + tangent[0] * side * (width * 0.62) + outward[0] * 0.022,
        baseCenter[1],
        baseCenter[2] + tangent[2] * side * (width * 0.62) + outward[2] * 0.022,
      ],
      tangent,
      up,
      outward,
      width * 0.14,
      height * 0.44,
      0.014,
      shutterColor,
      0.9,
      meta,
    )
  }

  // Terracotta flower box with tiny swaying blooms
  if (hasFlowerBox) {
    const boxCenter: Vector3Tuple = [
      baseCenter[0] + outward[0] * 0.048,
      baseCenter[1] - height * 0.42,
      baseCenter[2] + outward[2] * 0.048,
    ]
    pushLocalBox(
      buckets.trim,
      boxCenter,
      tangent,
      up,
      outward,
      width * 0.42,
      0.036,
      0.038,
      TERRACOTTA_POT_COLOR,
      0.86,
      meta,
    )
    for (const offset of [-0.22, 0, 0.22]) {
      pushLowPolySphere(
        buckets.foliage,
        [
          boxCenter[0] + tangent[0] * offset * width,
          boxCenter[1] + 0.055,
          boxCenter[2] + tangent[2] * offset * width,
        ],
        0.042,
        0.038,
        0.038,
        FOLIAGE_PALETTE[0],
        meta,
        0.024,
        3,
        5,
      )
    }
    pushLowPolySphere(
      buckets.foliage,
      [
        boxCenter[0] + tangent[0] * 0.06,
        boxCenter[1] + 0.078,
        boxCenter[2] + tangent[2] * 0.06,
      ],
      0.028,
      0.026,
      0.028,
      flowerColor,
      meta,
      0.028,
      3,
      4,
    )
  }
}

function buildDoor(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  doorBaseCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  doorColor: THREE.Color,
  meta: VertexMeta,
) {
  const up: Vector3Tuple = [0, 1, 0]
  const doorHeight = 0.42
  const doorWidth = 0.28

  // Threshold stone step
  pushLocalBox(
    buckets.stone,
    [
      doorBaseCenter[0] + outward[0] * 0.06,
      doorBaseCenter[1] + 0.035,
      doorBaseCenter[2] + outward[2] * 0.06,
    ],
    tangent,
    up,
    outward,
    doorWidth * 0.72,
    0.035,
    0.075,
    LIMESTONE_COLOR,
    0.85,
    meta,
    1.0,
  )
  // Recessed timber door panel
  pushLocalBox(
    buckets.trim,
    [
      doorBaseCenter[0] + outward[0] * 0.012,
      doorBaseCenter[1] + doorHeight * 0.5 + 0.03,
      doorBaseCenter[2] + outward[2] * 0.012,
    ],
    tangent,
    up,
    outward,
    doorWidth * 0.46,
    doorHeight * 0.46,
    0.016,
    doorColor,
    0.72,
    meta,
  )
  // Limestone surround arch & jambs
  pushLocalBox(
    buckets.stone,
    [
      doorBaseCenter[0] + outward[0] * 0.022,
      doorBaseCenter[1] + doorHeight + 0.02,
      doorBaseCenter[2] + outward[2] * 0.022,
    ],
    tangent,
    up,
    outward,
    doorWidth * 0.6,
    0.038,
    0.038,
    LIMESTONE_COLOR,
    0.92,
    meta,
  )
  for (const side of [-1, 1]) {
    pushLocalBox(
      buckets.stone,
      [
        doorBaseCenter[0]
          + tangent[0] * side * doorWidth * 0.5
          + outward[0] * 0.018,
        doorBaseCenter[1] + doorHeight * 0.52,
        doorBaseCenter[2]
          + tangent[2] * side * doorWidth * 0.5
          + outward[2] * 0.018,
      ],
      tangent,
      up,
      outward,
      0.03,
      doorHeight * 0.48,
      0.032,
      LIMESTONE_COLOR,
      0.84,
      meta,
    )
  }
  // Tiny porch sconce lantern beside door
  const lampMeta: VertexMeta = { ...meta, isLamp: 1, windowSeed: 0 }
  pushLowPolySphere(
    buckets.window,
    [
      doorBaseCenter[0] + tangent[0] * (doorWidth * 0.72) + outward[0] * 0.052,
      doorBaseCenter[1] + doorHeight * 0.78,
      doorBaseCenter[2] + tangent[2] * (doorWidth * 0.72) + outward[2] * 0.052,
    ],
    0.032,
    0.038,
    0.032,
    LAMP_CORE_COLOR,
    lampMeta,
    0,
    3,
    5,
  )
}

function buildStripedAwning(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  attachCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  stripeColor: THREE.Color,
  width: number,
  meta: VertexMeta,
) {
  const stripeCount = 5
  const stripeWidth = width / stripeCount
  const project = 0.28
  const drop = 0.14

  for (let stripeIndex = 0; stripeIndex < stripeCount; stripeIndex++) {
    const t0 = -width * 0.5 + stripeIndex * stripeWidth
    const t1 = t0 + stripeWidth
    const color = stripeIndex % 2 === 0 ? stripeColor : CREAM_AWNING_COLOR

    const back0: Vector3Tuple = [
      attachCenter[0] + tangent[0] * t0 + outward[0] * 0.01,
      attachCenter[1],
      attachCenter[2] + tangent[2] * t0 + outward[2] * 0.01,
    ]
    const back1: Vector3Tuple = [
      attachCenter[0] + tangent[0] * t1 + outward[0] * 0.01,
      attachCenter[1],
      attachCenter[2] + tangent[2] * t1 + outward[2] * 0.01,
    ]
    const front1: Vector3Tuple = [
      attachCenter[0] + tangent[0] * t1 + outward[0] * project,
      attachCenter[1] - drop,
      attachCenter[2] + tangent[2] * t1 + outward[2] * project,
    ]
    const front0: Vector3Tuple = [
      attachCenter[0] + tangent[0] * t0 + outward[0] * project,
      attachCenter[1] - drop,
      attachCenter[2] + tangent[2] * t0 + outward[2] * project,
    ]
    const valance1: Vector3Tuple = [front1[0], front1[1] - 0.06, front1[2]]
    const valance0: Vector3Tuple = [front0[0], front0[1] - 0.06, front0[2]]

    pushFlatQuad(buckets.trim, back0, back1, front1, front0, color, 1.0, meta, [
      outward[0] * 0.5,
      0.86,
      outward[2] * 0.5,
    ])
    pushFlatQuad(
      buckets.trim,
      front0,
      front1,
      back1,
      back0,
      color,
      0.65,
      meta,
      [-outward[0] * 0.5, -0.86, -outward[2] * 0.5],
    )
    pushFlatQuad(
      buckets.trim,
      valance0,
      valance1,
      front1,
      front0,
      color,
      0.92,
      meta,
      outward,
    )
  }
}

function buildJulietBalcony(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  baseCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  width: number,
  meta: VertexMeta,
) {
  const up: Vector3Tuple = [0, 1, 0]
  const depth = 0.16
  // Stone balcony slab
  pushLocalBox(
    buckets.stone,
    [
      baseCenter[0] + outward[0] * depth * 0.5,
      baseCenter[1],
      baseCenter[2] + outward[2] * depth * 0.5,
    ],
    tangent,
    up,
    outward,
    width * 0.5,
    0.028,
    depth * 0.5,
    LIMESTONE_COLOR,
    0.92,
    meta,
    1.03,
  )
  // Top wrought-iron rail
  pushLocalBox(
    buckets.trim,
    [
      baseCenter[0] + outward[0] * (depth - 0.015),
      baseCenter[1] + 0.17,
      baseCenter[2] + outward[2] * (depth - 0.015),
    ],
    tangent,
    up,
    outward,
    width * 0.49,
    0.012,
    0.012,
    DARK_IRON_COLOR,
    0.88,
    meta,
  )
  // Vertical iron pickets
  for (let picketIndex = -2; picketIndex <= 2; picketIndex++) {
    const offset = (picketIndex / 2) * (width * 0.44)
    pushLocalBox(
      buckets.trim,
      [
        baseCenter[0] + tangent[0] * offset + outward[0] * (depth - 0.015),
        baseCenter[1] + 0.09,
        baseCenter[2] + tangent[2] * offset + outward[2] * (depth - 0.015),
      ],
      tangent,
      up,
      outward,
      0.01,
      0.08,
      0.01,
      DARK_IRON_COLOR,
      0.85,
      meta,
    )
  }
}

function buildRoof(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  wallColor: THREE.Color,
  roofColor: THREE.Color,
  wallTopY: number,
  edgeInsets: [number, number, number, number],
  meta: VertexMeta,
  chimneyOutlets: TownMeshBundle["exactChimneyOutlets"],
  weathervaneAnchors: TownMeshBundle["exactWeathervaneAnchors"],
) {
  const corners = cell.quad.corners
  const random = createSeededRandom(cell.seed + 557)

  const roofInset = (edgeIndex: number) =>
    cell.matchingNeighborHeights[edgeIndex]
      ? 0
      : edgeInsets[edgeIndex] - EAVE_OVERHANG

  const cornerAt = (
    cornerIndex: number,
    y: number,
    overhangAmount: number,
    wobble = 0.7,
  ): Vector3Tuple => {
    const incomingEdge = (cornerIndex + 3) % 4
    const outgoingEdge = cornerIndex
    const insetIncoming = cell.matchingNeighborHeights[incomingEdge]
      ? 0
      : edgeInsets[incomingEdge] - overhangAmount
    const insetOutgoing = cell.matchingNeighborHeights[outgoingEdge]
      ? 0
      : edgeInsets[outgoingEdge] - overhangAmount
    let u = 0
    let v = 0
    if (cornerIndex === 0) {
      u = insetIncoming
      v = insetOutgoing
    } else if (cornerIndex === 1) {
      u = 1 - insetOutgoing
      v = insetIncoming
    } else if (cornerIndex === 2) {
      u = 1 - insetIncoming
      v = 1 - insetOutgoing
    } else {
      u = insetOutgoing
      v = 1 - insetIncoming
    }
    return mapQuadPoint(corners, u, v, y, wobble)
  }

  const addChimney = (heightAboveWall: number) => {
    if (!cell.hasChimney) return
    const chimneyU = 0.28 + random() * 0.44
    const chimneyV = 0.28 + random() * 0.44
    const base = mapQuadPoint(corners, chimneyU, chimneyV, wallTopY - 0.08, 0.3)
    const chimneyHeight = heightAboveWall + 0.36
    const topY = wallTopY + chimneyHeight
    pushAxisBox(
      buckets.stone,
      base[0],
      wallTopY + chimneyHeight * 0.5,
      base[2],
      0.18,
      chimneyHeight,
      0.18,
      LIMESTONE_COLOR,
      0.92,
      meta,
      0.98,
    )
    pushAxisBox(
      buckets.stone,
      base[0],
      topY + 0.03,
      base[2],
      0.24,
      0.06,
      0.24,
      LIMESTONE_COLOR,
      0.95,
      meta,
      1.02,
    )
    pushCylinder(
      buckets.roof,
      base[0],
      topY + 0.06,
      topY + 0.16,
      base[2],
      0.055,
      0.048,
      6,
      TERRACOTTA_POT_COLOR,
      0.9,
      1.0,
      meta,
    )
    chimneyOutlets.push({
      cellIndex: cell.cellIndex,
      x: base[0],
      y: topY + 0.19,
      z: base[2],
      revealOrder: cell.revealOrder,
      phase: random() * Math.PI * 2,
    })
  }

  if (cell.roofStyle === "gable") {
    const ridgeHeight = 0.62 + random() * 0.24
    const ridgeY = wallTopY + ridgeHeight
    const axis = cell.roofAxis

    const eaveY = wallTopY - 0.04
    const r0 = cornerAt(0, eaveY, EAVE_OVERHANG)
    const r1 = cornerAt(1, eaveY, EAVE_OVERHANG)
    const r2 = cornerAt(2, eaveY, EAVE_OVERHANG)
    const r3 = cornerAt(3, eaveY, EAVE_OVERHANG)

    // Wall-top points for stucco gable end triangles
    const w0 = cornerAt(0, wallTopY, 0, 0.5)
    const w1 = cornerAt(1, wallTopY, 0, 0.5)
    const w2 = cornerAt(2, wallTopY, 0, 0.5)
    const w3 = cornerAt(3, wallTopY, 0, 0.5)

    // Mid-ridge points aligned along chosen axis
    const ridgeStart =
      axis === 0
        ? mapQuadPoint(corners, 0.5, roofInset(0), ridgeY, 0.6)
        : mapQuadPoint(corners, roofInset(3), 0.5, ridgeY, 0.6)
    const ridgeEnd =
      axis === 0
        ? mapQuadPoint(corners, 0.5, 1 - roofInset(2), ridgeY, 0.6)
        : mapQuadPoint(corners, 1 - roofInset(1), 0.5, ridgeY, 0.6)
    const gableStart =
      axis === 0
        ? mapQuadPoint(corners, 0.5, edgeInsets[0], ridgeY - 0.04, 0.4)
        : mapQuadPoint(corners, edgeInsets[3], 0.5, ridgeY - 0.04, 0.4)
    const gableEnd =
      axis === 0
        ? mapQuadPoint(corners, 0.5, 1 - edgeInsets[2], ridgeY - 0.04, 0.4)
        : mapQuadPoint(corners, 1 - edgeInsets[1], 0.5, ridgeY - 0.04, 0.4)

    const ridgeColor = shadeColorTuple(roofColor, 1.05)
    const eaveColor = shadeColorTuple(roofColor, 0.78)
    const underEave = shadeColorTuple(TIMBER_COLOR, 0.58)
    const gableShade = shadeColorTuple(wallColor, 0.94)

    if (axis === 0) {
      // Slopes facing edges 1 & 3
      pushQuad(
        buckets.roof,
        r1,
        r2,
        ridgeEnd,
        ridgeStart,
        eaveColor,
        eaveColor,
        ridgeColor,
        ridgeColor,
        meta,
        computeEdgeOutwardNormal(corners, 1),
        1.4,
        1.1,
      )
      pushQuad(
        buckets.roof,
        r3,
        r0,
        ridgeStart,
        ridgeEnd,
        eaveColor,
        eaveColor,
        ridgeColor,
        ridgeColor,
        meta,
        computeEdgeOutwardNormal(corners, 3),
        1.4,
        1.1,
      )
      // Darkened undersides of eaves
      pushQuad(
        buckets.trim,
        r2,
        r1,
        ridgeStart,
        ridgeEnd,
        underEave,
        underEave,
        underEave,
        underEave,
        meta,
        [0, -1, 0],
      )
      pushQuad(
        buckets.trim,
        r0,
        r3,
        ridgeEnd,
        ridgeStart,
        underEave,
        underEave,
        underEave,
        underEave,
        meta,
        [0, -1, 0],
      )
      // Stucco gable triangles
      pushTriangle(
        buckets.stucco,
        w0,
        w1,
        gableStart,
        [0, 0],
        [1, 0],
        [0.5, 1],
        gableShade,
        gableShade,
        gableShade,
        meta,
        computeEdgeOutwardNormal(corners, 0),
      )
      pushTriangle(
        buckets.stucco,
        w2,
        w3,
        gableEnd,
        [0, 0],
        [1, 0],
        [0.5, 1],
        gableShade,
        gableShade,
        gableShade,
        meta,
        computeEdgeOutwardNormal(corners, 2),
      )
    } else {
      // Slopes facing edges 0 & 2
      pushQuad(
        buckets.roof,
        r0,
        r1,
        ridgeEnd,
        ridgeStart,
        eaveColor,
        eaveColor,
        ridgeColor,
        ridgeColor,
        meta,
        computeEdgeOutwardNormal(corners, 0),
        1.4,
        1.1,
      )
      pushQuad(
        buckets.roof,
        r2,
        r3,
        ridgeStart,
        ridgeEnd,
        eaveColor,
        eaveColor,
        ridgeColor,
        ridgeColor,
        meta,
        computeEdgeOutwardNormal(corners, 2),
        1.4,
        1.1,
      )
      pushQuad(
        buckets.trim,
        r1,
        r0,
        ridgeStart,
        ridgeEnd,
        underEave,
        underEave,
        underEave,
        underEave,
        meta,
        [0, -1, 0],
      )
      pushQuad(
        buckets.trim,
        r3,
        r2,
        ridgeEnd,
        ridgeStart,
        underEave,
        underEave,
        underEave,
        underEave,
        meta,
        [0, -1, 0],
      )
      pushTriangle(
        buckets.stucco,
        w3,
        w0,
        gableStart,
        [0, 0],
        [1, 0],
        [0.5, 1],
        gableShade,
        gableShade,
        gableShade,
        meta,
        computeEdgeOutwardNormal(corners, 3),
      )
      pushTriangle(
        buckets.stucco,
        w1,
        w2,
        gableEnd,
        [0, 0],
        [1, 0],
        [0.5, 1],
        gableShade,
        gableShade,
        gableShade,
        meta,
        computeEdgeOutwardNormal(corners, 1),
      )
    }

    // Raised terracotta ridge beam cap
    const ridgeDX = ridgeEnd[0] - ridgeStart[0]
    const ridgeDZ = ridgeEnd[2] - ridgeStart[2]
    const ridgeLen = Math.max(0.01, Math.hypot(ridgeDX, ridgeDZ))
    const ridgeDir: Vector3Tuple = [ridgeDX / ridgeLen, 0, ridgeDZ / ridgeLen]
    const ridgeSide: Vector3Tuple = [-ridgeDir[2], 0, ridgeDir[0]]
    pushLocalBox(
      buckets.roof,
      [
        (ridgeStart[0] + ridgeEnd[0]) * 0.5,
        ridgeY + 0.025,
        (ridgeStart[2] + ridgeEnd[2]) * 0.5,
      ],
      ridgeDir,
      [0, 1, 0],
      ridgeSide,
      ridgeLen * 0.5 + 0.02,
      0.036,
      0.055,
      roofColor,
      1.08,
      meta,
    )

    // Exposed timber rafter tails under open eaves
    const slopedEdges = axis === 0 ? [1, 3] : [0, 2]
    for (const edgeIndex of slopedEdges) {
      if (cell.matchingNeighborHeights[edgeIndex]) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const tangent = computeEdgeTangent(corners, edgeIndex)
      for (const t of [0.24, 0.5, 0.76]) {
        const [u, v] = edgeLocalToUV(edgeIndex, t, edgeInsets[edgeIndex] - 0.02)
        const point = mapQuadPoint(corners, u, v, wallTopY - 0.04, 0.3)
        pushLocalBox(
          buckets.trim,
          point,
          tangent,
          [0, 1, 0],
          outward,
          0.018,
          0.022,
          0.08,
          TIMBER_COLOR,
          0.65,
          meta,
        )
      }
    }

    // Optional charming gable dormer window on taller gable houses
    if (cell.hasDormer) {
      const slopeEdge =
        slopedEdges.find((edge) => cell.exposedWaterEdges[edge])
        ?? slopedEdges[0]
      const outward = computeEdgeOutwardNormal(corners, slopeEdge)
      const tangent = computeEdgeTangent(corners, slopeEdge)
      const [u, v] = edgeLocalToUV(slopeEdge, 0.5, 0.27)
      const dormerCenter = mapQuadPoint(
        corners,
        u,
        v,
        wallTopY + ridgeHeight * 0.34,
        0.2,
      )
      pushLocalBox(
        buckets.stucco,
        dormerCenter,
        tangent,
        [0, 1, 0],
        outward,
        0.17,
        0.16,
        0.22,
        wallColor,
        0.96,
        meta,
      )
      pushLocalBox(
        buckets.roof,
        [dormerCenter[0], dormerCenter[1] + 0.19, dormerCenter[2]],
        tangent,
        [0, 1, 0],
        outward,
        0.21,
        0.045,
        0.26,
        roofColor,
        1.0,
        meta,
      )
      const dormerGlass: VertexMeta = {
        ...meta,
        windowSeed: random(),
        isLamp: 0,
      }
      pushLocalBox(
        buckets.window,
        [
          dormerCenter[0] + outward[0] * 0.225,
          dormerCenter[1],
          dormerCenter[2] + outward[2] * 0.225,
        ],
        tangent,
        [0, 1, 0],
        outward,
        0.095,
        0.095,
        0.012,
        WINDOW_GLASS_COLOR,
        0.9,
        dormerGlass,
      )
    }

    addChimney(ridgeHeight * 0.8)
    return
  }

  if (cell.roofStyle === "hip") {
    const ridgeHeight = 0.56 + random() * 0.22
    const ridgeY = wallTopY + ridgeHeight
    const eaveY = wallTopY - 0.03
    const r0 = cornerAt(0, eaveY, EAVE_OVERHANG)
    const r1 = cornerAt(1, eaveY, EAVE_OVERHANG)
    const r2 = cornerAt(2, eaveY, EAVE_OVERHANG)
    const r3 = cornerAt(3, eaveY, EAVE_OVERHANG)
    const peak = mapQuadPoint(corners, 0.5, 0.5, ridgeY, 0.6)
    const ridgeColor = shadeColorTuple(roofColor, 1.06)
    const eaveColor = shadeColorTuple(roofColor, 0.8)

    pushTriangle(
      buckets.roof,
      r0,
      r1,
      peak,
      [0, 0],
      [1.4, 0],
      [0.7, 1.1],
      eaveColor,
      eaveColor,
      ridgeColor,
      meta,
      computeEdgeOutwardNormal(corners, 0),
    )
    pushTriangle(
      buckets.roof,
      r1,
      r2,
      peak,
      [0, 0],
      [1.4, 0],
      [0.7, 1.1],
      eaveColor,
      eaveColor,
      ridgeColor,
      meta,
      computeEdgeOutwardNormal(corners, 1),
    )
    pushTriangle(
      buckets.roof,
      r2,
      r3,
      peak,
      [0, 0],
      [1.4, 0],
      [0.7, 1.1],
      eaveColor,
      eaveColor,
      ridgeColor,
      meta,
      computeEdgeOutwardNormal(corners, 2),
    )
    pushTriangle(
      buckets.roof,
      r3,
      r0,
      peak,
      [0, 0],
      [1.4, 0],
      [0.7, 1.1],
      eaveColor,
      eaveColor,
      ridgeColor,
      meta,
      computeEdgeOutwardNormal(corners, 3),
    )
    // Flat cap underside
    const underEave = shadeColorTuple(TIMBER_COLOR, 0.58)
    pushQuad(
      buckets.trim,
      r0,
      r3,
      r2,
      r1,
      underEave,
      underEave,
      underEave,
      underEave,
      meta,
      [0, -1, 0],
    )
    // Little brass peak knob
    pushLowPolySphere(
      buckets.trim,
      [peak[0], peak[1] + 0.05, peak[2]],
      0.05,
      0.07,
      0.05,
      roofColor,
      meta,
      0,
      3,
      5,
    )
    addChimney(ridgeHeight * 0.72)
    return
  }

  if (cell.roofStyle === "terrace") {
    // Tiled rooftop terrace with stucco parapet wall & limestone coping
    const t0 = cornerAt(0, wallTopY, 0, 0.4)
    const t1 = cornerAt(1, wallTopY, 0, 0.4)
    const t2 = cornerAt(2, wallTopY, 0, 0.4)
    const t3 = cornerAt(3, wallTopY, 0, 0.4)
    pushFlatQuad(buckets.roof, t0, t1, t2, t3, roofColor, 0.88, meta, [0, 1, 0])

    const parapetHeight = 0.22
    const thick = 0.08
    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      if (cell.matchingNeighborHeights[edgeIndex]) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const [u0O, v0O] = edgeLocalToUV(edgeIndex, 0, edgeInsets[edgeIndex])
      const [u1O, v1O] = edgeLocalToUV(edgeIndex, 1, edgeInsets[edgeIndex])
      const [u0I, v0I] = edgeLocalToUV(
        edgeIndex,
        0,
        edgeInsets[edgeIndex] + thick,
      )
      const [u1I, v1I] = edgeLocalToUV(
        edgeIndex,
        1,
        edgeInsets[edgeIndex] + thick,
      )

      const ob0 = mapQuadPoint(corners, u0O, v0O, wallTopY, 0.4)
      const ob1 = mapQuadPoint(corners, u1O, v1O, wallTopY, 0.4)
      const ot1 = mapQuadPoint(corners, u1O, v1O, wallTopY + parapetHeight, 0.4)
      const ot0 = mapQuadPoint(corners, u0O, v0O, wallTopY + parapetHeight, 0.4)
      const it0 = mapQuadPoint(corners, u0I, v0I, wallTopY + parapetHeight, 0.4)
      const it1 = mapQuadPoint(corners, u1I, v1I, wallTopY + parapetHeight, 0.4)
      const ib0 = mapQuadPoint(corners, u0I, v0I, wallTopY, 0.4)
      const ib1 = mapQuadPoint(corners, u1I, v1I, wallTopY, 0.4)

      pushFlatQuad(
        buckets.stucco,
        ob0,
        ob1,
        ot1,
        ot0,
        wallColor,
        0.96,
        meta,
        outward,
      )
      pushFlatQuad(
        buckets.stone,
        ot0,
        ot1,
        it1,
        it0,
        LIMESTONE_COLOR,
        1.03,
        meta,
        [0, 1, 0],
      )
      pushFlatQuad(buckets.stucco, ib1, ib0, it0, it1, wallColor, 0.82, meta, [
        -outward[0],
        0,
        -outward[2],
      ])
    }

    // Rooftop planter bush for lived-in charm
    const planterPos = mapQuadPoint(corners, 0.5, 0.5, wallTopY, 0.2)
    pushCylinder(
      buckets.trim,
      planterPos[0],
      wallTopY,
      wallTopY + 0.14,
      planterPos[2],
      0.14,
      0.16,
      6,
      TERRACOTTA_POT_COLOR,
      0.88,
      1.0,
      meta,
    )
    pushLowPolySphere(
      buckets.foliage,
      [planterPos[0], wallTopY + 0.28, planterPos[2]],
      0.18,
      0.17,
      0.18,
      FOLIAGE_PALETTE[cell.cellIndex % FOLIAGE_PALETTE.length],
      meta,
      0.036,
      4,
      6,
    )
    return
  }

  if (cell.roofStyle === "dome") {
    const center = mapQuadPoint(corners, 0.5, 0.5, wallTopY, 0.2)
    // Flat cap under drum
    pushFlatQuad(
      buckets.stone,
      cornerAt(0, wallTopY, 0, 0.4),
      cornerAt(1, wallTopY, 0, 0.4),
      cornerAt(2, wallTopY, 0, 0.4),
      cornerAt(3, wallTopY, 0, 0.4),
      LIMESTONE_COLOR,
      0.92,
      meta,
      [0, 1, 0],
    )
    const drumRadius = 0.48
    const drumHeight = 0.42
    pushCylinder(
      buckets.stone,
      center[0],
      wallTopY,
      wallTopY + drumHeight,
      center[2],
      drumRadius,
      drumRadius,
      10,
      LIMESTONE_COLOR,
      0.88,
      1.02,
      meta,
    )
    // Miniature glowing clerestory windows around drum
    const drumGlassMeta: VertexMeta = {
      ...meta,
      windowSeed: random(),
      isLamp: 0.45,
    }
    for (let windowIndex = 0; windowIndex < 6; windowIndex++) {
      const angle = (windowIndex / 6) * Math.PI * 2
      const normal: Vector3Tuple = [Math.cos(angle), 0, Math.sin(angle)]
      const right: Vector3Tuple = [-Math.sin(angle), 0, Math.cos(angle)]
      pushLocalBox(
        buckets.window,
        [
          center[0] + normal[0] * (drumRadius + 0.01),
          wallTopY + drumHeight * 0.52,
          center[2] + normal[2] * (drumRadius + 0.01),
        ],
        right,
        [0, 1, 0],
        normal,
        0.065,
        0.1,
        0.015,
        WINDOW_GLASS_COLOR,
        0.95,
        drumGlassMeta,
      )
    }
    // Cornice ring
    pushCylinder(
      buckets.stone,
      center[0],
      wallTopY + drumHeight - 0.02,
      wallTopY + drumHeight + 0.06,
      center[2],
      drumRadius + 0.055,
      drumRadius + 0.055,
      10,
      LIMESTONE_COLOR,
      0.9,
      1.05,
      meta,
    )
    // Dome cupola (verdigris copper or terracotta)
    const domeColor = cell.domeUseCopper ? COPPER_DOME_COLOR : roofColor
    pushLowPolySphere(
      buckets.roof,
      [center[0], wallTopY + drumHeight + 0.04, center[2]],
      drumRadius + 0.02,
      0.58,
      drumRadius + 0.02,
      domeColor,
      meta,
      0,
      6,
      12,
    )
    // Brass ball finial & spire pin
    pushCylinder(
      buckets.trim,
      center[0],
      wallTopY + drumHeight + 0.58,
      wallTopY + drumHeight + 0.88,
      center[2],
      0.028,
      0.012,
      6,
      BRASS_FINIAL_COLOR,
      0.95,
      1.05,
      meta,
    )
    pushLowPolySphere(
      buckets.trim,
      [center[0], wallTopY + drumHeight + 0.66, center[2]],
      0.065,
      0.065,
      0.065,
      BRASS_FINIAL_COLOR,
      meta,
      0,
      4,
      6,
    )
    return
  }

  // Nordic landmark bell spire ("spire")
  const center = mapQuadPoint(corners, 0.5, 0.5, wallTopY, 0.2)
  pushFlatQuad(
    buckets.stone,
    cornerAt(0, wallTopY, 0, 0.4),
    cornerAt(1, wallTopY, 0, 0.4),
    cornerAt(2, wallTopY, 0, 0.4),
    cornerAt(3, wallTopY, 0, 0.4),
    LIMESTONE_COLOR,
    0.92,
    meta,
    [0, 1, 0],
  )
  // Belfry base with cornice
  pushCylinder(
    buckets.stone,
    center[0],
    wallTopY,
    wallTopY + 0.14,
    center[2],
    0.54,
    0.52,
    8,
    LIMESTONE_COLOR,
    0.88,
    1.02,
    meta,
  )
  // Glowing lantern core inside open belfry gallery
  const belfryMeta: VertexMeta = { ...meta, isLamp: 0.92, windowSeed: 0 }
  pushCylinder(
    buckets.window,
    center[0],
    wallTopY + 0.12,
    wallTopY + 0.62,
    center[2],
    0.26,
    0.24,
    8,
    LAMP_CORE_COLOR,
    1.0,
    1.05,
    belfryMeta,
  )
  // 4 stone corner pillars framing the open lantern gallery
  for (let pillarIndex = 0; pillarIndex < 4; pillarIndex++) {
    const angle = (pillarIndex / 4) * Math.PI * 2 + Math.PI * 0.25
    pushAxisBox(
      buckets.stone,
      center[0] + Math.cos(angle) * 0.36,
      wallTopY + 0.38,
      center[2] + Math.sin(angle) * 0.36,
      0.11,
      0.52,
      0.11,
      LIMESTONE_COLOR,
      0.92,
      meta,
    )
  }
  // Upper lantern gallery cornice
  pushCylinder(
    buckets.stone,
    center[0],
    wallTopY + 0.6,
    wallTopY + 0.72,
    center[2],
    0.48,
    0.54,
    8,
    LIMESTONE_COLOR,
    0.88,
    1.05,
    meta,
  )
  // Two-tier faceted Nordic spire (verdigris copper or slate blue)
  const spireColor = cell.domeUseCopper ? COPPER_DOME_COLOR : SLATE_SPIRE_COLOR
  pushCylinder(
    buckets.roof,
    center[0],
    wallTopY + 0.72,
    wallTopY + 1.18,
    center[2],
    0.5,
    0.22,
    8,
    spireColor,
    0.9,
    1.02,
    meta,
  )
  pushCylinder(
    buckets.roof,
    center[0],
    wallTopY + 1.16,
    wallTopY + 1.88,
    center[2],
    0.24,
    0.025,
    8,
    spireColor,
    0.94,
    1.08,
    meta,
  )
  // Brass orb finial
  pushLowPolySphere(
    buckets.trim,
    [center[0], wallTopY + 1.84, center[2]],
    0.072,
    0.072,
    0.072,
    BRASS_FINIAL_COLOR,
    meta,
    0,
    4,
    6,
  )
  weathervaneAnchors.push({
    cellIndex: cell.cellIndex,
    x: center[0],
    y: wallTopY + 1.94,
    z: center[2],
    revealOrder: cell.revealOrder,
    phase: random() * Math.PI * 2,
  })
}

function buildBuilding(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  meta: VertexMeta,
  chimneyOutlets: TownMeshBundle["exactChimneyOutlets"],
  weathervaneAnchors: TownMeshBundle["exactWeathervaneAnchors"],
) {
  const corners = cell.quad.corners
  const random = createSeededRandom(cell.seed + 101)

  const wallColor = new THREE.Color(cell.palette.wallHex)
  wallColor.offsetHSL(0, 0, cell.colorVariation)
  const roofColor = new THREE.Color(cell.palette.roofHex)
  roofColor.offsetHSL(0, 0, cell.colorVariation * 0.6)
  const shutterColor = new THREE.Color(cell.palette.shutterHex)

  const edgeInsets: [number, number, number, number] = [
    cell.matchingNeighborHeights[0] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[1] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[2] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[3] ? 0 : WALL_OPEN_INSET,
  ]

  const wallTopY = DECK_TOP_Y + cell.storyCount * STORY_HEIGHT

  // Build corner insets cleanly
  const wallPoint = (
    cornerIndex: number,
    y: number,
    wobble = 0.72,
  ): Vector3Tuple => {
    const incomingEdge = (cornerIndex + 3) % 4
    const outgoingEdge = cornerIndex
    const insetIncoming = edgeInsets[incomingEdge]
    const insetOutgoing = edgeInsets[outgoingEdge]
    let u = 0
    let v = 0
    if (cornerIndex === 0) {
      u = insetIncoming
      v = insetOutgoing
    } else if (cornerIndex === 1) {
      u = 1 - insetOutgoing
      v = insetIncoming
    } else if (cornerIndex === 2) {
      u = 1 - insetIncoming
      v = 1 - insetOutgoing
    } else {
      u = insetOutgoing
      v = 1 - insetIncoming
    }
    return mapQuadPoint(corners, u, v, y, wobble)
  }

  // Story-by-story stucco facade with analytical neighbor alley & under-eave baked AO
  for (let floor = 0; floor < cell.storyCount; floor++) {
    const bottomY = DECK_TOP_Y + floor * STORY_HEIGHT
    const topY = bottomY + STORY_HEIGHT
    const isTopFloor = floor === cell.storyCount - 1
    const isGroundFloor = floor === 0

    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      // Skip hidden interior walls buried completely inside a taller/equal neighbor
      if (cell.neighborStoryCounts[edgeIndex] > floor) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const tangent = computeEdgeTangent(corners, edgeIndex)

      const startCorner = edgeIndex
      const endCorner = (edgeIndex + 1) % 4
      const b0 = wallPoint(startCorner, bottomY)
      const b1 = wallPoint(endCorner, bottomY)
      const t1 = wallPoint(endCorner, topY)
      const t0 = wallPoint(startCorner, topY)

      // Analytical alley & overhang occlusion
      const leftNeighbor = cell.neighborStoryCounts[(edgeIndex + 3) % 4]
      const rightNeighbor = cell.neighborStoryCounts[(edgeIndex + 1) % 4]
      const alleyBaseFactor = isGroundFloor ? 0.78 : 0.9
      const topEaveFactor = isTopFloor ? 0.72 : 0.95
      const leftAlley = leftNeighbor > floor ? 0.84 : 1.0
      const rightAlley = rightNeighbor > floor ? 0.84 : 1.0

      const colB0 = shadeColorTuple(wallColor, alleyBaseFactor * leftAlley)
      const colB1 = shadeColorTuple(wallColor, alleyBaseFactor * rightAlley)
      const colT1 = shadeColorTuple(wallColor, topEaveFactor * rightAlley)
      const colT0 = shadeColorTuple(wallColor, topEaveFactor * leftAlley)

      pushQuad(
        buckets.stucco,
        b0,
        b1,
        t1,
        t0,
        colB0,
        colB1,
        colT1,
        colT0,
        meta,
        outward,
        1.2,
        0.8,
      )

      // Subtle stone dado base plinth on ground floor exposed walls
      if (isGroundFloor) {
        const dadoTop = bottomY + 0.16
        const db0 = mapQuadPoint(
          corners,
          ...edgeLocalToUV(
            edgeIndex,
            0,
            Math.max(0, edgeInsets[edgeIndex] - 0.018),
          ),
          bottomY,
          0.4,
        )
        const db1 = mapQuadPoint(
          corners,
          ...edgeLocalToUV(
            edgeIndex,
            1,
            Math.max(0, edgeInsets[edgeIndex] - 0.018),
          ),
          bottomY,
          0.4,
        )
        const dt1 = mapQuadPoint(
          corners,
          ...edgeLocalToUV(
            edgeIndex,
            1,
            Math.max(0, edgeInsets[edgeIndex] - 0.018),
          ),
          dadoTop,
          0.4,
        )
        const dt0 = mapQuadPoint(
          corners,
          ...edgeLocalToUV(
            edgeIndex,
            0,
            Math.max(0, edgeInsets[edgeIndex] - 0.018),
          ),
          dadoTop,
          0.4,
        )
        pushFlatQuad(
          buckets.stone,
          db0,
          db1,
          dt1,
          dt0,
          LIMESTONE_COLOR,
          0.82,
          meta,
          outward,
        )
      }

      // Horizontal cornice / stringcourse between stories (and beneath roof)
      if (
        floor < cell.storyCount - 1
        && (floor === 0 || floor === cell.storyCount - 2)
      ) {
        const [cu0, cv0] = edgeLocalToUV(edgeIndex, 0, edgeInsets[edgeIndex])
        const [cu1, cv1] = edgeLocalToUV(edgeIndex, 1, edgeInsets[edgeIndex])
        const startWorld = mapQuadPoint(corners, cu0, cv0, topY, 0.2)
        const endWorld = mapQuadPoint(corners, cu1, cv1, topY, 0.2)
        const edgeLength = computeEdgeLength(corners, edgeIndex)
        pushLocalBox(
          buckets.stone,
          [
            (startWorld[0] + endWorld[0]) * 0.5 + outward[0] * 0.02,
            topY,
            (startWorld[2] + endWorld[2]) * 0.5 + outward[2] * 0.02,
          ],
          tangent,
          [0, 1, 0],
          outward,
          edgeLength * 0.48,
          0.026,
          0.036,
          LIMESTONE_COLOR,
          0.95,
          meta,
          1.03,
        )
      }

      // Windows, doors, awnings, balconies
      const edgeLength = computeEdgeLength(corners, edgeIndex)
      const bayCount = edgeLength > 1.38 ? 2 : 1
      const bayPositions = bayCount === 2 ? [0.3, 0.7] : [0.5]
      const isWaterOrCourtyard = cell.neighborStoryCounts[edgeIndex] === 0

      for (let bayIndex = 0; bayIndex < bayPositions.length; bayIndex++) {
        const t = bayPositions[bayIndex]
        const [bu, bv] = edgeLocalToUV(edgeIndex, t, edgeInsets[edgeIndex])
        const facadeCenter = mapQuadPoint(
          corners,
          bu,
          bv,
          bottomY + STORY_HEIGHT * 0.52,
          0.1,
        )

        if (
          isGroundFloor
          && isWaterOrCourtyard
          && bayIndex === 0
          && random() < 0.72
        ) {
          const doorBase = mapQuadPoint(corners, bu, bv, bottomY, 0.1)
          buildDoor(buckets, doorBase, tangent, outward, shutterColor, meta)
          if (cell.hasAwning && edgeIndex === cell.awningEdgeIndex) {
            buildStripedAwning(
              buckets,
              [doorBase[0], doorBase[1] + 0.56, doorBase[2]],
              tangent,
              outward,
              bayIndex % 2 === 0 ? roofColor : shutterColor,
              Math.min(0.68, edgeLength * 0.52),
              meta,
            )
          }
        } else {
          const hasFlowerBox = !isGroundFloor && random() < 0.52
          const flowerColor =
            FLOWER_PALETTE[Math.floor(random() * FLOWER_PALETTE.length)]
          buildFacadeWindow(
            buckets,
            facadeCenter,
            tangent,
            outward,
            shutterColor,
            bayCount === 2 ? 0.25 : 0.29,
            0.34,
            hasFlowerBox,
            flowerColor,
            random(),
            meta,
          )
        }
      }

      // Juliet balcony on step-down upper edges
      if (
        cell.stepDownEdges[edgeIndex]
        && floor === cell.storyCount - 1
        && floor >= 1
      ) {
        const [bu, bv] = edgeLocalToUV(edgeIndex, 0.5, edgeInsets[edgeIndex])
        const balconyBase = mapQuadPoint(corners, bu, bv, bottomY + 0.14, 0.1)
        buildJulietBalcony(
          buckets,
          balconyBase,
          tangent,
          outward,
          Math.min(0.62, edgeLength * 0.45),
          meta,
        )
      }
    }

    // Corner limestone quoins on tall landmark towers
    if (cell.storyCount >= 3 && floor % 2 === 0) {
      for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
        const prevOpen =
          cell.neighborStoryCounts[(cornerIndex + 3) % 4] <= floor
        const nextOpen = cell.neighborStoryCounts[cornerIndex] <= floor
        if (!prevOpen || !nextOpen) continue
        const cornerPos = wallPoint(
          cornerIndex,
          bottomY + STORY_HEIGHT * 0.5,
          0.2,
        )
        pushAxisBox(
          buckets.stone,
          cornerPos[0],
          cornerPos[1],
          cornerPos[2],
          0.1,
          0.18,
          0.1,
          LIMESTONE_COLOR,
          0.94,
          meta,
        )
      }
    }
  }

  // Streetlamp perched outside front quay/door
  if (cell.hasStreetLamp && cell.streetLampEdgeIndex !== null) {
    const edgeIndex = cell.streetLampEdgeIndex
    const [lu, lv] = edgeLocalToUV(edgeIndex, 0.85, 0.01)
    const lampPos = mapQuadPoint(corners, lu, lv, DECK_TOP_Y, 0.2)
    buildStreetLamp(buckets, lampPos[0], DECK_TOP_Y, lampPos[2], meta)
  }

  // Waterfront timber pier with submerged pilings & mooring bollard
  if (cell.hasPier && cell.pierEdgeIndex !== null) {
    const edgeIndex = cell.pierEdgeIndex
    const outward = computeEdgeOutwardNormal(corners, edgeIndex)
    const tangent = computeEdgeTangent(corners, edgeIndex)
    const [pu, pv] = edgeLocalToUV(edgeIndex, 0.5, 0)
    const edgeMid = mapQuadPoint(corners, pu, pv, DECK_TOP_Y - 0.12, 0.1)
    const pierLength = 0.72
    const pierWidth = 0.52
    const pierCenter: Vector3Tuple = [
      edgeMid[0] + outward[0] * pierLength * 0.5,
      0.24,
      edgeMid[2] + outward[2] * pierLength * 0.5,
    ]
    // Timber deck planks
    pushLocalBox(
      buckets.trim,
      pierCenter,
      tangent,
      [0, 1, 0],
      outward,
      pierWidth * 0.5,
      0.045,
      pierLength * 0.5,
      LIGHT_WOOD_COLOR,
      0.92,
      meta,
      1.02,
    )
    // Submerged pilings
    for (const side of [-1, 1]) {
      for (const depth of [0.22, 0.62]) {
        const px =
          edgeMid[0]
          + outward[0] * depth
          + tangent[0] * side * (pierWidth * 0.42)
        const pz =
          edgeMid[2]
          + outward[2] * depth
          + tangent[2] * side * (pierWidth * 0.42)
        pushCylinder(
          buckets.trim,
          px,
          SEAWALL_BOTTOM_Y,
          0.4,
          pz,
          0.045,
          0.042,
          6,
          TIMBER_COLOR,
          0.55,
          0.92,
          meta,
        )
      }
    }
    // Iron mooring bollard
    pushCylinder(
      buckets.trim,
      edgeMid[0] + outward[0] * 0.6 + tangent[0] * 0.14,
      0.28,
      0.42,
      edgeMid[2] + outward[2] * 0.6 + tangent[2] * 0.14,
      0.036,
      0.048,
      6,
      DARK_IRON_COLOR,
      0.85,
      1.0,
      meta,
    )
  }

  // Roof & chimneys
  buildRoof(
    cell,
    buckets,
    wallColor,
    roofColor,
    wallTopY,
    edgeInsets,
    meta,
    chimneyOutlets,
    weathervaneAnchors,
  )
}

function buildCanalBridge(
  bridge: CanalBridge,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
) {
  const corners = bridge.quad.corners
  const meta: VertexMeta = {
    cellIndex: bridge.cellIndex,
    revealDelay: bridge.revealOrder * REVEAL_WAVE_SECONDS,
    pivotX: bridge.quad.center.x,
    pivotY: 0.15,
    pivotZ: bridge.quad.center.z,
    windowSeed: 0,
    isLamp: 0,
    swayWeight: 0,
  }

  const [startEdge] = bridge.edgePair
  const spanSegments = 8
  const archHeight = 0.36
  const deckBaseY = DECK_TOP_Y - 0.04
  const halfWidth = 0.32

  for (let segment = 0; segment < spanSegments; segment++) {
    const t0 = segment / spanSegments
    const t1 = (segment + 1) / spanSegments
    const archY0 = deckBaseY + Math.sin(t0 * Math.PI) * archHeight
    const archY1 = deckBaseY + Math.sin(t1 * Math.PI) * archHeight
    const underY0 = 0.08 + Math.sin(t0 * Math.PI) * (archHeight + 0.24)
    const underY1 = 0.08 + Math.sin(t1 * Math.PI) * (archHeight + 0.24)

    const mapSpan = (
      spanT: number,
      acrossOffset: number,
      y: number,
    ): Vector3Tuple => {
      if (startEdge === 0) {
        return mapQuadPoint(corners, 0.5 + acrossOffset, spanT, y, 0.35)
      }
      return mapQuadPoint(corners, spanT, 0.5 + acrossOffset, y, 0.35)
    }

    const lT0 = mapSpan(t0, -halfWidth, archY0)
    const rT0 = mapSpan(t0, halfWidth, archY0)
    const rT1 = mapSpan(t1, halfWidth, archY1)
    const lT1 = mapSpan(t1, -halfWidth, archY1)

    const lB0 = mapSpan(t0, -halfWidth, underY0)
    const rB0 = mapSpan(t0, halfWidth, underY0)
    const rB1 = mapSpan(t1, halfWidth, underY1)
    const lB1 = mapSpan(t1, -halfWidth, underY1)

    // Cobbled arched walkway deck
    pushFlatQuad(
      buckets.stone,
      lT0,
      rT0,
      rT1,
      lT1,
      COBBLESTONE_COLOR,
      0.98,
      meta,
      [0, 1, 0],
    )
    // Arch underside (cool shadow)
    pushFlatQuad(
      buckets.stone,
      rB0,
      lB0,
      lB1,
      rB1,
      LIMESTONE_COLOR,
      0.62,
      meta,
      [0, -1, 0],
    )
    // Left & right stone arch walls
    const dirLeft: Vector3Tuple =
      startEdge === 0
        ? computeEdgeOutwardNormal(corners, 3)
        : computeEdgeOutwardNormal(corners, 0)
    const dirRight: Vector3Tuple = [-dirLeft[0], 0, -dirLeft[2]]
    pushFlatQuad(
      buckets.stone,
      lB0,
      lB1,
      lT1,
      lT0,
      LIMESTONE_COLOR,
      0.88,
      meta,
      dirLeft,
    )
    pushFlatQuad(
      buckets.stone,
      rB1,
      rB0,
      rT0,
      rT1,
      LIMESTONE_COLOR,
      0.88,
      meta,
      dirRight,
    )

    // Low stone side parapets
    const parapetH = 0.14
    pushFlatQuad(
      buckets.stone,
      lT0,
      lT1,
      [lT1[0], lT1[1] + parapetH, lT1[2]],
      [lT0[0], lT0[1] + parapetH, lT0[2]],
      LIMESTONE_COLOR,
      0.96,
      meta,
      dirLeft,
    )
    pushFlatQuad(
      buckets.stone,
      rT1,
      rT0,
      [rT0[0], rT0[1] + parapetH, rT0[2]],
      [rT1[0], rT1[1] + parapetH, rT1[2]],
      LIMESTONE_COLOR,
      0.96,
      meta,
      dirRight,
    )
    pushFlatQuad(
      buckets.stone,
      [lT0[0], lT0[1] + parapetH, lT0[2]],
      [lT1[0], lT1[1] + parapetH, lT1[2]],
      [
        lT1[0] + dirRight[0] * 0.05,
        lT1[1] + parapetH,
        lT1[2] + dirRight[2] * 0.05,
      ],
      [
        lT0[0] + dirRight[0] * 0.05,
        lT0[1] + parapetH,
        lT0[2] + dirRight[2] * 0.05,
      ],
      LIMESTONE_COLOR,
      1.04,
      meta,
      [0, 1, 0],
    )
    pushFlatQuad(
      buckets.stone,
      [rT1[0], rT1[1] + parapetH, rT1[2]],
      [rT0[0], rT0[1] + parapetH, rT0[2]],
      [
        rT0[0] + dirLeft[0] * 0.05,
        rT0[1] + parapetH,
        rT0[2] + dirLeft[2] * 0.05,
      ],
      [
        rT1[0] + dirLeft[0] * 0.05,
        rT1[1] + parapetH,
        rT1[2] + dirLeft[2] * 0.05,
      ],
      LIMESTONE_COLOR,
      1.04,
      meta,
      [0, 1, 0],
    )
  }
}

function buildClothesline(
  line: AlleyClothesline,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
) {
  const random = createSeededRandom(line.seed + 881)
  const meta: VertexMeta = {
    cellIndex: -1,
    revealDelay: line.revealOrder * REVEAL_WAVE_SECONDS + 0.35,
    pivotX: (line.startPoint.x + line.endPoint.x) * 0.5,
    pivotY: line.height,
    pivotZ: (line.startPoint.z + line.endPoint.z) * 0.5,
    windowSeed: 0,
    isLamp: 0,
    swayWeight: 0.06,
  }

  const dx = line.endPoint.x - line.startPoint.x
  const dz = line.endPoint.z - line.startPoint.z
  const len = Math.max(0.01, Math.hypot(dx, dz))
  const dir: Vector3Tuple = [dx / len, 0, dz / len]
  const side: Vector3Tuple = [-dir[2], 0, dir[0]]

  const flagCount = 6
  const sag = 0.22
  for (let index = 0; index < flagCount; index++) {
    const t0 = 0.16 + (index / flagCount) * 0.68
    const t1 = t0 + 0.09
    const y0 = line.height - Math.sin(t0 * Math.PI) * sag
    const y1 = line.height - Math.sin(t1 * Math.PI) * sag
    const drop = 0.15 + random() * 0.06

    const pTop0: Vector3Tuple = [
      line.startPoint.x + dx * t0,
      y0,
      line.startPoint.z + dz * t0,
    ]
    const pTop1: Vector3Tuple = [
      line.startPoint.x + dx * t1,
      y1,
      line.startPoint.z + dz * t1,
    ]
    const pBot1: Vector3Tuple = [pTop1[0], y1 - drop, pTop1[2]]
    const pBot0: Vector3Tuple = [pTop0[0], y0 - drop, pTop0[2]]

    const clothColor =
      LAUNDRY_PALETTE[
        (index + Math.floor(random() * 6)) % LAUNDRY_PALETTE.length
      ]
    const col = shadeColorTuple(clothColor, 0.98)
    // Two-sided fluttering cloth flag (bottom sways more than pinned top edge)
    pushTriangle(
      buckets.foliage,
      pTop0,
      pTop1,
      pBot1,
      [0, 1],
      [1, 1],
      [1, 0],
      col,
      col,
      col,
      meta,
      side,
      0.02,
      0.02,
      0.09,
    )
    pushTriangle(
      buckets.foliage,
      pTop0,
      pBot1,
      pBot0,
      [0, 1],
      [1, 0],
      [0, 0],
      col,
      col,
      col,
      meta,
      side,
      0.02,
      0.09,
      0.09,
    )
    pushTriangle(
      buckets.foliage,
      pTop1,
      pTop0,
      pBot1,
      [1, 1],
      [0, 1],
      [1, 0],
      col,
      col,
      col,
      meta,
      [-side[0], 0, -side[2]],
      0.02,
      0.02,
      0.09,
    )
    pushTriangle(
      buckets.foliage,
      pBot1,
      pTop0,
      pBot0,
      [1, 0],
      [0, 1],
      [0, 0],
      col,
      col,
      col,
      meta,
      [-side[0], 0, -side[2]],
      0.09,
      0.02,
      0.09,
    )
  }

  // Thin line connecting the two houses
  const cordSteps = 8
  for (let step = 0; step < cordSteps; step++) {
    const t0 = step / cordSteps
    const t1 = (step + 1) / cordSteps
    const y0 = line.height - Math.sin(t0 * Math.PI) * sag
    const y1 = line.height - Math.sin(t1 * Math.PI) * sag
    const midX = line.startPoint.x + dx * ((t0 + t1) * 0.5)
    const midZ = line.startPoint.z + dz * ((t0 + t1) * 0.5)
    pushLocalBox(
      buckets.trim,
      [midX, (y0 + y1) * 0.5, midZ],
      dir,
      [0, 1, 0],
      side,
      (len / cordSteps) * 0.52,
      0.008,
      0.008,
      DARK_IRON_COLOR,
      0.7,
      { ...meta, swayWeight: 0.018 },
    )
  }
}

function appendPickingCell(
  positions: number[],
  triangleToCellIndex: number[],
  cell: TownCell,
) {
  const topY =
    cell.kind === "building"
      ? DECK_TOP_Y + cell.storyCount * STORY_HEIGHT + 0.5
      : DECK_TOP_Y + 0.1
  const bottomY = 0
  const corners = cell.quad.corners

  const addTri = (a: Vector3Tuple, b: Vector3Tuple, c: Vector3Tuple) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    triangleToCellIndex.push(cell.cellIndex)
  }

  const t0: Vector3Tuple = [corners[0].x, topY, corners[0].z]
  const t1: Vector3Tuple = [corners[1].x, topY, corners[1].z]
  const t2: Vector3Tuple = [corners[2].x, topY, corners[2].z]
  const t3: Vector3Tuple = [corners[3].x, topY, corners[3].z]
  const b0: Vector3Tuple = [corners[0].x, bottomY, corners[0].z]
  const b1: Vector3Tuple = [corners[1].x, bottomY, corners[1].z]
  const b2: Vector3Tuple = [corners[2].x, bottomY, corners[2].z]
  const b3: Vector3Tuple = [corners[3].x, bottomY, corners[3].z]

  // Top face
  addTri(t0, t1, t2)
  addTri(t0, t2, t3)
  // 4 sides
  addTri(b0, b1, t1)
  addTri(b0, t1, t0)
  addTri(b1, b2, t2)
  addTri(b1, t2, t1)
  addTri(b2, b3, t3)
  addTri(b2, t3, t2)
  addTri(b3, b0, t0)
  addTri(b3, t0, t3)
}

export function buildTownMeshes(model: TownModel): TownMeshBundle {
  const buckets: Record<MaterialBucketName, GeometryBucketBuilder> = {
    stucco: createBucketBuilder(),
    roof: createBucketBuilder(),
    stone: createBucketBuilder(),
    trim: createBucketBuilder(),
    window: createBucketBuilder(),
    foliage: createBucketBuilder(),
  }

  const pickingPositions: number[] = []
  const triangleToCellIndex: number[] = []
  const exactChimneyOutlets: TownMeshBundle["exactChimneyOutlets"] = []
  const exactWeathervaneAnchors: TownMeshBundle["exactWeathervaneAnchors"] = []

  for (const cell of model.cells) {
    if (cell.kind === "water") continue
    const meta: VertexMeta = {
      cellIndex: cell.cellIndex,
      revealDelay: cell.revealOrder * REVEAL_WAVE_SECONDS,
      pivotX: cell.quad.center.x,
      pivotY: 0.0,
      pivotZ: cell.quad.center.z,
      windowSeed: 0,
      isLamp: 0,
      swayWeight: 0,
    }

    buildPlinthAndCourtyard(cell, buckets, meta)
    if (cell.kind === "building") {
      buildBuilding(
        cell,
        buckets,
        meta,
        exactChimneyOutlets,
        exactWeathervaneAnchors,
      )
    }
    appendPickingCell(pickingPositions, triangleToCellIndex, cell)
  }

  for (const bridge of model.bridges) {
    buildCanalBridge(bridge, buckets)
  }

  for (const line of model.clotheslines) {
    buildClothesline(line, buckets)
  }

  const pickingGeometry = new THREE.BufferGeometry()
  pickingGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(pickingPositions, 3),
  )
  pickingGeometry.computeBoundingSphere()

  return {
    buckets: {
      stucco: finalizeBucket(buckets.stucco),
      roof: finalizeBucket(buckets.roof),
      stone: finalizeBucket(buckets.stone),
      trim: finalizeBucket(buckets.trim),
      window: finalizeBucket(buckets.window),
      foliage: finalizeBucket(buckets.foliage),
    },
    pickingGeometry,
    triangleToCellIndex: Int32Array.from(triangleToCellIndex),
    exactChimneyOutlets,
    exactWeathervaneAnchors,
  }
}

export function disposeTownMeshBundle(bundle: TownMeshBundle) {
  for (const geometry of Object.values(bundle.buckets)) {
    geometry.dispose()
  }
  bundle.pickingGeometry.dispose()
}

export function buildRowboatGeometry(
  hullHex: string,
  stripeHex: string,
): THREE.BufferGeometry {
  const builder = createBucketBuilder()
  const meta: VertexMeta = {
    cellIndex: -1,
    revealDelay: 0,
    pivotX: 0,
    pivotY: 0,
    pivotZ: 0,
    windowSeed: 0,
    isLamp: 0,
    swayWeight: 0,
  }
  const hullColor = new THREE.Color(hullHex)
  const stripeColor = new THREE.Color(stripeHex)
  // Tapered canoe-like hull
  pushAxisBox(builder, 0, 0.04, 0, 0.24, 0.12, 0.56, hullColor, 0.94, meta, 1.0)
  pushAxisBox(
    builder,
    0,
    0.055,
    0.34,
    0.14,
    0.12,
    0.16,
    hullColor,
    0.95,
    meta,
    1.0,
  )
  pushAxisBox(
    builder,
    0,
    0.055,
    -0.34,
    0.14,
    0.12,
    0.16,
    hullColor,
    0.95,
    meta,
    1.0,
  )
  // Accent gunwale stripe
  pushAxisBox(
    builder,
    0,
    0.11,
    0,
    0.26,
    0.032,
    0.58,
    stripeColor,
    1.0,
    meta,
    1.05,
  )
  // Timber thwarts (bench seats)
  pushAxisBox(
    builder,
    0,
    0.095,
    0.1,
    0.22,
    0.024,
    0.075,
    LIGHT_WOOD_COLOR,
    0.92,
    meta,
  )
  pushAxisBox(
    builder,
    0,
    0.095,
    -0.1,
    0.22,
    0.024,
    0.075,
    LIGHT_WOOD_COLOR,
    0.92,
    meta,
  )
  return finalizeBucket(builder)
}
