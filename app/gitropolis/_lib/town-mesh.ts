import * as THREE from "three"
import { match } from "ts-pattern"
import type {
  AllYearsCombineMode,
  YearContributions,
  YearSelection,
} from "../_components/types"
import { buildTownModelForSelection, DECK_TOP_Y, STORY_HEIGHT } from "./town-grammar"
import { createSeededRandom } from "./town-grid"
import {
  type ExactOutletAnchor,
  INSTANCE_PROTOTYPE_SPECIFICATIONS,
  type InstancePrototypeIdentifier,
  type MaterialBucketName,
  type PackedBucketData,
  type PackedInstanceBatch,
  type PackedTownBuildResult,
} from "./town-packed-types"
import { computeCoastlineSignedDistanceFieldData } from "./town-textures"
import type {
  AlleyClothesline,
  CanalBridge,
  Point2D,
  TownBuildingStyle,
  TownCell,
  TownModel,
} from "./town-types"

export type { MaterialBucketName } from "./town-packed-types"

export type TownMeshBundle = {
  buckets: Record<MaterialBucketName, THREE.BufferGeometry>
  instanceBatches: PackedInstanceBatch[]
  exactChimneyOutlets: ExactOutletAnchor[]
  exactWeathervaneAnchors: ExactOutletAnchor[]
}

export type InstancePrototypeEntry = {
  bucket: MaterialBucketName
  castShadow: boolean
  hasInstanceColor: boolean
  geometry: THREE.BufferGeometry
}

export type InstancePrototypeRegistry = Record<
  InstancePrototypeIdentifier,
  InstancePrototypeEntry
>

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

const BOX_FACE_FRONT = 1
const BOX_FACE_BACK = 2
const BOX_FACE_RIGHT = 4
const BOX_FACE_LEFT = 8
const BOX_FACE_TOP = 16
const BOX_FACE_BOTTOM = 32
const BOX_ALL_FACES = 63
const BOX_FACE_NO_BACK = BOX_ALL_FACES & ~BOX_FACE_BACK

const WHITE_COLOR = new THREE.Color("#ffffff")
const COASTAL_WINDOW_REF_WIDTH = 0.27
const COASTAL_WINDOW_REF_HEIGHT = 0.34
const COASTAL_BALCONY_REF_WIDTH = 0.62
const KYOTO_WINDOW_REF_WIDTH = 0.34
const KYOTO_WINDOW_REF_HEIGHT = 0.36

class GrowableFloat32Buffer {
  private data: Float32Array
  length = 0

  constructor(initialCapacity = 256) {
    this.data = new Float32Array(Math.max(16, initialCapacity))
  }

  private ensureCapacity(additional: number) {
    const required = this.length + additional
    if (required <= this.data.length) return
    let nextCapacity = this.data.length * 2
    while (nextCapacity < required) {
      nextCapacity *= 2
    }
    const next = new Float32Array(nextCapacity)
    next.set(this.data.subarray(0, this.length))
    this.data = next
  }

  push1(value: number) {
    this.ensureCapacity(1)
    this.data[this.length++] = value
  }

  push2(first: number, second: number) {
    this.ensureCapacity(2)
    this.data[this.length++] = first
    this.data[this.length++] = second
  }

  push3(first: number, second: number, third: number) {
    this.ensureCapacity(3)
    this.data[this.length++] = first
    this.data[this.length++] = second
    this.data[this.length++] = third
  }

  push16(
    m0: number,
    m1: number,
    m2: number,
    m3: number,
    m4: number,
    m5: number,
    m6: number,
    m7: number,
    m8: number,
    m9: number,
    m10: number,
    m11: number,
    m12: number,
    m13: number,
    m14: number,
    m15: number,
  ) {
    this.ensureCapacity(16)
    const offset = this.length
    this.data[offset] = m0
    this.data[offset + 1] = m1
    this.data[offset + 2] = m2
    this.data[offset + 3] = m3
    this.data[offset + 4] = m4
    this.data[offset + 5] = m5
    this.data[offset + 6] = m6
    this.data[offset + 7] = m7
    this.data[offset + 8] = m8
    this.data[offset + 9] = m9
    this.data[offset + 10] = m10
    this.data[offset + 11] = m11
    this.data[offset + 12] = m12
    this.data[offset + 13] = m13
    this.data[offset + 14] = m14
    this.data[offset + 15] = m15
    this.length = offset + 16
  }

  toTrimmedArray(): Float32Array {
    return this.data.slice(0, this.length)
  }
}

class GrowableUint32Buffer {
  private data: Uint32Array
  length = 0

  constructor(initialCapacity = 256) {
    this.data = new Uint32Array(Math.max(16, initialCapacity))
  }

  private ensureCapacity(additional: number) {
    const required = this.length + additional
    if (required <= this.data.length) return
    let nextCapacity = this.data.length * 2
    while (nextCapacity < required) {
      nextCapacity *= 2
    }
    const next = new Uint32Array(nextCapacity)
    next.set(this.data.subarray(0, this.length))
    this.data = next
  }

  push3(first: number, second: number, third: number) {
    this.ensureCapacity(3)
    this.data[this.length++] = first
    this.data[this.length++] = second
    this.data[this.length++] = third
  }

  push6(
    i0: number,
    i1: number,
    i2: number,
    i3: number,
    i4: number,
    i5: number,
  ) {
    this.ensureCapacity(6)
    const offset = this.length
    this.data[offset] = i0
    this.data[offset + 1] = i1
    this.data[offset + 2] = i2
    this.data[offset + 3] = i3
    this.data[offset + 4] = i4
    this.data[offset + 5] = i5
    this.length = offset + 6
  }

  toTrimmedArray(): Uint32Array {
    return this.data.slice(0, this.length)
  }
}

type GeometryBucketBuilder = {
  positions: GrowableFloat32Buffer
  normals: GrowableFloat32Buffer
  uvs: GrowableFloat32Buffer
  colors: GrowableFloat32Buffer
  cellIndices: GrowableFloat32Buffer
  revealDelays: GrowableFloat32Buffer
  pivots: GrowableFloat32Buffer
  windowSeeds: GrowableFloat32Buffer
  lampFlags: GrowableFloat32Buffer
  swayWeights: GrowableFloat32Buffer
  indices: GrowableUint32Buffer
  vertexCount: number
}

type InstanceBatchBuilder = {
  count: number
  matrices: GrowableFloat32Buffer
  colors: GrowableFloat32Buffer | null
  cellIndices: GrowableFloat32Buffer
  revealDelays: GrowableFloat32Buffer
  pivots: GrowableFloat32Buffer
  windowSeeds: GrowableFloat32Buffer
}

type InstanceBatchCollector = Map<
  InstancePrototypeIdentifier,
  InstanceBatchBuilder
>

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

// Kyoto Canal palette constants
const KYOTO_ISHIGAKI_DARK = new THREE.Color("#4e5953")
const KYOTO_ISHIGAKI_MID = new THREE.Color("#6c706e")
const KYOTO_ISHIGAKI_TOP = new THREE.Color("#8d8b84")
const KYOTO_YAKISUGI = new THREE.Color("#362e2a")
const KYOTO_CEDAR = new THREE.Color("#694a35")
const KYOTO_KAWARA = new THREE.Color("#2d343d")
const KYOTO_VERMILION = new THREE.Color("#b83c2c")
const KYOTO_SHOJI_PAPER = new THREE.Color("#f0e6cf")
const KYOTO_CHOCHIN_RED = new THREE.Color("#e04836")
const KYOTO_CHOCHIN_CREAM = new THREE.Color("#fff1cc")
const KYOTO_GRAVEL = new THREE.Color("#d4cec0")
const KYOTO_BRONZE = new THREE.Color("#c29b54")
const KYOTO_KOI_WATER = new THREE.Color("#3d8b8e")
const KYOTO_SAKURA_PALETTE = [
  new THREE.Color("#f2b5c4"),
  new THREE.Color("#f7cdd8"),
  new THREE.Color("#e691a8"),
]
const KYOTO_MAPLE_PALETTE = [
  new THREE.Color("#d96b43"),
  new THREE.Color("#c95136"),
  new THREE.Color("#e38b4f"),
]

// Neo-Harbor Cyberpunk palette constants
const NEO_BASALT_DARK = new THREE.Color("#1a212c")
const NEO_CONCRETE_MID = new THREE.Color("#2c3545")
const NEO_STEEL_TOP = new THREE.Color("#3a4454")
const NEO_DARK_STEEL = new THREE.Color("#1f2733")
const NEO_DECK_PLATE = new THREE.Color("#2b3340")
const NEO_RIBBON_GLASS = new THREE.Color("#1a3347")
const NEO_SOLAR_CELL = new THREE.Color("#163952")
const NEO_CYAN = new THREE.Color("#22e6ff")
const NEO_MAGENTA = new THREE.Color("#ff3d9a")
const NEO_AMBER = new THREE.Color("#ffb020")
const NEO_MINT = new THREE.Color("#36f5a3")
const NEO_VIOLET = new THREE.Color("#b46bff")
const NEO_NEON_PALETTE = [
  NEO_CYAN,
  NEO_MAGENTA,
  NEO_AMBER,
  NEO_MINT,
  NEO_VIOLET,
]
const NEO_SYNTH_FOLIAGE = [
  new THREE.Color("#28a882"),
  new THREE.Color("#35c9a0"),
  new THREE.Color("#1f8772"),
]

function createBucketBuilder(initialVertices = 1024): GeometryBucketBuilder {
  return {
    positions: new GrowableFloat32Buffer(initialVertices * 3),
    normals: new GrowableFloat32Buffer(initialVertices * 3),
    uvs: new GrowableFloat32Buffer(initialVertices * 2),
    colors: new GrowableFloat32Buffer(initialVertices * 3),
    cellIndices: new GrowableFloat32Buffer(initialVertices),
    revealDelays: new GrowableFloat32Buffer(initialVertices),
    pivots: new GrowableFloat32Buffer(initialVertices * 3),
    windowSeeds: new GrowableFloat32Buffer(initialVertices),
    lampFlags: new GrowableFloat32Buffer(initialVertices),
    swayWeights: new GrowableFloat32Buffer(initialVertices),
    indices: new GrowableUint32Buffer(initialVertices * 2),
    vertexCount: 0,
  }
}

function createInstanceBatchCollector(): InstanceBatchCollector {
  return new Map()
}

function pushInstance(
  collector: InstanceBatchCollector,
  prototypeIdentifier: InstancePrototypeIdentifier,
  center: Vector3Tuple,
  right: Vector3Tuple,
  up: Vector3Tuple,
  forward: Vector3Tuple,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  meta: VertexMeta,
  color?: THREE.Color,
  windowSeedOverride?: number,
) {
  let builder = collector.get(prototypeIdentifier)
  if (!builder) {
    const specification =
      INSTANCE_PROTOTYPE_SPECIFICATIONS[prototypeIdentifier]
    builder = {
      count: 0,
      matrices: new GrowableFloat32Buffer(64 * 16),
      colors: specification.hasInstanceColor
        ? new GrowableFloat32Buffer(64 * 3)
        : null,
      cellIndices: new GrowableFloat32Buffer(64),
      revealDelays: new GrowableFloat32Buffer(64),
      pivots: new GrowableFloat32Buffer(64 * 3),
      windowSeeds: new GrowableFloat32Buffer(64),
    }
    collector.set(prototypeIdentifier, builder)
  }

  builder.matrices.push16(
    right[0] * scaleX,
    right[1] * scaleX,
    right[2] * scaleX,
    0,
    up[0] * scaleY,
    up[1] * scaleY,
    up[2] * scaleY,
    0,
    forward[0] * scaleZ,
    forward[1] * scaleZ,
    forward[2] * scaleZ,
    0,
    center[0],
    center[1],
    center[2],
    1,
  )
  if (builder.colors) {
    if (color) {
      builder.colors.push3(color.r, color.g, color.b)
    } else {
      builder.colors.push3(1, 1, 1)
    }
  }
  builder.cellIndices.push1(meta.cellIndex)
  builder.revealDelays.push1(meta.revealDelay)
  builder.pivots.push3(meta.pivotX, meta.pivotY, meta.pivotZ)
  builder.windowSeeds.push1(windowSeedOverride ?? meta.windowSeed)
  builder.count += 1
}

function packInstanceBatches(
  collector: InstanceBatchCollector,
): PackedInstanceBatch[] {
  const batches: PackedInstanceBatch[] = []
  for (const [prototypeIdentifier, builder] of collector.entries()) {
    if (builder.count === 0) continue
    batches.push({
      prototypeIdentifier,
      count: builder.count,
      matrices: builder.matrices.toTrimmedArray(),
      colors: builder.colors ? builder.colors.toTrimmedArray() : null,
      cellIndices: builder.cellIndices.toTrimmedArray(),
      revealDelays: builder.revealDelays.toTrimmedArray(),
      pivots: builder.pivots.toTrimmedArray(),
      windowSeeds: builder.windowSeeds.toTrimmedArray(),
    })
  }
  return batches
}

function packBucket(builder: GeometryBucketBuilder): PackedBucketData {
  return {
    positions: builder.positions.toTrimmedArray(),
    normals: builder.normals.toTrimmedArray(),
    uvs: builder.uvs.toTrimmedArray(),
    colors: builder.colors.toTrimmedArray(),
    cellIndices: builder.cellIndices.toTrimmedArray(),
    revealDelays: builder.revealDelays.toTrimmedArray(),
    pivots: builder.pivots.toTrimmedArray(),
    windowSeeds: builder.windowSeeds.toTrimmedArray(),
    lampFlags: builder.lampFlags.toTrimmedArray(),
    swayWeights: builder.swayWeights.toTrimmedArray(),
    indices: builder.indices.toTrimmedArray(),
  }
}

export function unpackBucketGeometry(
  packed: PackedBucketData,
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(packed.positions, 3))
  geometry.setAttribute("normal", new THREE.BufferAttribute(packed.normals, 3))
  geometry.setAttribute("uv", new THREE.BufferAttribute(packed.uvs, 2))
  geometry.setAttribute("color", new THREE.BufferAttribute(packed.colors, 3))
  geometry.setAttribute(
    "aCellIndex",
    new THREE.BufferAttribute(packed.cellIndices, 1),
  )
  geometry.setAttribute(
    "aRevealDelay",
    new THREE.BufferAttribute(packed.revealDelays, 1),
  )
  geometry.setAttribute("aPivot", new THREE.BufferAttribute(packed.pivots, 3))
  geometry.setAttribute(
    "aWindowSeed",
    new THREE.BufferAttribute(packed.windowSeeds, 1),
  )
  geometry.setAttribute(
    "aIsLamp",
    new THREE.BufferAttribute(packed.lampFlags, 1),
  )
  geometry.setAttribute(
    "aSwayWeight",
    new THREE.BufferAttribute(packed.swayWeights, 1),
  )
  geometry.setIndex(new THREE.BufferAttribute(packed.indices, 1))
  geometry.computeBoundingSphere()
  return geometry
}

function finalizeBucket(builder: GeometryBucketBuilder): THREE.BufferGeometry {
  return unpackBucketGeometry(packBucket(builder))
}

function normalizeNormal(
  normalX: number,
  normalY: number,
  normalZ: number,
): Vector3Tuple {
  const length = Math.hypot(normalX, normalY, normalZ)
  if (length < 1e-8) return [0, 1, 0]
  return [normalX / length, normalY / length, normalZ / length]
}

function pushVertex(
  bucket: GeometryBucketBuilder,
  point: Vector3Tuple,
  normal: Vector3Tuple,
  uv: UvTuple,
  red: number,
  green: number,
  blue: number,
  meta: VertexMeta,
  swayOverride?: number,
): number {
  const index = bucket.vertexCount++
  bucket.positions.push3(point[0], point[1], point[2])
  bucket.normals.push3(normal[0], normal[1], normal[2])
  bucket.uvs.push2(uv[0], uv[1])
  bucket.colors.push3(red, green, blue)
  bucket.cellIndices.push1(meta.cellIndex)
  bucket.revealDelays.push1(meta.revealDelay)
  bucket.pivots.push3(meta.pivotX, meta.pivotY, meta.pivotZ)
  bucket.windowSeeds.push1(meta.windowSeed)
  bucket.lampFlags.push1(meta.isLamp)
  bucket.swayWeights.push1(swayOverride ?? meta.swayWeight)
  return index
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
  const rawNormal = computeFaceNormal(first, second, third)
  let shouldFlip = false
  if (expectedNormal) {
    const dot =
      rawNormal[0] * expectedNormal[0]
      + rawNormal[1] * expectedNormal[1]
      + rawNormal[2] * expectedNormal[2]
    if (dot < 0) shouldFlip = true
  }

  const unitNormal = shouldFlip
    ? normalizeNormal(-rawNormal[0], -rawNormal[1], -rawNormal[2])
    : normalizeNormal(rawNormal[0], rawNormal[1], rawNormal[2])

  const i0 = pushVertex(
    bucket,
    first,
    unitNormal,
    uvFirst,
    colorFirst[0],
    colorFirst[1],
    colorFirst[2],
    meta,
    swayFirst,
  )
  if (shouldFlip) {
    const i1 = pushVertex(
      bucket,
      third,
      unitNormal,
      uvThird,
      colorThird[0],
      colorThird[1],
      colorThird[2],
      meta,
      swayThird,
    )
    const i2 = pushVertex(
      bucket,
      second,
      unitNormal,
      uvSecond,
      colorSecond[0],
      colorSecond[1],
      colorSecond[2],
      meta,
      swaySecond,
    )
    bucket.indices.push3(i0, i1, i2)
  } else {
    const i1 = pushVertex(
      bucket,
      second,
      unitNormal,
      uvSecond,
      colorSecond[0],
      colorSecond[1],
      colorSecond[2],
      meta,
      swaySecond,
    )
    const i2 = pushVertex(
      bucket,
      third,
      unitNormal,
      uvThird,
      colorThird[0],
      colorThird[1],
      colorThird[2],
      meta,
      swayThird,
    )
    bucket.indices.push3(i0, i1, i2)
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
  let rawNormal = computeFaceNormal(first, second, third)
  const rawLengthSquared =
    rawNormal[0] * rawNormal[0]
    + rawNormal[1] * rawNormal[1]
    + rawNormal[2] * rawNormal[2]
  if (rawLengthSquared < 1e-12) {
    rawNormal = computeFaceNormal(first, third, fourth)
  }

  let shouldFlip = false
  if (expectedNormal) {
    const dot =
      rawNormal[0] * expectedNormal[0]
      + rawNormal[1] * expectedNormal[1]
      + rawNormal[2] * expectedNormal[2]
    if (dot < 0) shouldFlip = true
  }

  const unitNormal = shouldFlip
    ? normalizeNormal(-rawNormal[0], -rawNormal[1], -rawNormal[2])
    : normalizeNormal(rawNormal[0], rawNormal[1], rawNormal[2])

  const uvFirst: UvTuple = [0, 0]
  const uvSecond: UvTuple = [uvScaleX, 0]
  const uvThird: UvTuple = [uvScaleX, uvScaleY]
  const uvFourth: UvTuple = [0, uvScaleY]

  const i0 = pushVertex(
    bucket,
    first,
    unitNormal,
    uvFirst,
    colorFirst[0],
    colorFirst[1],
    colorFirst[2],
    meta,
  )
  const i1 = pushVertex(
    bucket,
    second,
    unitNormal,
    uvSecond,
    colorSecond[0],
    colorSecond[1],
    colorSecond[2],
    meta,
  )
  const i2 = pushVertex(
    bucket,
    third,
    unitNormal,
    uvThird,
    colorThird[0],
    colorThird[1],
    colorThird[2],
    meta,
  )
  const i3 = pushVertex(
    bucket,
    fourth,
    unitNormal,
    uvFourth,
    colorFourth[0],
    colorFourth[1],
    colorFourth[2],
    meta,
  )

  if (shouldFlip) {
    bucket.indices.push6(i0, i3, i2, i0, i2, i1)
  } else {
    bucket.indices.push6(i0, i1, i2, i0, i2, i3)
  }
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
  faceMask = BOX_ALL_FACES,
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
  if (faceMask & BOX_FACE_FRONT) {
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
  }
  // -forward
  if (faceMask & BOX_FACE_BACK) {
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
  }
  // +right
  if (faceMask & BOX_FACE_RIGHT) {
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
  }
  // -right
  if (faceMask & BOX_FACE_LEFT) {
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
  }
  // +up
  if (faceMask & BOX_FACE_TOP) {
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
  }
  // -up
  if (faceMask & BOX_FACE_BOTTOM) {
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
  const rowStride = lonSegments + 1
  const baseVertexIndex = bucket.vertexCount
  const invRadiusX = radiusX > 1e-6 ? 1 / radiusX : 1
  const invRadiusY = radiusY > 1e-6 ? 1 / radiusY : 1
  const invRadiusZ = radiusZ > 1e-6 ? 1 / radiusZ : 1

  for (let lat = 0; lat <= latSegments; lat++) {
    const phi = (lat / latSegments) * Math.PI
    const sinPhi = Math.sin(phi)
    const cosPhi = Math.cos(phi)
    // Bottom of canopy puff darker, sunlit crown brighter
    const occlusion = 0.68 + 0.34 * ((cosPhi + 1) * 0.5)
    const sway = swayAmount * Math.max(0, 0.3 + 0.7 * ((cosPhi + 1) * 0.5))
    const ringColor = shadeColorTuple(color, occlusion)
    const vCoord = lat / latSegments

    for (let lon = 0; lon <= lonSegments; lon++) {
      const theta = (lon / lonSegments) * Math.PI * 2
      const cosTheta = Math.cos(theta)
      const sinTheta = Math.sin(theta)
      const localX = sinPhi * cosTheta * radiusX
      const localY = cosPhi * radiusY
      const localZ = sinPhi * sinTheta * radiusZ
      const normal = normalizeNormal(
        sinPhi * cosTheta * invRadiusX,
        cosPhi * invRadiusY,
        sinPhi * sinTheta * invRadiusZ,
      )
      pushVertex(
        bucket,
        [center[0] + localX, center[1] + localY, center[2] + localZ],
        normal,
        [lon / lonSegments, vCoord],
        ringColor[0],
        ringColor[1],
        ringColor[2],
        meta,
        sway,
      )
    }
  }

  for (let lat = 0; lat < latSegments; lat++) {
    for (let lon = 0; lon < lonSegments; lon++) {
      const v00 = baseVertexIndex + lat * rowStride + lon
      const v01 = v00 + 1
      const v10 = v00 + rowStride
      const v11 = v10 + 1
      if (lat > 0) {
        bucket.indices.push3(v00, v01, v11)
      }
      if (lat < latSegments - 1) {
        bucket.indices.push3(v00, v11, v10)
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
  const topCenterIndex =
    capTop && topRadius > 0.001
      ? pushVertex(
          bucket,
          [centerX, topY, centerZ],
          [0, 1, 0],
          [0.5, 0.5],
          topColor[0],
          topColor[1],
          topColor[2],
          meta,
        )
      : -1
  const bottomCenterIndex =
    capBottom && bottomRadius > 0.001
      ? pushVertex(
          bucket,
          [centerX, bottomY, centerZ],
          [0, -1, 0],
          [0.5, 0.5],
          bottomColor[0],
          bottomColor[1],
          bottomColor[2],
          meta,
        )
      : -1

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

    if (topCenterIndex >= 0) {
      const iT1 = pushVertex(
        bucket,
        t1,
        [0, 1, 0],
        [1, 0],
        topColor[0],
        topColor[1],
        topColor[2],
        meta,
      )
      const iT0 = pushVertex(
        bucket,
        t0,
        [0, 1, 0],
        [0, 1],
        topColor[0],
        topColor[1],
        topColor[2],
        meta,
      )
      bucket.indices.push3(topCenterIndex, iT1, iT0)
    }
    if (bottomCenterIndex >= 0) {
      const iB0 = pushVertex(
        bucket,
        b0,
        [0, -1, 0],
        [0, 1],
        bottomColor[0],
        bottomColor[1],
        bottomColor[2],
        meta,
      )
      const iB1 = pushVertex(
        bucket,
        b1,
        [0, -1, 0],
        [1, 0],
        bottomColor[0],
        bottomColor[1],
        bottomColor[2],
        meta,
      )
      bucket.indices.push3(bottomCenterIndex, iB0, iB1)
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
  instances: InstanceBatchCollector,
  x: number,
  baseY: number,
  z: number,
  meta: VertexMeta,
) {
  const right: Vector3Tuple = [1, 0, 0]
  const up: Vector3Tuple = [0, 1, 0]
  const forward: Vector3Tuple = [0, 0, 1]
  const position: Vector3Tuple = [x, baseY, z]
  pushInstance(
    instances,
    "coastal-lamp-pole",
    position,
    right,
    up,
    forward,
    1,
    1,
    1,
    meta,
  )
  pushInstance(
    instances,
    "coastal-lamp-globe",
    position,
    right,
    up,
    forward,
    1,
    1,
    1,
    meta,
  )
}

function buildPlinthAndCourtyard(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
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
    buildStreetLamp(instances, centerX + 0.18, DECK_TOP_Y, centerZ - 0.16, meta)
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
  instances: InstanceBatchCollector,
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
  const scaleX = width / COASTAL_WINDOW_REF_WIDTH
  const scaleY = height / COASTAL_WINDOW_REF_HEIGHT

  pushInstance(
    instances,
    "coastal-window-glass",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    scaleY,
    1,
    meta,
    undefined,
    windowSeed,
  )
  pushInstance(
    instances,
    "coastal-window-frame",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    scaleY,
    1,
    meta,
  )
  pushInstance(
    instances,
    "coastal-window-mullions",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    scaleY,
    1,
    meta,
  )
  pushInstance(
    instances,
    "coastal-window-shutters",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    scaleY,
    1,
    meta,
    shutterColor,
  )
  if (hasFlowerBox) {
    pushInstance(
      instances,
      "coastal-flower-box-pot",
      baseCenter,
      tangent,
      up,
      outward,
      scaleX,
      scaleY,
      1,
      meta,
    )
    pushInstance(
      instances,
      "coastal-flower-box-foliage",
      baseCenter,
      tangent,
      up,
      outward,
      scaleX,
      scaleY,
      1,
      meta,
    )
    pushInstance(
      instances,
      "coastal-flower-box-bloom",
      baseCenter,
      tangent,
      up,
      outward,
      scaleX,
      scaleY,
      1,
      meta,
      flowerColor,
    )
  }
}

function buildDoor(
  instances: InstanceBatchCollector,
  doorBaseCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  doorColor: THREE.Color,
  meta: VertexMeta,
) {
  const up: Vector3Tuple = [0, 1, 0]
  pushInstance(
    instances,
    "coastal-door-stone",
    doorBaseCenter,
    tangent,
    up,
    outward,
    1,
    1,
    1,
    meta,
  )
  pushInstance(
    instances,
    "coastal-door-panel",
    doorBaseCenter,
    tangent,
    up,
    outward,
    1,
    1,
    1,
    meta,
    doorColor,
  )
  pushInstance(
    instances,
    "coastal-door-sconce",
    doorBaseCenter,
    tangent,
    up,
    outward,
    1,
    1,
    1,
    meta,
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
  instances: InstanceBatchCollector,
  baseCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  width: number,
  meta: VertexMeta,
) {
  const up: Vector3Tuple = [0, 1, 0]
  const scaleX = width / COASTAL_BALCONY_REF_WIDTH
  pushInstance(
    instances,
    "coastal-balcony-stone",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    1,
    1,
    meta,
  )
  pushInstance(
    instances,
    "coastal-balcony-iron",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    1,
    1,
    meta,
  )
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
  instances: InstanceBatchCollector,
  meta: VertexMeta,
  chimneyOutlets: ExactOutletAnchor[],
  weathervaneAnchors: ExactOutletAnchor[],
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
          0.95 * 0.72,
          BOX_FACE_NO_BACK,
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
          buildDoor(instances, doorBase, tangent, outward, shutterColor, meta)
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
            instances,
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
          instances,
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
    buildStreetLamp(instances, lampPos[0], DECK_TOP_Y, lampPos[2], meta)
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

function kyotoSeawallColorAtY(y: number): Vector3Tuple {
  if (y <= 0.04) {
    return [KYOTO_ISHIGAKI_DARK.r, KYOTO_ISHIGAKI_DARK.g, KYOTO_ISHIGAKI_DARK.b]
  }
  if (y <= 0.24) {
    const factor = (y - 0.04) / 0.2
    WORKING_COLOR.copy(KYOTO_ISHIGAKI_DARK).lerp(KYOTO_ISHIGAKI_MID, factor)
    return [WORKING_COLOR.r, WORKING_COLOR.g, WORKING_COLOR.b]
  }
  const factor = Math.min(1, (y - 0.24) / (DECK_TOP_Y - 0.24))
  WORKING_COLOR.copy(KYOTO_ISHIGAKI_MID).lerp(KYOTO_ISHIGAKI_TOP, factor)
  return [WORKING_COLOR.r, WORKING_COLOR.g, WORKING_COLOR.b]
}

function neoHarborSeawallColorAtY(y: number): Vector3Tuple {
  if (y <= 0.04) {
    return [NEO_BASALT_DARK.r, NEO_BASALT_DARK.g, NEO_BASALT_DARK.b]
  }
  if (y <= 0.24) {
    const factor = (y - 0.04) / 0.2
    WORKING_COLOR.copy(NEO_BASALT_DARK).lerp(NEO_CONCRETE_MID, factor)
    return [WORKING_COLOR.r, WORKING_COLOR.g, WORKING_COLOR.b]
  }
  const factor = Math.min(1, (y - 0.24) / (DECK_TOP_Y - 0.24))
  WORKING_COLOR.copy(NEO_CONCRETE_MID).lerp(NEO_STEEL_TOP, factor)
  return [WORKING_COLOR.r, WORKING_COLOR.g, WORKING_COLOR.b]
}

function buildChochinLantern(
  instances: InstanceBatchCollector,
  x: number,
  centerY: number,
  z: number,
  lanternColor: THREE.Color,
  radius: number,
  height: number,
  meta: VertexMeta,
) {
  const position: Vector3Tuple = [x, centerY, z]
  const right: Vector3Tuple = [1, 0, 0]
  const up: Vector3Tuple = [0, 1, 0]
  const forward: Vector3Tuple = [0, 0, 1]
  pushInstance(
    instances,
    "kyoto-lantern-body",
    position,
    right,
    up,
    forward,
    radius,
    height,
    radius,
    meta,
    lanternColor,
  )
  pushInstance(
    instances,
    "kyoto-lantern-caps",
    position,
    right,
    up,
    forward,
    radius,
    height,
    radius,
    meta,
  )
}

function buildKyotoStreetLamp(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
  x: number,
  baseY: number,
  z: number,
  useRedLantern: boolean,
  meta: VertexMeta,
) {
  // Stone plinth footing + dark cedar post
  pushAxisBox(
    buckets.stone,
    x,
    baseY + 0.05,
    z,
    0.14,
    0.1,
    0.14,
    KYOTO_ISHIGAKI_TOP,
    0.86,
    meta,
  )
  pushAxisBox(
    buckets.trim,
    x,
    baseY + 0.38,
    z,
    0.055,
    0.58,
    0.055,
    KYOTO_YAKISUGI,
    0.76,
    meta,
  )
  // Crossarm & tiny tiled gable cap
  pushAxisBox(
    buckets.trim,
    x + 0.05,
    baseY + 0.65,
    z,
    0.18,
    0.036,
    0.04,
    KYOTO_CEDAR,
    0.84,
    meta,
  )
  pushCylinder(
    buckets.roof,
    x + 0.1,
    baseY + 0.66,
    baseY + 0.73,
    z,
    0.11,
    0.015,
    4,
    KYOTO_KAWARA,
    0.82,
    1.0,
    meta,
  )
  buildChochinLantern(
    instances,
    x + 0.1,
    baseY + 0.56,
    z,
    useRedLantern ? KYOTO_CHOCHIN_RED : KYOTO_CHOCHIN_CREAM,
    0.052,
    0.11,
    meta,
  )
}

function buildKyotoPlinthAndCourtyard(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
  meta: VertexMeta,
) {
  const corners = cell.quad.corners
  const isCourtyard = cell.kind === "courtyard"
  const deckColor = isCourtyard ? KYOTO_GRAVEL : KYOTO_ISHIGAKI_TOP
  const deckOcc = isCourtyard ? 0.96 : 0.92

  const p0 = mapQuadPoint(corners, 0, 0, DECK_TOP_Y, 0.55)
  const p1 = mapQuadPoint(corners, 1, 0, DECK_TOP_Y, 0.55)
  const p2 = mapQuadPoint(corners, 1, 1, DECK_TOP_Y, 0.55)
  const p3 = mapQuadPoint(corners, 0, 1, DECK_TOP_Y, 0.55)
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
    1.3,
    1.3,
  )

  for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
    if (!cell.exposedWaterEdges[edgeIndex]) continue
    const outward = computeEdgeOutwardNormal(corners, edgeIndex)
    const levels = [
      { y: SEAWALL_BOTTOM_Y, inset: -0.11 },
      { y: 0.04, inset: -0.045 },
      { y: 0.24, inset: -0.018 },
      { y: DECK_TOP_Y, inset: 0 },
    ]
    for (let layer = 0; layer < levels.length - 1; layer++) {
      const lower = levels[layer]
      const upper = levels[layer + 1]
      const [u0L, v0L] = edgeLocalToUV(edgeIndex, 0, lower.inset)
      const [u1L, v1L] = edgeLocalToUV(edgeIndex, 1, lower.inset)
      const [u0U, v0U] = edgeLocalToUV(edgeIndex, 0, upper.inset)
      const [u1U, v1U] = edgeLocalToUV(edgeIndex, 1, upper.inset)
      const lowerColor = kyotoSeawallColorAtY(lower.y)
      const upperColor = kyotoSeawallColorAtY(upper.y)
      pushQuad(
        buckets.stone,
        mapQuadPoint(corners, u0L, v0L, lower.y, 0.55),
        mapQuadPoint(corners, u1L, v1L, lower.y, 0.55),
        mapQuadPoint(corners, u1U, v1U, upper.y, 0.55),
        mapQuadPoint(corners, u0U, v0U, upper.y, 0.55),
        lowerColor,
        lowerColor,
        upperColor,
        upperColor,
        meta,
        outward,
        1.5,
        0.55,
      )
    }

    // Dark granite flagstone coping cap
    const copeTop = DECK_TOP_Y + 0.025
    const copeBottom = DECK_TOP_Y - 0.075
    const [cu0O, cv0O] = edgeLocalToUV(edgeIndex, 0, -0.045)
    const [cu1O, cv1O] = edgeLocalToUV(edgeIndex, 1, -0.045)
    const [cu0I, cv0I] = edgeLocalToUV(edgeIndex, 0, 0.055)
    const [cu1I, cv1I] = edgeLocalToUV(edgeIndex, 1, 0.055)
    const cB0 = mapQuadPoint(corners, cu0O, cv0O, copeBottom, 0.4)
    const cB1 = mapQuadPoint(corners, cu1O, cv1O, copeBottom, 0.4)
    const cT1 = mapQuadPoint(corners, cu1O, cv1O, copeTop, 0.4)
    const cT0 = mapQuadPoint(corners, cu0O, cv0O, copeTop, 0.4)
    const iT0 = mapQuadPoint(corners, cu0I, cv0I, copeTop, 0.4)
    const iT1 = mapQuadPoint(corners, cu1I, cv1I, copeTop, 0.4)
    const iB0 = mapQuadPoint(corners, cu0I, cv0I, copeBottom, 0.4)
    const iB1 = mapQuadPoint(corners, cu1I, cv1I, copeBottom, 0.4)
    pushFlatQuad(
      buckets.stone,
      cB0,
      cB1,
      cT1,
      cT0,
      KYOTO_ISHIGAKI_TOP,
      0.92,
      meta,
      outward,
    )
    pushFlatQuad(
      buckets.stone,
      cT0,
      cT1,
      iT1,
      iT0,
      KYOTO_ISHIGAKI_TOP,
      1.02,
      meta,
      [0, 1, 0],
    )
    pushFlatQuad(
      buckets.stone,
      iB0,
      iB1,
      cB1,
      cB0,
      KYOTO_ISHIGAKI_MID,
      0.62,
      meta,
      [0, -1, 0],
    )
  }

  if (!isCourtyard) return

  const random = createSeededRandom(cell.seed + 307)
  const centerX = cell.quad.center.x
  const centerZ = cell.quad.center.z

  if (cell.courtyardFeature === "garden-tree") {
    // Low stone border ring around zen gravel mound
    pushCylinder(
      buckets.stone,
      centerX,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.09,
      centerZ,
      0.46,
      0.44,
      8,
      KYOTO_ISHIGAKI_MID,
      0.86,
      0.98,
      meta,
    )
    pushCylinder(
      buckets.foliage,
      centerX,
      DECK_TOP_Y + 0.08,
      DECK_TOP_Y + 0.12,
      centerZ,
      0.38,
      0.38,
      8,
      FOLIAGE_PALETTE[2],
      0.84,
      0.96,
      meta,
    )
    // Leaning cedar trunk
    pushCylinder(
      buckets.trim,
      centerX - 0.04,
      DECK_TOP_Y + 0.1,
      DECK_TOP_Y + 0.72,
      centerZ,
      0.08,
      0.048,
      6,
      KYOTO_YAKISUGI,
      0.72,
      0.88,
      meta,
    )
    const canopyPalette =
      cell.cellIndex % 3 === 0 ? KYOTO_MAPLE_PALETTE : KYOTO_SAKURA_PALETTE
    const puffs: [number, number, number, number][] = [
      [-0.04, 0.94, 0.0, 0.34],
      [-0.26, 0.84, 0.12, 0.25],
      [0.2, 0.88, -0.09, 0.27],
      [0.02, 1.12, 0.08, 0.22],
    ]
    for (let index = 0; index < puffs.length; index++) {
      const [ox, oy, oz, rad] = puffs[index]
      pushLowPolySphere(
        buckets.foliage,
        [centerX + ox, DECK_TOP_Y + oy, centerZ + oz],
        rad * 1.16,
        rad * 0.74,
        rad * 1.08,
        canopyPalette[index % canopyPalette.length],
        meta,
        0.048,
        5,
        7,
      )
    }
    // Fallen petals
    for (let petalIndex = 0; petalIndex < 4; petalIndex++) {
      const angle = (petalIndex / 4) * Math.PI * 2 + random() * 0.6
      pushLowPolySphere(
        buckets.foliage,
        [
          centerX + Math.cos(angle) * 0.29,
          DECK_TOP_Y + 0.14,
          centerZ + Math.sin(angle) * 0.29,
        ],
        0.048,
        0.022,
        0.048,
        canopyPalette[petalIndex % canopyPalette.length],
        meta,
        0,
        3,
        5,
      )
    }
    // Miniature stone toro lantern
    const lanternX = centerX + 0.28
    const lanternZ = centerZ + 0.24
    pushCylinder(
      buckets.stone,
      lanternX,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.2,
      lanternZ,
      0.06,
      0.048,
      6,
      KYOTO_ISHIGAKI_TOP,
      0.86,
      0.96,
      meta,
    )
    pushAxisBox(
      buckets.window,
      lanternX,
      DECK_TOP_Y + 0.25,
      lanternZ,
      0.085,
      0.085,
      0.085,
      KYOTO_CHOCHIN_CREAM,
      1.0,
      { ...meta, isLamp: 1.6, windowSeed: 0 },
    )
    pushCylinder(
      buckets.stone,
      lanternX,
      DECK_TOP_Y + 0.29,
      DECK_TOP_Y + 0.37,
      lanternZ,
      0.13,
      0.018,
      4,
      KYOTO_ISHIGAKI_TOP,
      0.88,
      1.02,
      meta,
    )
  } else if (cell.courtyardFeature === "fountain") {
    // Stone koi pond basin
    pushCylinder(
      buckets.stone,
      centerX,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.14,
      centerZ,
      0.48,
      0.5,
      8,
      KYOTO_ISHIGAKI_MID,
      0.82,
      0.98,
      meta,
    )
    const pondMeta: VertexMeta = { ...meta, isLamp: 0.15 }
    pushCylinder(
      buckets.window,
      centerX,
      DECK_TOP_Y + 0.12,
      DECK_TOP_Y + 0.155,
      centerZ,
      0.4,
      0.4,
      8,
      KYOTO_KOI_WATER,
      0.95,
      1.04,
      pondMeta,
    )
    // Floating lotus pads & vermilion koi dots
    for (let padIndex = 0; padIndex < 3; padIndex++) {
      const angle = (padIndex / 3) * Math.PI * 2 + 0.4
      pushCylinder(
        buckets.foliage,
        centerX + Math.cos(angle) * 0.2,
        DECK_TOP_Y + 0.155,
        DECK_TOP_Y + 0.172,
        centerZ + Math.sin(angle) * 0.2,
        0.095,
        0.095,
        6,
        FOLIAGE_PALETTE[0],
        0.92,
        1.0,
        meta,
      )
    }
    pushLowPolySphere(
      buckets.foliage,
      [centerX + 0.08, DECK_TOP_Y + 0.168, centerZ - 0.06],
      0.065,
      0.02,
      0.028,
      KYOTO_VERMILION,
      meta,
      0.01,
      3,
      5,
    )
    pushLowPolySphere(
      buckets.foliage,
      [centerX - 0.12, DECK_TOP_Y + 0.168, centerZ + 0.05],
      0.055,
      0.018,
      0.024,
      KYOTO_CHOCHIN_CREAM,
      meta,
      0.01,
      3,
      5,
    )
    // Corner garden boulder
    pushLowPolySphere(
      buckets.stone,
      [centerX - 0.26, DECK_TOP_Y + 0.16, centerZ - 0.22],
      0.14,
      0.11,
      0.12,
      KYOTO_ISHIGAKI_DARK,
      meta,
      0,
      4,
      6,
    )
  } else {
    // Lantern courtyard with tea bench & miniature vermilion torii gate
    buildKyotoStreetLamp(
      buckets,
      instances,
      centerX + 0.2,
      DECK_TOP_Y,
      centerZ - 0.16,
      true,
      meta,
    )
    // Miniature torii gate
    const toriiX = centerX - 0.12
    const toriiZ = centerZ + 0.12
    for (const side of [-1, 1]) {
      pushCylinder(
        buckets.trim,
        toriiX + side * 0.22,
        DECK_TOP_Y,
        DECK_TOP_Y + 0.56,
        toriiZ,
        0.036,
        0.03,
        6,
        KYOTO_VERMILION,
        0.88,
        1.0,
        meta,
      )
    }
    pushAxisBox(
      buckets.trim,
      toriiX,
      DECK_TOP_Y + 0.44,
      toriiZ,
      0.58,
      0.042,
      0.046,
      KYOTO_VERMILION,
      0.92,
      meta,
    )
    pushAxisBox(
      buckets.trim,
      toriiX,
      DECK_TOP_Y + 0.56,
      toriiZ,
      0.68,
      0.052,
      0.072,
      KYOTO_VERMILION,
      0.96,
      meta,
    )
    pushAxisBox(
      buckets.roof,
      toriiX,
      DECK_TOP_Y + 0.59,
      toriiZ,
      0.72,
      0.024,
      0.084,
      KYOTO_KAWARA,
      0.88,
      meta,
    )
    // Low timber tea bench
    pushAxisBox(
      buckets.trim,
      centerX + 0.08,
      DECK_TOP_Y + 0.11,
      centerZ - 0.26,
      0.38,
      0.04,
      0.16,
      KYOTO_CEDAR,
      0.88,
      meta,
    )
  }
}

function buildKyotoWindow(
  instances: InstanceBatchCollector,
  baseCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  width: number,
  height: number,
  windowSeed: number,
  meta: VertexMeta,
) {
  const up: Vector3Tuple = [0, 1, 0]
  const scaleX = width / KYOTO_WINDOW_REF_WIDTH
  const scaleY = height / KYOTO_WINDOW_REF_HEIGHT
  pushInstance(
    instances,
    "kyoto-window-shoji",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    scaleY,
    1,
    meta,
    undefined,
    windowSeed,
  )
  pushInstance(
    instances,
    "kyoto-window-lattice",
    baseCenter,
    tangent,
    up,
    outward,
    scaleX,
    scaleY,
    1,
    meta,
  )
}

function buildKyotoDoorAndNoren(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
  doorBaseCenter: Vector3Tuple,
  tangent: Vector3Tuple,
  outward: Vector3Tuple,
  norenColor: THREE.Color,
  hasNoren: boolean,
  useRedLantern: boolean,
  meta: VertexMeta,
) {
  const up: Vector3Tuple = [0, 1, 0]
  const doorWidth = 0.34
  const doorHeight = 0.46

  // Granite threshold step
  pushLocalBox(
    buckets.stone,
    [
      doorBaseCenter[0] + outward[0] * 0.055,
      doorBaseCenter[1] + 0.032,
      doorBaseCenter[2] + outward[2] * 0.055,
    ],
    tangent,
    up,
    outward,
    doorWidth * 0.66,
    0.032,
    0.072,
    KYOTO_ISHIGAKI_TOP,
    0.86,
    meta,
  )
  // Sliding cedar lattice door (hikido)
  pushLocalBox(
    buckets.trim,
    [
      doorBaseCenter[0] + outward[0] * 0.012,
      doorBaseCenter[1] + doorHeight * 0.5 + 0.02,
      doorBaseCenter[2] + outward[2] * 0.012,
    ],
    tangent,
    up,
    outward,
    doorWidth * 0.48,
    doorHeight * 0.48,
    0.016,
    KYOTO_CEDAR,
    0.78,
    meta,
  )
  // Dark cedar doorway header & side posts
  pushLocalBox(
    buckets.trim,
    [
      doorBaseCenter[0] + outward[0] * 0.028,
      doorBaseCenter[1] + doorHeight + 0.03,
      doorBaseCenter[2] + outward[2] * 0.028,
    ],
    tangent,
    up,
    outward,
    doorWidth * 0.58,
    0.03,
    0.042,
    KYOTO_YAKISUGI,
    0.76,
    meta,
  )
  // Split fabric noren curtain (3 fluttering panels)
  if (hasNoren) {
    const panelWidth = doorWidth * 0.28
    for (let panelIndex = -1; panelIndex <= 1; panelIndex++) {
      pushLocalBox(
        buckets.foliage,
        [
          doorBaseCenter[0]
            + tangent[0] * panelIndex * (panelWidth + 0.025)
            + outward[0] * 0.055,
          doorBaseCenter[1] + doorHeight - 0.06,
          doorBaseCenter[2]
            + tangent[2] * panelIndex * (panelWidth + 0.025)
            + outward[2] * 0.055,
        ],
        tangent,
        up,
        outward,
        panelWidth * 0.48,
        0.1,
        0.012,
        norenColor,
        0.95,
        { ...meta, swayWeight: 0.02 },
      )
    }
  }
  // Hanging chochin lantern beside doorway
  buildChochinLantern(
    instances,
    doorBaseCenter[0] + tangent[0] * (doorWidth * 0.68) + outward[0] * 0.068,
    doorBaseCenter[1] + doorHeight * 0.78,
    doorBaseCenter[2] + tangent[2] * (doorWidth * 0.68) + outward[2] * 0.068,
    useRedLantern ? KYOTO_CHOCHIN_RED : KYOTO_CHOCHIN_CREAM,
    0.046,
    0.1,
    meta,
  )
}

function buildFlaredTileRoofSkirt(
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  corners: [Point2D, Point2D, Point2D, Point2D],
  bottomInset: number,
  topInset: number,
  eaveY: number,
  topY: number,
  cornerLift: number,
  meta: VertexMeta,
) {
  const b0 = mapQuadPoint(
    corners,
    bottomInset,
    bottomInset,
    eaveY + cornerLift,
    0.4,
  )
  const b1 = mapQuadPoint(
    corners,
    1 - bottomInset,
    bottomInset,
    eaveY + cornerLift,
    0.4,
  )
  const b2 = mapQuadPoint(
    corners,
    1 - bottomInset,
    1 - bottomInset,
    eaveY + cornerLift,
    0.4,
  )
  const b3 = mapQuadPoint(
    corners,
    bottomInset,
    1 - bottomInset,
    eaveY + cornerLift,
    0.4,
  )

  const t0 = mapQuadPoint(corners, topInset, topInset, topY, 0.3)
  const t1 = mapQuadPoint(corners, 1 - topInset, topInset, topY, 0.3)
  const t2 = mapQuadPoint(corners, 1 - topInset, 1 - topInset, topY, 0.3)
  const t3 = mapQuadPoint(corners, topInset, 1 - topInset, topY, 0.3)

  const eaveCol = shadeColorTuple(KYOTO_KAWARA, 0.84)
  const topCol = shadeColorTuple(KYOTO_KAWARA, 1.08)
  const soffitCol = shadeColorTuple(KYOTO_YAKISUGI, 0.62)

  const pairs: [
    Vector3Tuple,
    Vector3Tuple,
    Vector3Tuple,
    Vector3Tuple,
    number,
  ][] = [
    [b0, b1, t1, t0, 0],
    [b1, b2, t2, t1, 1],
    [b2, b3, t3, t2, 2],
    [b3, b0, t0, t3, 3],
  ]
  for (const [p0, p1, p2, p3, edgeIndex] of pairs) {
    const outward = computeEdgeOutwardNormal(corners, edgeIndex)
    pushQuad(
      buckets.roof,
      p0,
      p1,
      p2,
      p3,
      eaveCol,
      eaveCol,
      topCol,
      topCol,
      meta,
      outward,
      1.4,
      0.8,
    )
    pushQuad(
      buckets.trim,
      p1,
      p0,
      p3,
      p2,
      soffitCol,
      soffitCol,
      soffitCol,
      soffitCol,
      meta,
      [0, -1, 0],
    )
  }
}

function buildKyotoRoof(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  wallColor: THREE.Color,
  wallTopY: number,
  edgeInsets: [number, number, number, number],
  meta: VertexMeta,
) {
  const corners = cell.quad.corners
  const random = createSeededRandom(cell.seed + 557)
  const kyotoOverhang = 0.175
  const cornerLift = 0.075

  const cornerAt = (
    cornerIndex: number,
    y: number,
    overhangAmount: number,
    wobble = 0.45,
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

  if (cell.roofStyle === "gable") {
    const ridgeHeight = 0.66 + random() * 0.22
    const ridgeY = wallTopY + ridgeHeight
    const axis = cell.roofAxis
    const eaveY = wallTopY - 0.05 + cornerLift
    const r0 = cornerAt(0, eaveY, kyotoOverhang)
    const r1 = cornerAt(1, eaveY, kyotoOverhang)
    const r2 = cornerAt(2, eaveY, kyotoOverhang)
    const r3 = cornerAt(3, eaveY, kyotoOverhang)

    const w0 = cornerAt(0, wallTopY, 0, 0.35)
    const w1 = cornerAt(1, wallTopY, 0, 0.35)
    const w2 = cornerAt(2, wallTopY, 0, 0.35)
    const w3 = cornerAt(3, wallTopY, 0, 0.35)

    const ridgeInsetStart = cell.matchingNeighborHeights[axis === 0 ? 0 : 3]
      ? 0
      : edgeInsets[axis === 0 ? 0 : 3] - kyotoOverhang
    const ridgeInsetEnd = cell.matchingNeighborHeights[axis === 0 ? 2 : 1]
      ? 0
      : edgeInsets[axis === 0 ? 2 : 1] - kyotoOverhang

    const ridgeStart =
      axis === 0
        ? mapQuadPoint(corners, 0.5, ridgeInsetStart, ridgeY, 0.35)
        : mapQuadPoint(corners, ridgeInsetStart, 0.5, ridgeY, 0.35)
    const ridgeEnd =
      axis === 0
        ? mapQuadPoint(corners, 0.5, 1 - ridgeInsetEnd, ridgeY, 0.35)
        : mapQuadPoint(corners, 1 - ridgeInsetEnd, 0.5, ridgeY, 0.35)
    const gableStart =
      axis === 0
        ? mapQuadPoint(corners, 0.5, edgeInsets[0], ridgeY - 0.04, 0.3)
        : mapQuadPoint(corners, edgeInsets[3], 0.5, ridgeY - 0.04, 0.3)
    const gableEnd =
      axis === 0
        ? mapQuadPoint(corners, 0.5, 1 - edgeInsets[2], ridgeY - 0.04, 0.3)
        : mapQuadPoint(corners, 1 - edgeInsets[1], 0.5, ridgeY - 0.04, 0.3)

    const ridgeCol = shadeColorTuple(KYOTO_KAWARA, 1.08)
    const eaveCol = shadeColorTuple(KYOTO_KAWARA, 0.78)
    const underEave = shadeColorTuple(KYOTO_YAKISUGI, 0.6)
    const gableShade = shadeColorTuple(wallColor, 0.96)

    if (axis === 0) {
      pushQuad(
        buckets.roof,
        r1,
        r2,
        ridgeEnd,
        ridgeStart,
        eaveCol,
        eaveCol,
        ridgeCol,
        ridgeCol,
        meta,
        computeEdgeOutwardNormal(corners, 1),
        1.6,
        1.1,
      )
      pushQuad(
        buckets.roof,
        r3,
        r0,
        ridgeStart,
        ridgeEnd,
        eaveCol,
        eaveCol,
        ridgeCol,
        ridgeCol,
        meta,
        computeEdgeOutwardNormal(corners, 3),
        1.6,
        1.1,
      )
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
      pushQuad(
        buckets.roof,
        r0,
        r1,
        ridgeEnd,
        ridgeStart,
        eaveCol,
        eaveCol,
        ridgeCol,
        ridgeCol,
        meta,
        computeEdgeOutwardNormal(corners, 0),
        1.6,
        1.1,
      )
      pushQuad(
        buckets.roof,
        r2,
        r3,
        ridgeStart,
        ridgeEnd,
        eaveCol,
        eaveCol,
        ridgeCol,
        ridgeCol,
        meta,
        computeEdgeOutwardNormal(corners, 2),
        1.6,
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

    // Prominent raised ridge beam + upturned onigawara end caps
    const rdx = ridgeEnd[0] - ridgeStart[0]
    const rdz = ridgeEnd[2] - ridgeStart[2]
    const ridgeLength = Math.max(0.01, Math.hypot(rdx, rdz))
    const ridgeDir: Vector3Tuple = [rdx / ridgeLength, 0, rdz / ridgeLength]
    const ridgeSide: Vector3Tuple = [-ridgeDir[2], 0, ridgeDir[0]]
    pushLocalBox(
      buckets.roof,
      [
        (ridgeStart[0] + ridgeEnd[0]) * 0.5,
        ridgeY + 0.04,
        (ridgeStart[2] + ridgeEnd[2]) * 0.5,
      ],
      ridgeDir,
      [0, 1, 0],
      ridgeSide,
      ridgeLength * 0.5 + 0.06,
      0.05,
      0.062,
      KYOTO_KAWARA,
      1.12,
      meta,
    )
    for (const endPoint of [ridgeStart, ridgeEnd]) {
      pushAxisBox(
        buckets.stone,
        endPoint[0],
        ridgeY + 0.11,
        endPoint[2],
        0.095,
        0.11,
        0.095,
        KYOTO_ISHIGAKI_TOP,
        1.04,
        meta,
      )
    }
    // Exposed cedar rafter tails under open eaves
    const slopedEdges = axis === 0 ? [1, 3] : [0, 2]
    for (const edgeIndex of slopedEdges) {
      if (cell.matchingNeighborHeights[edgeIndex]) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const tangent = computeEdgeTangent(corners, edgeIndex)
      for (const t of [0.2, 0.5, 0.8]) {
        const [u, v] = edgeLocalToUV(edgeIndex, t, edgeInsets[edgeIndex] - 0.04)
        const point = mapQuadPoint(corners, u, v, wallTopY - 0.03, 0.2)
        pushLocalBox(
          buckets.trim,
          point,
          tangent,
          [0, 1, 0],
          outward,
          0.02,
          0.024,
          0.11,
          KYOTO_CEDAR,
          0.7,
          meta,
        )
      }
    }
    return
  }

  if (cell.roofStyle === "hip") {
    // Irimoya layered hip-and-gable kawara roof
    buildFlaredTileRoofSkirt(
      buckets,
      corners,
      -0.15,
      0.22,
      wallTopY - 0.04,
      wallTopY + 0.56,
      0.075,
      meta,
    )
    // Upper gable cap
    const ridgeY = wallTopY + 0.88
    const axis = cell.roofAxis
    const gStart =
      axis === 0
        ? mapQuadPoint(corners, 0.5, 0.24, ridgeY, 0.25)
        : mapQuadPoint(corners, 0.24, 0.5, ridgeY, 0.25)
    const gEnd =
      axis === 0
        ? mapQuadPoint(corners, 0.5, 0.76, ridgeY, 0.25)
        : mapQuadPoint(corners, 0.76, 0.5, ridgeY, 0.25)
    const c0 = mapQuadPoint(corners, 0.2, 0.2, wallTopY + 0.55, 0.25)
    const c1 = mapQuadPoint(corners, 0.8, 0.2, wallTopY + 0.55, 0.25)
    const c2 = mapQuadPoint(corners, 0.8, 0.8, wallTopY + 0.55, 0.25)
    const c3 = mapQuadPoint(corners, 0.2, 0.8, wallTopY + 0.55, 0.25)
    const topCol = shadeColorTuple(KYOTO_KAWARA, 1.1)
    const midCol = shadeColorTuple(KYOTO_KAWARA, 0.86)
    const whiteCap = shadeColorTuple(wallColor, 0.96)
    if (axis === 0) {
      pushQuad(
        buckets.roof,
        c1,
        c2,
        gEnd,
        gStart,
        midCol,
        midCol,
        topCol,
        topCol,
        meta,
        computeEdgeOutwardNormal(corners, 1),
      )
      pushQuad(
        buckets.roof,
        c3,
        c0,
        gStart,
        gEnd,
        midCol,
        midCol,
        topCol,
        topCol,
        meta,
        computeEdgeOutwardNormal(corners, 3),
      )
      pushTriangle(
        buckets.stucco,
        c0,
        c1,
        gStart,
        [0, 0],
        [1, 0],
        [0.5, 1],
        whiteCap,
        whiteCap,
        whiteCap,
        meta,
        computeEdgeOutwardNormal(corners, 0),
      )
      pushTriangle(
        buckets.stucco,
        c2,
        c3,
        gEnd,
        [0, 0],
        [1, 0],
        [0.5, 1],
        whiteCap,
        whiteCap,
        whiteCap,
        meta,
        computeEdgeOutwardNormal(corners, 2),
      )
    } else {
      pushQuad(
        buckets.roof,
        c0,
        c1,
        gEnd,
        gStart,
        midCol,
        midCol,
        topCol,
        topCol,
        meta,
        computeEdgeOutwardNormal(corners, 0),
      )
      pushQuad(
        buckets.roof,
        c2,
        c3,
        gStart,
        gEnd,
        midCol,
        midCol,
        topCol,
        topCol,
        meta,
        computeEdgeOutwardNormal(corners, 2),
      )
      pushTriangle(
        buckets.stucco,
        c3,
        c0,
        gStart,
        [0, 0],
        [1, 0],
        [0.5, 1],
        whiteCap,
        whiteCap,
        whiteCap,
        meta,
        computeEdgeOutwardNormal(corners, 3),
      )
      pushTriangle(
        buckets.stucco,
        c1,
        c2,
        gEnd,
        [0, 0],
        [1, 0],
        [0.5, 1],
        whiteCap,
        whiteCap,
        whiteCap,
        meta,
        computeEdgeOutwardNormal(corners, 1),
      )
    }
    const rdx = gEnd[0] - gStart[0]
    const rdz = gEnd[2] - gStart[2]
    const rLen = Math.max(0.01, Math.hypot(rdx, rdz))
    pushLocalBox(
      buckets.roof,
      [
        (gStart[0] + gEnd[0]) * 0.5,
        ridgeY + 0.035,
        (gStart[2] + gEnd[2]) * 0.5,
      ],
      [rdx / rLen, 0, rdz / rLen],
      [0, 1, 0],
      [-rdz / rLen, 0, rdx / rLen],
      rLen * 0.5 + 0.06,
      0.045,
      0.055,
      KYOTO_KAWARA,
      1.15,
      meta,
    )
    return
  }

  if (cell.roofStyle === "terrace") {
    // Timber engawa rooftop deck with cedar railings & bonsai planter
    const t0 = cornerAt(0, wallTopY, 0, 0.3)
    const t1 = cornerAt(1, wallTopY, 0, 0.3)
    const t2 = cornerAt(2, wallTopY, 0, 0.3)
    const t3 = cornerAt(3, wallTopY, 0, 0.3)
    pushFlatQuad(
      buckets.trim,
      t0,
      t1,
      t2,
      t3,
      KYOTO_CEDAR,
      0.92,
      meta,
      [0, 1, 0],
      1.5,
      1.5,
    )
    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      if (cell.matchingNeighborHeights[edgeIndex]) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const tangent = computeEdgeTangent(corners, edgeIndex)
      const [u0, v0] = edgeLocalToUV(edgeIndex, 0, edgeInsets[edgeIndex] + 0.02)
      const [u1, v1] = edgeLocalToUV(edgeIndex, 1, edgeInsets[edgeIndex] + 0.02)
      const startPt = mapQuadPoint(corners, u0, v0, wallTopY, 0.2)
      const endPt = mapQuadPoint(corners, u1, v1, wallTopY, 0.2)
      const edgeLen = Math.hypot(endPt[0] - startPt[0], endPt[2] - startPt[2])
      pushLocalBox(
        buckets.trim,
        [
          (startPt[0] + endPt[0]) * 0.5,
          wallTopY + 0.21,
          (startPt[2] + endPt[2]) * 0.5,
        ],
        tangent,
        [0, 1, 0],
        outward,
        edgeLen * 0.48,
        0.022,
        0.026,
        KYOTO_YAKISUGI,
        0.85,
        meta,
      )
      for (const postT of [0.06, 0.35, 0.65, 0.94]) {
        const [pu, pv] = edgeLocalToUV(
          edgeIndex,
          postT,
          edgeInsets[edgeIndex] + 0.02,
        )
        const postPos = mapQuadPoint(corners, pu, pv, wallTopY + 0.1, 0.15)
        pushAxisBox(
          buckets.trim,
          postPos[0],
          postPos[1],
          postPos[2],
          0.036,
          0.22,
          0.036,
          KYOTO_YAKISUGI,
          0.8,
          meta,
        )
      }
    }
    // Bonsai planter box with sakura/moss canopy
    const center = mapQuadPoint(corners, 0.5, 0.5, wallTopY, 0.15)
    pushAxisBox(
      buckets.stone,
      center[0],
      wallTopY + 0.08,
      center[2],
      0.32,
      0.16,
      0.32,
      KYOTO_ISHIGAKI_DARK,
      0.86,
      meta,
    )
    pushLowPolySphere(
      buckets.foliage,
      [center[0], wallTopY + 0.28, center[2]],
      0.22,
      0.15,
      0.2,
      cell.cellIndex % 2 === 0 ? KYOTO_SAKURA_PALETTE[0] : FOLIAGE_PALETTE[2],
      meta,
      0.032,
      4,
      6,
    )
    return
  }

  if (cell.roofStyle === "dome") {
    // Yagura castle watchtower crown
    const center = mapQuadPoint(corners, 0.5, 0.5, wallTopY, 0.15)
    pushFlatQuad(
      buckets.stone,
      cornerAt(0, wallTopY, 0, 0.3),
      cornerAt(1, wallTopY, 0, 0.3),
      cornerAt(2, wallTopY, 0, 0.3),
      cornerAt(3, wallTopY, 0, 0.3),
      KYOTO_ISHIGAKI_TOP,
      0.92,
      meta,
      [0, 1, 0],
    )
    // Lower flared eaves skirt
    buildFlaredTileRoofSkirt(
      buckets,
      corners,
      -0.14,
      0.18,
      wallTopY + 0.04,
      wallTopY + 0.36,
      0.075,
      meta,
    )
    // White shikkui lookout box with dark cedar balcony rail
    pushAxisBox(
      buckets.stucco,
      center[0],
      wallTopY + 0.58,
      center[2],
      0.72,
      0.46,
      0.72,
      new THREE.Color("#f2ece0"),
      0.98,
      meta,
    )
    pushAxisBox(
      buckets.trim,
      center[0],
      wallTopY + 0.42,
      center[2],
      0.94,
      0.055,
      0.94,
      KYOTO_YAKISUGI,
      0.8,
      meta,
    )
    const shojiMeta: VertexMeta = {
      ...meta,
      isLamp: 0.45,
      windowSeed: random(),
    }
    for (const [dx, dz] of [
      [0.37, 0],
      [-0.37, 0],
      [0, 0.37],
      [0, -0.37],
    ]) {
      pushAxisBox(
        buckets.window,
        center[0] + dx,
        wallTopY + 0.62,
        center[2] + dz,
        Math.abs(dx) > 0.1 ? 0.03 : 0.36,
        0.2,
        Math.abs(dz) > 0.1 ? 0.03 : 0.36,
        KYOTO_SHOJI_PAPER,
        0.95,
        shojiMeta,
      )
    }
    // Upper watchtower flared hip roof
    buildFlaredTileRoofSkirt(
      buckets,
      corners,
      0.04,
      0.44,
      wallTopY + 0.78,
      wallTopY + 1.24,
      0.065,
      meta,
    )
    // Bronze finial
    pushCylinder(
      buckets.trim,
      center[0],
      wallTopY + 1.2,
      wallTopY + 1.44,
      center[2],
      0.03,
      0.012,
      6,
      KYOTO_BRONZE,
      0.94,
      1.06,
      meta,
    )
    pushLowPolySphere(
      buckets.trim,
      [center[0], wallTopY + 1.32, center[2]],
      0.068,
      0.068,
      0.068,
      KYOTO_BRONZE,
      meta,
      0,
      4,
      6,
    )
    return
  }

  // Three-tier Goju-no-to pagoda ("spire")
  const center = mapQuadPoint(corners, 0.5, 0.5, wallTopY, 0.1)
  pushFlatQuad(
    buckets.stone,
    cornerAt(0, wallTopY, 0, 0.3),
    cornerAt(1, wallTopY, 0, 0.3),
    cornerAt(2, wallTopY, 0, 0.3),
    cornerAt(3, wallTopY, 0, 0.3),
    KYOTO_ISHIGAKI_TOP,
    0.9,
    meta,
    [0, 1, 0],
  )
  const tiers = [
    {
      baseY: wallTopY,
      wallH: 0.42,
      coreSize: 0.76,
      eaveIn: -0.16,
      topIn: 0.18,
      roofH: 0.24,
    },
    {
      baseY: wallTopY + 0.58,
      wallH: 0.38,
      coreSize: 0.58,
      eaveIn: 0.0,
      topIn: 0.26,
      roofH: 0.22,
    },
    {
      baseY: wallTopY + 1.12,
      wallH: 0.34,
      coreSize: 0.42,
      eaveIn: 0.12,
      topIn: 0.36,
      roofH: 0.24,
    },
  ]
  const lanternMeta: VertexMeta = { ...meta, isLamp: 1.6, windowSeed: 0 }
  for (const tier of tiers) {
    pushAxisBox(
      buckets.stucco,
      center[0],
      tier.baseY + tier.wallH * 0.5,
      center[2],
      tier.coreSize,
      tier.wallH,
      tier.coreSize,
      KYOTO_VERMILION,
      0.94,
      meta,
    )
    // Glowing inner lantern window panel per face
    const panelW = tier.coreSize * 0.48
    pushAxisBox(
      buckets.window,
      center[0],
      tier.baseY + tier.wallH * 0.5,
      center[2],
      tier.coreSize + 0.025,
      tier.wallH * 0.48,
      panelW,
      KYOTO_CHOCHIN_CREAM,
      1.0,
      lanternMeta,
    )
    pushAxisBox(
      buckets.window,
      center[0],
      tier.baseY + tier.wallH * 0.5,
      center[2],
      panelW,
      tier.wallH * 0.48,
      tier.coreSize + 0.025,
      KYOTO_CHOCHIN_CREAM,
      1.0,
      lanternMeta,
    )
    // Wide flared kawara tile eave skirt
    buildFlaredTileRoofSkirt(
      buckets,
      corners,
      tier.eaveIn,
      tier.topIn,
      tier.baseY + tier.wallH - 0.03,
      tier.baseY + tier.wallH + tier.roofH,
      0.065,
      meta,
    )
  }
  // Tall bronze sorin spire with sacred rings
  const sorinBaseY = wallTopY + 1.66
  pushCylinder(
    buckets.trim,
    center[0],
    sorinBaseY,
    sorinBaseY + 0.88,
    center[2],
    0.042,
    0.014,
    8,
    KYOTO_BRONZE,
    0.94,
    1.08,
    meta,
  )
  for (const ringOffset of [0.18, 0.34, 0.5]) {
    pushCylinder(
      buckets.trim,
      center[0],
      sorinBaseY + ringOffset,
      sorinBaseY + ringOffset + 0.032,
      center[2],
      0.095 - ringOffset * 0.08,
      0.095 - ringOffset * 0.08,
      8,
      KYOTO_BRONZE,
      0.96,
      1.06,
      meta,
    )
  }
  pushLowPolySphere(
    buckets.trim,
    [center[0], sorinBaseY + 0.84, center[2]],
    0.06,
    0.06,
    0.06,
    KYOTO_BRONZE,
    meta,
    0,
    4,
    6,
  )
}

function buildKyotoBuilding(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
  meta: VertexMeta,
) {
  const corners = cell.quad.corners
  const random = createSeededRandom(cell.seed + 101)
  const wallColor = new THREE.Color(cell.palette.wallHex)
  wallColor.offsetHSL(0, 0, cell.colorVariation * 0.8)
  const norenColor = new THREE.Color(cell.palette.shutterHex)

  const edgeInsets: [number, number, number, number] = [
    cell.matchingNeighborHeights[0] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[1] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[2] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[3] ? 0 : WALL_OPEN_INSET,
  ]
  const wallTopY = DECK_TOP_Y + cell.storyCount * STORY_HEIGHT

  const wallPoint = (cornerIndex: number, y: number): Vector3Tuple => {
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
    return mapQuadPoint(corners, u, v, y, 0.42)
  }

  for (let floor = 0; floor < cell.storyCount; floor++) {
    const bottomY = DECK_TOP_Y + floor * STORY_HEIGHT
    const topY = bottomY + STORY_HEIGHT
    const isGroundFloor = floor === 0
    const isTopFloor = floor === cell.storyCount - 1
    // Ground floor uses dark charred cedar yakisugi base; upper stories use plaster/lacquer
    const activeWallColor = isGroundFloor ? KYOTO_YAKISUGI : wallColor

    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      if (cell.neighborStoryCounts[edgeIndex] > floor) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const tangent = computeEdgeTangent(corners, edgeIndex)
      const startCorner = edgeIndex
      const endCorner = (edgeIndex + 1) % 4

      const leftNeighbor = cell.neighborStoryCounts[(edgeIndex + 3) % 4]
      const rightNeighbor = cell.neighborStoryCounts[(edgeIndex + 1) % 4]
      const alleyBaseFactor = isGroundFloor ? 0.8 : 0.92
      const topEaveFactor = isTopFloor ? 0.72 : 0.94
      const leftAlley = leftNeighbor > floor ? 0.84 : 1.0
      const rightAlley = rightNeighbor > floor ? 0.84 : 1.0

      pushQuad(
        buckets.stucco,
        wallPoint(startCorner, bottomY),
        wallPoint(endCorner, bottomY),
        wallPoint(endCorner, topY),
        wallPoint(startCorner, topY),
        shadeColorTuple(activeWallColor, alleyBaseFactor * leftAlley),
        shadeColorTuple(activeWallColor, alleyBaseFactor * rightAlley),
        shadeColorTuple(activeWallColor, topEaveFactor * rightAlley),
        shadeColorTuple(activeWallColor, topEaveFactor * leftAlley),
        meta,
        outward,
        1.2,
        0.8,
      )

      // Horizontal dark cedar nuki tie beam at top of every floor
      const [cu0, cv0] = edgeLocalToUV(edgeIndex, 0, edgeInsets[edgeIndex])
      const [cu1, cv1] = edgeLocalToUV(edgeIndex, 1, edgeInsets[edgeIndex])
      const startW = mapQuadPoint(corners, cu0, cv0, topY, 0.2)
      const endW = mapQuadPoint(corners, cu1, cv1, topY, 0.2)
      const edgeLength = computeEdgeLength(corners, edgeIndex)
      pushLocalBox(
        buckets.trim,
        [
          (startW[0] + endW[0]) * 0.5 + outward[0] * 0.022,
          topY,
          (startW[2] + endW[2]) * 0.5 + outward[2] * 0.022,
        ],
        tangent,
        [0, 1, 0],
        outward,
        edgeLength * 0.49,
        0.028,
        0.036,
        KYOTO_YAKISUGI,
        0.78,
        meta,
        0.78,
        0.78 * 0.72,
        BOX_FACE_NO_BACK,
      )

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
          && random() < 0.76
        ) {
          const doorBase = mapQuadPoint(corners, bu, bv, bottomY, 0.1)
          buildKyotoDoorAndNoren(
            buckets,
            instances,
            doorBase,
            tangent,
            outward,
            norenColor,
            cell.hasAwning || random() < 0.58,
            random() < 0.65,
            meta,
          )
        } else if (isGroundFloor) {
          // Vertical koshi timber lattice screen over warm interior glow
          buildKyotoWindow(
            instances,
            facadeCenter,
            tangent,
            outward,
            bayCount === 2 ? 0.34 : 0.42,
            0.38,
            random(),
            meta,
          )
          for (const slat of [-0.12, -0.04, 0.04, 0.12]) {
            pushLocalBox(
              buckets.trim,
              [
                facadeCenter[0] + tangent[0] * slat + outward[0] * 0.032,
                facadeCenter[1],
                facadeCenter[2] + tangent[2] * slat + outward[2] * 0.032,
              ],
              tangent,
              [0, 1, 0],
              outward,
              0.011,
              0.2,
              0.012,
              KYOTO_CEDAR,
              0.82,
              meta,
              0.82,
              0.82 * 0.72,
              BOX_FACE_NO_BACK,
            )
          }
        } else {
          buildKyotoWindow(
            instances,
            facadeCenter,
            tangent,
            outward,
            bayCount === 2 ? 0.3 : 0.36,
            0.34,
            random(),
            meta,
          )
        }
      }
    }

    // Dark cedar corner posts (hashira)
    for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
      const prevOpen = cell.neighborStoryCounts[(cornerIndex + 3) % 4] <= floor
      const nextOpen = cell.neighborStoryCounts[cornerIndex] <= floor
      if (!prevOpen || !nextOpen) continue
      const pos = wallPoint(cornerIndex, bottomY + STORY_HEIGHT * 0.5)
      pushAxisBox(
        buckets.trim,
        pos[0],
        pos[1],
        pos[2],
        0.075,
        STORY_HEIGHT + 0.02,
        0.075,
        KYOTO_YAKISUGI,
        0.78,
        meta,
      )
    }
  }

  if (cell.hasStreetLamp && cell.streetLampEdgeIndex !== null) {
    const [lu, lv] = edgeLocalToUV(cell.streetLampEdgeIndex, 0.85, 0.01)
    const lampPos = mapQuadPoint(corners, lu, lv, DECK_TOP_Y, 0.15)
    buildKyotoStreetLamp(
      buckets,
      instances,
      lampPos[0],
      DECK_TOP_Y,
      lampPos[2],
      cell.cellIndex % 2 === 0,
      meta,
    )
  }

  if (cell.hasPier && cell.pierEdgeIndex !== null) {
    const edgeIndex = cell.pierEdgeIndex
    const outward = computeEdgeOutwardNormal(corners, edgeIndex)
    const tangent = computeEdgeTangent(corners, edgeIndex)
    const [pu, pv] = edgeLocalToUV(edgeIndex, 0.5, 0)
    const edgeMid = mapQuadPoint(corners, pu, pv, DECK_TOP_Y - 0.12, 0.1)
    pushLocalBox(
      buckets.trim,
      [edgeMid[0] + outward[0] * 0.36, 0.24, edgeMid[2] + outward[2] * 0.36],
      tangent,
      [0, 1, 0],
      outward,
      0.26,
      0.042,
      0.36,
      KYOTO_CEDAR,
      0.86,
      meta,
    )
    for (const side of [-1, 1]) {
      for (const depth of [0.22, 0.62]) {
        pushCylinder(
          buckets.trim,
          edgeMid[0] + outward[0] * depth + tangent[0] * side * 0.21,
          SEAWALL_BOTTOM_Y,
          0.42,
          edgeMid[2] + outward[2] * depth + tangent[2] * side * 0.21,
          0.044,
          0.04,
          6,
          KYOTO_YAKISUGI,
          0.55,
          0.9,
          meta,
        )
      }
    }
    buildChochinLantern(
      instances,
      edgeMid[0] + outward[0] * 0.62 + tangent[0] * 0.21,
      0.52,
      edgeMid[2] + outward[2] * 0.62 + tangent[2] * 0.21,
      KYOTO_CHOCHIN_CREAM,
      0.042,
      0.095,
      meta,
    )
  }

  buildKyotoRoof(cell, buckets, wallColor, wallTopY, edgeInsets, meta)
}

function buildKyotoBridge(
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
  const archHeight = 0.44
  const deckBaseY = DECK_TOP_Y - 0.04
  const halfWidth = 0.31

  for (let segment = 0; segment < spanSegments; segment++) {
    const t0 = segment / spanSegments
    const t1 = (segment + 1) / spanSegments
    const archY0 = deckBaseY + Math.sin(t0 * Math.PI) * archHeight
    const archY1 = deckBaseY + Math.sin(t1 * Math.PI) * archHeight
    const underY0 = 0.1 + Math.sin(t0 * Math.PI) * (archHeight + 0.26)
    const underY1 = 0.1 + Math.sin(t1 * Math.PI) * (archHeight + 0.26)

    const mapSpan = (spanT: number, acrossOffset: number, y: number) =>
      startEdge === 0
        ? mapQuadPoint(corners, 0.5 + acrossOffset, spanT, y, 0.25)
        : mapQuadPoint(corners, spanT, 0.5 + acrossOffset, y, 0.25)

    const lT0 = mapSpan(t0, -halfWidth, archY0)
    const rT0 = mapSpan(t0, halfWidth, archY0)
    const rT1 = mapSpan(t1, halfWidth, archY1)
    const lT1 = mapSpan(t1, -halfWidth, archY1)
    const lB0 = mapSpan(t0, -halfWidth, underY0)
    const rB0 = mapSpan(t0, halfWidth, underY0)
    const rB1 = mapSpan(t1, halfWidth, underY1)
    const lB1 = mapSpan(t1, -halfWidth, underY1)
    const dirLeft: Vector3Tuple =
      startEdge === 0
        ? computeEdgeOutwardNormal(corners, 3)
        : computeEdgeOutwardNormal(corners, 0)
    const dirRight: Vector3Tuple = [-dirLeft[0], 0, -dirLeft[2]]

    pushFlatQuad(
      buckets.trim,
      lT0,
      rT0,
      rT1,
      lT1,
      KYOTO_CEDAR,
      0.94,
      meta,
      [0, 1, 0],
    )
    pushFlatQuad(
      buckets.trim,
      rB0,
      lB0,
      lB1,
      rB1,
      KYOTO_YAKISUGI,
      0.62,
      meta,
      [0, -1, 0],
    )
    pushFlatQuad(
      buckets.trim,
      lB0,
      lB1,
      lT1,
      lT0,
      KYOTO_VERMILION,
      0.92,
      meta,
      dirLeft,
    )
    pushFlatQuad(
      buckets.trim,
      rB1,
      rB0,
      rT0,
      rT1,
      KYOTO_VERMILION,
      0.92,
      meta,
      dirRight,
    )
    // Vermilion curved handrail
    const railH = 0.2
    pushFlatQuad(
      buckets.trim,
      [lT0[0], lT0[1] + railH - 0.04, lT0[2]],
      [lT1[0], lT1[1] + railH - 0.04, lT1[2]],
      [lT1[0], lT1[1] + railH, lT1[2]],
      [lT0[0], lT0[1] + railH, lT0[2]],
      KYOTO_VERMILION,
      1.02,
      meta,
      dirLeft,
    )
    pushFlatQuad(
      buckets.trim,
      [rT1[0], rT1[1] + railH - 0.04, rT1[2]],
      [rT0[0], rT0[1] + railH - 0.04, rT0[2]],
      [rT0[0], rT0[1] + railH, rT0[2]],
      [rT1[0], rT1[1] + railH, rT1[2]],
      KYOTO_VERMILION,
      1.02,
      meta,
      dirRight,
    )
    if (segment === 0 || segment === spanSegments - 1) {
      const endT = segment === 0 ? 0.02 : 0.98
      const endY = deckBaseY + Math.sin(endT * Math.PI) * archHeight
      for (const sideOffset of [-halfWidth, halfWidth]) {
        const postBase = mapSpan(endT, sideOffset, endY)
        pushCylinder(
          buckets.trim,
          postBase[0],
          postBase[1],
          postBase[1] + 0.28,
          postBase[2],
          0.038,
          0.036,
          6,
          KYOTO_VERMILION,
          0.92,
          1.0,
          meta,
        )
        pushLowPolySphere(
          buckets.trim,
          [postBase[0], postBase[1] + 0.3, postBase[2]],
          0.048,
          0.052,
          0.048,
          KYOTO_BRONZE,
          meta,
          0,
          4,
          6,
        )
      }
    }
  }
}

function buildKyotoLanternString(
  line: AlleyClothesline,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
) {
  const meta: VertexMeta = {
    cellIndex: -1,
    revealDelay: line.revealOrder * REVEAL_WAVE_SECONDS + 0.35,
    pivotX: (line.startPoint.x + line.endPoint.x) * 0.5,
    pivotY: line.height,
    pivotZ: (line.startPoint.z + line.endPoint.z) * 0.5,
    windowSeed: 0,
    isLamp: 0,
    swayWeight: 0.045,
  }
  const dx = line.endPoint.x - line.startPoint.x
  const dz = line.endPoint.z - line.startPoint.z
  const len = Math.max(0.01, Math.hypot(dx, dz))
  const dir: Vector3Tuple = [dx / len, 0, dz / len]
  const side: Vector3Tuple = [-dir[2], 0, dir[0]]
  const sag = 0.22
  const lanternCount = 5
  for (let index = 0; index < lanternCount; index++) {
    const t = 0.18 + (index / Math.max(1, lanternCount - 1)) * 0.64
    const y = line.height - Math.sin(t * Math.PI) * sag
    buildChochinLantern(
      instances,
      line.startPoint.x + dx * t,
      y - 0.1,
      line.startPoint.z + dz * t,
      index % 2 === 0 ? KYOTO_CHOCHIN_RED : KYOTO_CHOCHIN_CREAM,
      0.068,
      0.135,
      meta,
    )
  }
  const cordSteps = 8
  for (let step = 0; step < cordSteps; step++) {
    const t0 = step / cordSteps
    const t1 = (step + 1) / cordSteps
    const y0 = line.height - Math.sin(t0 * Math.PI) * sag
    const y1 = line.height - Math.sin(t1 * Math.PI) * sag
    pushLocalBox(
      buckets.trim,
      [
        line.startPoint.x + dx * ((t0 + t1) * 0.5),
        (y0 + y1) * 0.5,
        line.startPoint.z + dz * ((t0 + t1) * 0.5),
      ],
      dir,
      [0, 1, 0],
      side,
      (len / cordSteps) * 0.52,
      0.008,
      0.008,
      KYOTO_YAKISUGI,
      0.68,
      { ...meta, swayWeight: 0.016 },
    )
  }
}

function buildNeoHarborLightPylon(
  instances: InstanceBatchCollector,
  x: number,
  baseY: number,
  z: number,
  neonColor: THREE.Color,
  meta: VertexMeta,
) {
  const position: Vector3Tuple = [x, baseY, z]
  const right: Vector3Tuple = [1, 0, 0]
  const up: Vector3Tuple = [0, 1, 0]
  const forward: Vector3Tuple = [0, 0, 1]
  pushInstance(
    instances,
    "neo-pylon-frame",
    position,
    right,
    up,
    forward,
    1,
    1,
    1,
    meta,
  )
  pushInstance(
    instances,
    "neo-pylon-glow",
    position,
    right,
    up,
    forward,
    1,
    1,
    1,
    meta,
    neonColor,
  )
}

function buildNeoHarborPlinthAndCourtyard(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
  meta: VertexMeta,
) {
  const corners = cell.quad.corners
  const isCourtyard = cell.kind === "courtyard"
  const deckColor = isCourtyard ? NEO_CONCRETE_MID : NEO_DECK_PLATE
  const p0 = mapQuadPoint(corners, 0, 0, DECK_TOP_Y, 0)
  const p1 = mapQuadPoint(corners, 1, 0, DECK_TOP_Y, 0)
  const p2 = mapQuadPoint(corners, 1, 1, DECK_TOP_Y, 0)
  const p3 = mapQuadPoint(corners, 0, 1, DECK_TOP_Y, 0)
  pushFlatQuad(
    buckets.stone,
    p0,
    p1,
    p2,
    p3,
    deckColor,
    0.96,
    meta,
    [0, 1, 0],
    1.2,
    1.2,
  )

  const waterlineNeon = cell.cellIndex % 3 === 0 ? NEO_AMBER : NEO_CYAN
  const neonMeta: VertexMeta = { ...meta, isLamp: 2.0, windowSeed: 0 }

  for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
    if (!cell.exposedWaterEdges[edgeIndex]) continue
    const outward = computeEdgeOutwardNormal(corners, edgeIndex)
    const levels = [
      { y: SEAWALL_BOTTOM_Y, inset: -0.05 },
      { y: 0.04, inset: -0.02 },
      { y: 0.24, inset: 0 },
      { y: DECK_TOP_Y, inset: 0 },
    ]
    for (let layer = 0; layer < levels.length - 1; layer++) {
      const lower = levels[layer]
      const upper = levels[layer + 1]
      const [u0L, v0L] = edgeLocalToUV(edgeIndex, 0, lower.inset)
      const [u1L, v1L] = edgeLocalToUV(edgeIndex, 1, lower.inset)
      const [u0U, v0U] = edgeLocalToUV(edgeIndex, 0, upper.inset)
      const [u1U, v1U] = edgeLocalToUV(edgeIndex, 1, upper.inset)
      const lowerColor = neoHarborSeawallColorAtY(lower.y)
      const upperColor = neoHarborSeawallColorAtY(upper.y)
      pushQuad(
        buckets.stone,
        mapQuadPoint(corners, u0L, v0L, lower.y, 0),
        mapQuadPoint(corners, u1L, v1L, lower.y, 0),
        mapQuadPoint(corners, u1U, v1U, upper.y, 0),
        mapQuadPoint(corners, u0U, v0U, upper.y, 0),
        lowerColor,
        lowerColor,
        upperColor,
        upperColor,
        meta,
        outward,
        1.2,
        0.5,
      )
    }
    // Crisp dark steel coping ledge
    const [cu0, cv0] = edgeLocalToUV(edgeIndex, 0, -0.03)
    const [cu1, cv1] = edgeLocalToUV(edgeIndex, 1, -0.03)
    const startW = mapQuadPoint(corners, cu0, cv0, DECK_TOP_Y, 0)
    const endW = mapQuadPoint(corners, cu1, cv1, DECK_TOP_Y, 0)
    const edgeLen = Math.hypot(endW[0] - startW[0], endW[2] - startW[2])
    const tangent = computeEdgeTangent(corners, edgeIndex)
    pushLocalBox(
      buckets.trim,
      [
        (startW[0] + endW[0]) * 0.5,
        DECK_TOP_Y - 0.02,
        (startW[2] + endW[2]) * 0.5,
      ],
      tangent,
      [0, 1, 0],
      outward,
      edgeLen * 0.5,
      0.036,
      0.045,
      NEO_DARK_STEEL,
      0.92,
      meta,
    )
    // Glowing neon waterline dock strip
    pushLocalBox(
      buckets.window,
      [
        (startW[0] + endW[0]) * 0.5 + outward[0] * 0.014,
        0.16,
        (startW[2] + endW[2]) * 0.5 + outward[2] * 0.014,
      ],
      tangent,
      [0, 1, 0],
      outward,
      edgeLen * 0.42,
      0.022,
      0.016,
      waterlineNeon,
      1.0,
      neonMeta,
    )
  }

  if (!isCourtyard) return

  const centerX = cell.quad.center.x
  const centerZ = cell.quad.center.z

  if (cell.courtyardFeature === "garden-tree") {
    // Hydroponic bio-dome planter with glowing cyan rim & geometric synth-trees
    pushCylinder(
      buckets.trim,
      centerX,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.14,
      centerZ,
      0.44,
      0.44,
      8,
      NEO_DARK_STEEL,
      0.86,
      0.96,
      meta,
    )
    pushCylinder(
      buckets.window,
      centerX,
      DECK_TOP_Y + 0.13,
      DECK_TOP_Y + 0.165,
      centerZ,
      0.46,
      0.46,
      8,
      NEO_CYAN,
      1.0,
      1.0,
      neonMeta,
      false,
      false,
    )
    pushCylinder(
      buckets.trim,
      centerX,
      DECK_TOP_Y + 0.14,
      DECK_TOP_Y + 0.68,
      centerZ,
      0.06,
      0.04,
      6,
      NEO_DARK_STEEL,
      0.88,
      0.98,
      meta,
    )
    for (let tier = 0; tier < 3; tier++) {
      pushCylinder(
        buckets.foliage,
        centerX,
        DECK_TOP_Y + 0.42 + tier * 0.2,
        DECK_TOP_Y + 0.68 + tier * 0.18,
        centerZ,
        0.34 - tier * 0.08,
        0.04,
        6,
        NEO_SYNTH_FOLIAGE[tier % NEO_SYNTH_FOLIAGE.length],
        0.92,
        1.06,
        meta,
      )
    }
  } else if (cell.courtyardFeature === "fountain") {
    // Holographic data-core plaza with stacked glowing neon rings
    pushCylinder(
      buckets.trim,
      centerX,
      DECK_TOP_Y,
      DECK_TOP_Y + 0.16,
      centerZ,
      0.46,
      0.38,
      8,
      NEO_DARK_STEEL,
      0.84,
      0.98,
      meta,
    )
    pushCylinder(
      buckets.window,
      centerX,
      DECK_TOP_Y + 0.16,
      DECK_TOP_Y + 0.86,
      centerZ,
      0.09,
      0.04,
      8,
      NEO_CYAN,
      1.0,
      1.0,
      neonMeta,
    )
    pushCylinder(
      buckets.window,
      centerX,
      DECK_TOP_Y + 0.38,
      DECK_TOP_Y + 0.43,
      centerZ,
      0.34,
      0.34,
      12,
      NEO_MAGENTA,
      1.0,
      1.0,
      neonMeta,
      false,
      false,
    )
    pushCylinder(
      buckets.window,
      centerX,
      DECK_TOP_Y + 0.64,
      DECK_TOP_Y + 0.68,
      centerZ,
      0.22,
      0.22,
      12,
      NEO_CYAN,
      1.0,
      1.0,
      neonMeta,
      false,
      false,
    )
  } else {
    // Transit deck with neon pylon & glowing cargo crates
    buildNeoHarborLightPylon(
      instances,
      centerX + 0.2,
      DECK_TOP_Y,
      centerZ - 0.16,
      NEO_CYAN,
      meta,
    )
    pushAxisBox(
      buckets.trim,
      centerX - 0.18,
      DECK_TOP_Y + 0.12,
      centerZ + 0.14,
      0.32,
      0.24,
      0.26,
      NEO_STEEL_TOP,
      0.9,
      meta,
    )
    pushAxisBox(
      buckets.window,
      centerX - 0.18,
      DECK_TOP_Y + 0.245,
      centerZ + 0.14,
      0.28,
      0.02,
      0.22,
      NEO_AMBER,
      1.0,
      neonMeta,
    )
    pushAxisBox(
      buckets.trim,
      centerX - 0.22,
      DECK_TOP_Y + 0.09,
      centerZ - 0.2,
      0.36,
      0.05,
      0.16,
      NEO_DARK_STEEL,
      0.88,
      meta,
    )
  }
}

function buildNeoHarborRoof(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  roofColor: THREE.Color,
  neonColor: THREE.Color,
  wallTopY: number,
  topInsets: [number, number, number, number],
  meta: VertexMeta,
  chimneyOutlets: TownMeshBundle["exactChimneyOutlets"],
  weathervaneAnchors: TownMeshBundle["exactWeathervaneAnchors"],
) {
  const corners = cell.quad.corners
  const random = createSeededRandom(cell.seed + 557)
  const neonMeta: VertexMeta = { ...meta, isLamp: 2.0, windowSeed: 0 }

  const roofPoint = (cornerIndex: number, y: number): Vector3Tuple => {
    const incomingEdge = (cornerIndex + 3) % 4
    const outgoingEdge = cornerIndex
    const insetIncoming = topInsets[incomingEdge]
    const insetOutgoing = topInsets[outgoingEdge]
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
    return mapQuadPoint(corners, u, v, y, 0)
  }

  const r0 = roofPoint(0, wallTopY)
  const r1 = roofPoint(1, wallTopY)
  const r2 = roofPoint(2, wallTopY)
  const r3 = roofPoint(3, wallTopY)
  pushFlatQuad(buckets.roof, r0, r1, r2, r3, roofColor, 0.94, meta, [0, 1, 0])

  const center = mapQuadPoint(corners, 0.5, 0.5, wallTopY, 0)

  const addExhaustStack = (heightOffset: number) => {
    if (!cell.hasChimney) return
    const stackX = center[0] + (random() - 0.5) * 0.28
    const stackZ = center[2] + (random() - 0.5) * 0.28
    const stackH = heightOffset + 0.34
    pushCylinder(
      buckets.trim,
      stackX,
      wallTopY,
      wallTopY + stackH,
      stackZ,
      0.08,
      0.068,
      6,
      NEO_DARK_STEEL,
      0.86,
      1.0,
      meta,
    )
    pushCylinder(
      buckets.window,
      stackX,
      wallTopY + stackH - 0.04,
      wallTopY + stackH + 0.01,
      stackZ,
      0.075,
      0.075,
      6,
      NEO_AMBER,
      1.0,
      1.0,
      neonMeta,
      false,
      false,
    )
    chimneyOutlets.push({
      cellIndex: cell.cellIndex,
      x: stackX,
      y: wallTopY + stackH + 0.04,
      z: stackZ,
      revealOrder: cell.revealOrder,
      phase: random() * Math.PI * 2,
    })
  }

  if (cell.roofStyle === "terrace") {
    // Helipad deck with dark steel parapet & glowing cross/ring
    const parapetHeight = 0.14
    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      if (cell.matchingNeighborHeights[edgeIndex]) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const tangent = computeEdgeTangent(corners, edgeIndex)
      const [u0, v0] = edgeLocalToUV(edgeIndex, 0, topInsets[edgeIndex])
      const [u1, v1] = edgeLocalToUV(edgeIndex, 1, topInsets[edgeIndex])
      const sPt = mapQuadPoint(corners, u0, v0, wallTopY, 0)
      const ePt = mapQuadPoint(corners, u1, v1, wallTopY, 0)
      const len = Math.hypot(ePt[0] - sPt[0], ePt[2] - sPt[2])
      pushLocalBox(
        buckets.trim,
        [
          (sPt[0] + ePt[0]) * 0.5,
          wallTopY + parapetHeight * 0.5,
          (sPt[2] + ePt[2]) * 0.5,
        ],
        tangent,
        [0, 1, 0],
        outward,
        len * 0.5,
        parapetHeight * 0.5,
        0.04,
        NEO_DARK_STEEL,
        0.92,
        meta,
      )
    }
    pushCylinder(
      buckets.window,
      center[0],
      wallTopY + 0.01,
      wallTopY + 0.025,
      center[2],
      0.38,
      0.38,
      12,
      NEO_CYAN,
      1.0,
      1.0,
      neonMeta,
      false,
      false,
    )
    pushAxisBox(
      buckets.window,
      center[0],
      wallTopY + 0.02,
      center[2],
      0.26,
      0.016,
      0.06,
      NEO_AMBER,
      1.0,
      neonMeta,
    )
    pushAxisBox(
      buckets.window,
      center[0],
      wallTopY + 0.02,
      center[2],
      0.06,
      0.016,
      0.26,
      NEO_AMBER,
      1.0,
      neonMeta,
    )
    // Compact chiller HVAC box
    pushAxisBox(
      buckets.stone,
      center[0] - 0.24,
      wallTopY + 0.14,
      center[2] - 0.22,
      0.22,
      0.24,
      0.18,
      NEO_STEEL_TOP,
      0.92,
      meta,
    )
    return
  }

  if (cell.roofStyle === "gable") {
    // Asymmetrical canted sawtooth solar-panel canopy
    const highY = wallTopY + 0.56
    const lowY = wallTopY + 0.08
    const axis = cell.roofAxis
    const pLow0 = axis === 0 ? roofPoint(0, lowY) : roofPoint(0, highY)
    const pLow1 = axis === 0 ? roofPoint(1, lowY) : roofPoint(1, lowY)
    const pHigh2 = axis === 0 ? roofPoint(2, highY) : roofPoint(2, lowY)
    const pHigh3 = axis === 0 ? roofPoint(3, highY) : roofPoint(3, highY)

    pushFlatQuad(
      buckets.roof,
      pLow0,
      pLow1,
      pHigh2,
      pHigh3,
      NEO_SOLAR_CELL,
      1.02,
      meta,
      [0, 1, 0],
      2.0,
      2.0,
    )
    // Vertical glazed side fin & glowing neon edge strip
    if (axis === 0) {
      pushFlatQuad(
        buckets.window,
        roofPoint(2, wallTopY),
        roofPoint(3, wallTopY),
        pHigh3,
        pHigh2,
        neonColor,
        1.0,
        neonMeta,
        computeEdgeOutwardNormal(corners, 2),
      )
      pushFlatQuad(
        buckets.trim,
        roofPoint(1, wallTopY),
        roofPoint(2, wallTopY),
        pHigh2,
        pLow1,
        NEO_DARK_STEEL,
        0.86,
        meta,
        computeEdgeOutwardNormal(corners, 1),
      )
      pushFlatQuad(
        buckets.trim,
        roofPoint(3, wallTopY),
        roofPoint(0, wallTopY),
        pLow0,
        pHigh3,
        NEO_DARK_STEEL,
        0.86,
        meta,
        computeEdgeOutwardNormal(corners, 3),
      )
    } else {
      pushFlatQuad(
        buckets.window,
        roofPoint(3, wallTopY),
        roofPoint(0, wallTopY),
        pLow0,
        pHigh3,
        neonColor,
        1.0,
        neonMeta,
        computeEdgeOutwardNormal(corners, 3),
      )
      pushFlatQuad(
        buckets.trim,
        roofPoint(0, wallTopY),
        roofPoint(1, wallTopY),
        pLow1,
        pLow0,
        NEO_DARK_STEEL,
        0.86,
        meta,
        computeEdgeOutwardNormal(corners, 0),
      )
      pushFlatQuad(
        buckets.trim,
        roofPoint(2, wallTopY),
        roofPoint(3, wallTopY),
        pHigh3,
        pHigh2,
        NEO_DARK_STEEL,
        0.86,
        meta,
        computeEdgeOutwardNormal(corners, 2),
      )
    }
    addExhaustStack(0.45)
    return
  }

  if (cell.roofStyle === "hip") {
    // Stepped brutalist penthouse mechanical crown
    pushAxisBox(
      buckets.trim,
      center[0],
      wallTopY + 0.18,
      center[2],
      0.86,
      0.36,
      0.86,
      NEO_DARK_STEEL,
      0.92,
      meta,
    )
    pushAxisBox(
      buckets.stone,
      center[0],
      wallTopY + 0.44,
      center[2],
      0.56,
      0.22,
      0.56,
      NEO_STEEL_TOP,
      0.96,
      meta,
    )
    pushAxisBox(
      buckets.window,
      center[0],
      wallTopY + 0.36,
      center[2],
      0.89,
      0.045,
      0.89,
      neonColor,
      1.0,
      neonMeta,
    )
    addExhaustStack(0.48)
    return
  }

  if (cell.roofStyle === "dome") {
    // Geodesic radar conservatory
    const drumRadius = 0.46
    pushCylinder(
      buckets.trim,
      center[0],
      wallTopY,
      wallTopY + 0.32,
      center[2],
      drumRadius,
      drumRadius,
      10,
      NEO_DARK_STEEL,
      0.9,
      1.0,
      meta,
    )
    pushCylinder(
      buckets.window,
      center[0],
      wallTopY + 0.14,
      wallTopY + 0.22,
      center[2],
      drumRadius + 0.018,
      drumRadius + 0.018,
      10,
      NEO_CYAN,
      1.0,
      1.0,
      neonMeta,
      false,
      false,
    )
    pushLowPolySphere(
      buckets.roof,
      [center[0], wallTopY + 0.32, center[2]],
      drumRadius + 0.02,
      0.52,
      drumRadius + 0.02,
      NEO_STEEL_TOP,
      meta,
      0,
      5,
      10,
    )
    pushCylinder(
      buckets.trim,
      center[0],
      wallTopY + 0.8,
      wallTopY + 1.18,
      center[2],
      0.032,
      0.014,
      6,
      NEO_DARK_STEEL,
      0.94,
      1.0,
      meta,
    )
    pushLowPolySphere(
      buckets.window,
      [center[0], wallTopY + 1.2, center[2]],
      0.06,
      0.06,
      0.06,
      neonColor,
      neonMeta,
      0,
      4,
      6,
    )
    return
  }

  // Arcology signal spire ("spire")
  pushCylinder(
    buckets.trim,
    center[0],
    wallTopY,
    wallTopY + 0.24,
    center[2],
    0.48,
    0.34,
    8,
    NEO_DARK_STEEL,
    0.9,
    1.0,
    meta,
  )
  pushCylinder(
    buckets.window,
    center[0],
    wallTopY + 0.18,
    wallTopY + 0.36,
    center[2],
    0.36,
    0.3,
    8,
    neonColor,
    1.0,
    1.0,
    neonMeta,
    false,
    false,
  )
  // Tapered lattice mast
  pushCylinder(
    buckets.trim,
    center[0],
    wallTopY + 0.24,
    wallTopY + 2.28,
    center[2],
    0.16,
    0.028,
    6,
    NEO_DARK_STEEL,
    0.92,
    1.05,
    meta,
  )
  // Two cantilevered glowing halo rings
  pushCylinder(
    buckets.window,
    center[0],
    wallTopY + 0.86,
    wallTopY + 0.94,
    center[2],
    0.34,
    0.34,
    12,
    NEO_CYAN,
    1.0,
    1.0,
    neonMeta,
    false,
    false,
  )
  pushCylinder(
    buckets.window,
    center[0],
    wallTopY + 1.48,
    wallTopY + 1.54,
    center[2],
    0.22,
    0.22,
    12,
    NEO_MAGENTA,
    1.0,
    1.0,
    neonMeta,
    false,
    false,
  )
  pushLowPolySphere(
    buckets.window,
    [center[0], wallTopY + 2.3, center[2]],
    0.072,
    0.072,
    0.072,
    neonColor,
    neonMeta,
    0,
    4,
    6,
  )
  weathervaneAnchors.push({
    cellIndex: cell.cellIndex,
    x: center[0],
    y: wallTopY + 2.38,
    z: center[2],
    revealOrder: cell.revealOrder,
    phase: random() * Math.PI * 2,
  })
}

function buildNeoHarborBuilding(
  cell: TownCell,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
  instances: InstanceBatchCollector,
  meta: VertexMeta,
  chimneyOutlets: ExactOutletAnchor[],
  weathervaneAnchors: ExactOutletAnchor[],
) {
  const corners = cell.quad.corners
  const random = createSeededRandom(cell.seed + 101)
  const wallColor = new THREE.Color(cell.palette.wallHex)
  wallColor.offsetHSL(0, 0, cell.colorVariation * 0.6)
  const roofColor = new THREE.Color(cell.palette.roofHex)
  const neonColor = new THREE.Color(cell.palette.shutterHex)
  const neonMeta: VertexMeta = { ...meta, isLamp: 2.0, windowSeed: 0 }

  const baseInsets: [number, number, number, number] = [
    cell.matchingNeighborHeights[0] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[1] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[2] ? 0 : WALL_OPEN_INSET,
    cell.matchingNeighborHeights[3] ? 0 : WALL_OPEN_INSET,
  ]

  const getFloorInsets = (floor: number): [number, number, number, number] => {
    const setback =
      cell.storyCount >= 5 && floor === cell.storyCount - 1
        ? 0.14
        : cell.storyCount >= 4 && floor >= cell.storyCount - 2
          ? 0.08
          : 0
    if (setback === 0) return baseInsets
    return [
      cell.neighborStoryCounts[0] > floor ? 0 : baseInsets[0] + setback,
      cell.neighborStoryCounts[1] > floor ? 0 : baseInsets[1] + setback,
      cell.neighborStoryCounts[2] > floor ? 0 : baseInsets[2] + setback,
      cell.neighborStoryCounts[3] > floor ? 0 : baseInsets[3] + setback,
    ]
  }

  const pointAt = (
    insets: [number, number, number, number],
    cornerIndex: number,
    y: number,
  ): Vector3Tuple => {
    const incomingEdge = (cornerIndex + 3) % 4
    const outgoingEdge = cornerIndex
    const insetIncoming = insets[incomingEdge]
    const insetOutgoing = insets[outgoingEdge]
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
    return mapQuadPoint(corners, u, v, y, 0)
  }

  const wallTopY = DECK_TOP_Y + cell.storyCount * STORY_HEIGHT

  for (let floor = 0; floor < cell.storyCount; floor++) {
    const bottomY = DECK_TOP_Y + floor * STORY_HEIGHT
    const topY = bottomY + STORY_HEIGHT
    const floorInsets = getFloorInsets(floor)
    const prevInsets = floor > 0 ? getFloorInsets(floor - 1) : floorInsets

    // Watertight setback deck ledge cap when upper story steps inward
    if (floor > 0) {
      for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
        if (floorInsets[edgeIndex] <= prevInsets[edgeIndex] + 0.001) continue
        const [u0O, v0O] = edgeLocalToUV(edgeIndex, 0, prevInsets[edgeIndex])
        const [u1O, v1O] = edgeLocalToUV(edgeIndex, 1, prevInsets[edgeIndex])
        const [u0I, v0I] = edgeLocalToUV(edgeIndex, 0, floorInsets[edgeIndex])
        const [u1I, v1I] = edgeLocalToUV(edgeIndex, 1, floorInsets[edgeIndex])
        pushFlatQuad(
          buckets.trim,
          mapQuadPoint(corners, u0O, v0O, bottomY, 0),
          mapQuadPoint(corners, u1O, v1O, bottomY, 0),
          mapQuadPoint(corners, u1I, v1I, bottomY, 0),
          mapQuadPoint(corners, u0I, v0I, bottomY, 0),
          NEO_DARK_STEEL,
          0.92,
          meta,
          [0, 1, 0],
        )
      }
    }

    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      if (cell.neighborStoryCounts[edgeIndex] > floor) continue
      const outward = computeEdgeOutwardNormal(corners, edgeIndex)
      const tangent = computeEdgeTangent(corners, edgeIndex)
      const startCorner = edgeIndex
      const endCorner = (edgeIndex + 1) % 4
      const leftNeighbor = cell.neighborStoryCounts[(edgeIndex + 3) % 4]
      const rightNeighbor = cell.neighborStoryCounts[(edgeIndex + 1) % 4]
      const baseFactor = floor === 0 ? 0.78 : 0.92
      const topFactor = floor === cell.storyCount - 1 ? 0.86 : 0.98
      const leftAlley = leftNeighbor > floor ? 0.82 : 1.0
      const rightAlley = rightNeighbor > floor ? 0.82 : 1.0

      pushQuad(
        buckets.stucco,
        pointAt(floorInsets, startCorner, bottomY),
        pointAt(floorInsets, endCorner, bottomY),
        pointAt(floorInsets, endCorner, topY),
        pointAt(floorInsets, startCorner, topY),
        shadeColorTuple(wallColor, baseFactor * leftAlley),
        shadeColorTuple(wallColor, baseFactor * rightAlley),
        shadeColorTuple(wallColor, topFactor * rightAlley),
        shadeColorTuple(wallColor, topFactor * leftAlley),
        meta,
        outward,
        1.4,
        0.9,
      )

      const [cu0, cv0] = edgeLocalToUV(edgeIndex, 0, floorInsets[edgeIndex])
      const [cu1, cv1] = edgeLocalToUV(edgeIndex, 1, floorInsets[edgeIndex])
      const startW = mapQuadPoint(corners, cu0, cv0, topY, 0)
      const endW = mapQuadPoint(corners, cu1, cv1, topY, 0)
      const edgeLength = Math.hypot(endW[0] - startW[0], endW[2] - startW[2])

      // Dark steel horizontal floor-slab band between stories
      pushLocalBox(
        buckets.trim,
        [
          (startW[0] + endW[0]) * 0.5 + outward[0] * 0.025,
          topY,
          (startW[2] + endW[2]) * 0.5 + outward[2] * 0.025,
        ],
        tangent,
        [0, 1, 0],
        outward,
        edgeLength * 0.5,
        0.036,
        0.044,
        NEO_DARK_STEEL,
        0.94,
        meta,
        0.94,
        0.94 * 0.72,
        BOX_FACE_NO_BACK,
      )

      // Horizontal ribbon glass windows (or ground airlock door + neon canopy)
      const midPoint: Vector3Tuple = [
        (startW[0] + endW[0]) * 0.5,
        bottomY + STORY_HEIGHT * 0.52,
        (startW[2] + endW[2]) * 0.5,
      ]
      if (
        floor === 0
        && cell.neighborStoryCounts[edgeIndex] === 0
        && random() < 0.65
      ) {
        // Dark steel airlock entry
        pushLocalBox(
          buckets.trim,
          [
            midPoint[0] + outward[0] * 0.018,
            bottomY + 0.24,
            midPoint[2] + outward[2] * 0.018,
          ],
          tangent,
          [0, 1, 0],
          outward,
          Math.min(0.24, edgeLength * 0.22),
          0.22,
          0.024,
          NEO_DARK_STEEL,
          0.85,
          meta,
          0.85,
          0.85 * 0.72,
          BOX_FACE_NO_BACK,
        )
        // Lit neon overhang canopy
        if (cell.hasAwning || random() < 0.52) {
          pushLocalBox(
            buckets.trim,
            [
              midPoint[0] + outward[0] * 0.14,
              bottomY + 0.48,
              midPoint[2] + outward[2] * 0.14,
            ],
            tangent,
            [0, 1, 0],
            outward,
            Math.min(0.36, edgeLength * 0.34),
            0.025,
            0.14,
            NEO_DARK_STEEL,
            0.94,
            meta,
            0.94,
            0.94 * 0.72,
            BOX_FACE_NO_BACK,
          )
          pushLocalBox(
            buckets.window,
            [
              midPoint[0] + outward[0] * 0.275,
              bottomY + 0.48,
              midPoint[2] + outward[2] * 0.275,
            ],
            tangent,
            [0, 1, 0],
            outward,
            Math.min(0.36, edgeLength * 0.34),
            0.02,
            0.018,
            neonColor,
            1.0,
            neonMeta,
            1.0,
            0.72,
            BOX_FACE_NO_BACK,
          )
        }
      } else {
        // Two-segment sleek ribbon glazing
        const ribbonHalfW = Math.max(0.18, edgeLength * 0.38)
        pushInstance(
          instances,
          "neo-ribbon-glass",
          midPoint,
          tangent,
          [0, 1, 0],
          outward,
          ribbonHalfW,
          1,
          1,
          meta,
          undefined,
          random(),
        )
        // Slim center mullion divider
        pushInstance(
          instances,
          "neo-ribbon-mullion",
          midPoint,
          tangent,
          [0, 1, 0],
          outward,
          1,
          1,
          1,
          meta,
        )
      }

      // Signature vertical protruding neon signboard on open upper stories
      if (
        cell.neighborStoryCounts[edgeIndex] === 0
        && floor >= 1
        && floor === Math.min(2, cell.storyCount - 1)
        && random() < 0.56
      ) {
        const signNeon =
          NEO_NEON_PALETTE[
            (cell.cellIndex + edgeIndex + floor) % NEO_NEON_PALETTE.length
          ]
        const [su, sv] = edgeLocalToUV(edgeIndex, 0.82, floorInsets[edgeIndex])
        const signBase = mapQuadPoint(
          corners,
          su,
          sv,
          bottomY + STORY_HEIGHT * 0.45,
          0,
        )
        pushInstance(
          instances,
          "neo-sign-brackets",
          signBase,
          tangent,
          [0, 1, 0],
          outward,
          1,
          1,
          1,
          meta,
        )
        pushInstance(
          instances,
          "neo-sign-blade",
          signBase,
          tangent,
          [0, 1, 0],
          outward,
          1,
          1,
          1,
          meta,
          signNeon,
        )
      }
    }

    // Structural steel corner exo-columns
    for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
      const prevOpen = cell.neighborStoryCounts[(cornerIndex + 3) % 4] <= floor
      const nextOpen = cell.neighborStoryCounts[cornerIndex] <= floor
      if (!prevOpen || !nextOpen) continue
      const pos = pointAt(
        floorInsets,
        cornerIndex,
        bottomY + STORY_HEIGHT * 0.5,
      )
      pushAxisBox(
        buckets.trim,
        pos[0],
        pos[1],
        pos[2],
        0.088,
        STORY_HEIGHT + 0.02,
        0.088,
        NEO_DARK_STEEL,
        0.92,
        meta,
      )
    }
  }

  if (cell.hasStreetLamp && cell.streetLampEdgeIndex !== null) {
    const [lu, lv] = edgeLocalToUV(cell.streetLampEdgeIndex, 0.85, 0.01)
    const lampPos = mapQuadPoint(corners, lu, lv, DECK_TOP_Y, 0)
    buildNeoHarborLightPylon(
      instances,
      lampPos[0],
      DECK_TOP_Y,
      lampPos[2],
      neonColor,
      meta,
    )
  }

  if (cell.hasPier && cell.pierEdgeIndex !== null) {
    const edgeIndex = cell.pierEdgeIndex
    const outward = computeEdgeOutwardNormal(corners, edgeIndex)
    const tangent = computeEdgeTangent(corners, edgeIndex)
    const [pu, pv] = edgeLocalToUV(edgeIndex, 0.5, 0)
    const edgeMid = mapQuadPoint(corners, pu, pv, DECK_TOP_Y - 0.12, 0)
    pushLocalBox(
      buckets.trim,
      [edgeMid[0] + outward[0] * 0.36, 0.24, edgeMid[2] + outward[2] * 0.36],
      tangent,
      [0, 1, 0],
      outward,
      0.28,
      0.045,
      0.36,
      NEO_STEEL_TOP,
      0.92,
      meta,
    )
    for (const side of [-1, 1]) {
      for (const depth of [0.22, 0.62]) {
        pushCylinder(
          buckets.trim,
          edgeMid[0] + outward[0] * depth + tangent[0] * side * 0.22,
          SEAWALL_BOTTOM_Y,
          0.4,
          edgeMid[2] + outward[2] * depth + tangent[2] * side * 0.22,
          0.046,
          0.044,
          6,
          NEO_DARK_STEEL,
          0.6,
          0.95,
          meta,
        )
      }
    }
    pushCylinder(
      buckets.window,
      edgeMid[0] + outward[0] * 0.62 + tangent[0] * 0.22,
      0.38,
      0.52,
      edgeMid[2] + outward[2] * 0.62 + tangent[2] * 0.22,
      0.042,
      0.042,
      6,
      neonColor,
      1.0,
      1.0,
      neonMeta,
    )
  }

  buildNeoHarborRoof(
    cell,
    buckets,
    roofColor,
    neonColor,
    wallTopY,
    getFloorInsets(cell.storyCount - 1),
    meta,
    chimneyOutlets,
    weathervaneAnchors,
  )
}

function buildNeoHarborBridge(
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
  const neonMeta: VertexMeta = { ...meta, isLamp: 2.0, windowSeed: 0 }
  const neonColor = bridge.cellIndex % 2 === 0 ? NEO_CYAN : NEO_MAGENTA
  const [startEdge] = bridge.edgePair
  const spanSegments = 6
  const deckY = DECK_TOP_Y + 0.18
  const halfWidth = 0.3

  for (let segment = 0; segment < spanSegments; segment++) {
    const t0 = segment / spanSegments
    const t1 = (segment + 1) / spanSegments
    const mapSpan = (spanT: number, acrossOffset: number, y: number) =>
      startEdge === 0
        ? mapQuadPoint(corners, 0.5 + acrossOffset, spanT, y, 0)
        : mapQuadPoint(corners, spanT, 0.5 + acrossOffset, y, 0)

    const lT0 = mapSpan(t0, -halfWidth, deckY)
    const rT0 = mapSpan(t0, halfWidth, deckY)
    const rT1 = mapSpan(t1, halfWidth, deckY)
    const lT1 = mapSpan(t1, -halfWidth, deckY)
    const dirLeft: Vector3Tuple =
      startEdge === 0
        ? computeEdgeOutwardNormal(corners, 3)
        : computeEdgeOutwardNormal(corners, 0)
    const dirRight: Vector3Tuple = [-dirLeft[0], 0, -dirLeft[2]]

    pushFlatQuad(
      buckets.trim,
      lT0,
      rT0,
      rT1,
      lT1,
      NEO_DARK_STEEL,
      0.96,
      meta,
      [0, 1, 0],
    )
    pushFlatQuad(
      buckets.trim,
      rT0,
      lT0,
      lT1,
      rT1,
      NEO_BASALT_DARK,
      0.66,
      meta,
      [0, -1, 0],
    )
    // Glowing under-deck neon light strips
    pushFlatQuad(
      buckets.window,
      [lT0[0], lT0[1] - 0.05, lT0[2]],
      [lT1[0], lT1[1] - 0.05, lT1[2]],
      lT1,
      lT0,
      neonColor,
      1.0,
      neonMeta,
      dirLeft,
    )
    pushFlatQuad(
      buckets.window,
      [rT1[0], rT1[1] - 0.05, rT1[2]],
      [rT0[0], rT0[1] - 0.05, rT0[2]],
      rT0,
      rT1,
      neonColor,
      1.0,
      neonMeta,
      dirRight,
    )
    // Angular steel side truss top rail & vertical posts
    const trussH = 0.24
    pushFlatQuad(
      buckets.trim,
      [lT0[0], lT0[1] + trussH - 0.04, lT0[2]],
      [lT1[0], lT1[1] + trussH - 0.04, lT1[2]],
      [lT1[0], lT1[1] + trussH, lT1[2]],
      [lT0[0], lT0[1] + trussH, lT0[2]],
      NEO_STEEL_TOP,
      0.95,
      meta,
      dirLeft,
    )
    pushFlatQuad(
      buckets.trim,
      [rT1[0], rT1[1] + trussH - 0.04, rT1[2]],
      [rT0[0], rT0[1] + trussH - 0.04, rT0[2]],
      [rT0[0], rT0[1] + trussH, rT0[2]],
      [rT1[0], rT1[1] + trussH, rT1[2]],
      NEO_STEEL_TOP,
      0.95,
      meta,
      dirRight,
    )
    for (const sideOffset of [-halfWidth, halfWidth]) {
      const post = mapSpan(t0, sideOffset, deckY)
      pushAxisBox(
        buckets.trim,
        post[0],
        post[1] + trussH * 0.5,
        post[2],
        0.04,
        trussH,
        0.04,
        NEO_STEEL_TOP,
        0.92,
        meta,
      )
    }
  }
}

function buildNeoHarborCableSigns(
  line: AlleyClothesline,
  buckets: Record<MaterialBucketName, GeometryBucketBuilder>,
) {
  const meta: VertexMeta = {
    cellIndex: -1,
    revealDelay: line.revealOrder * REVEAL_WAVE_SECONDS + 0.35,
    pivotX: (line.startPoint.x + line.endPoint.x) * 0.5,
    pivotY: line.height,
    pivotZ: (line.startPoint.z + line.endPoint.z) * 0.5,
    windowSeed: 0,
    isLamp: 0,
    swayWeight: 0.03,
  }
  const neonMeta: VertexMeta = { ...meta, isLamp: 2.0, windowSeed: 0 }
  const dx = line.endPoint.x - line.startPoint.x
  const dz = line.endPoint.z - line.startPoint.z
  const len = Math.max(0.01, Math.hypot(dx, dz))
  const dir: Vector3Tuple = [dx / len, 0, dz / len]
  const side: Vector3Tuple = [-dir[2], 0, dir[0]]
  const sag = 0.14
  const panelCount = 3
  for (let index = 0; index < panelCount; index++) {
    const t = 0.24 + (index / Math.max(1, panelCount - 1)) * 0.52
    const y = line.height - Math.sin(t * Math.PI) * sag
    const neonCol =
      NEO_NEON_PALETTE[
        (index + Math.floor(line.seed)) % NEO_NEON_PALETTE.length
      ]
    pushLocalBox(
      buckets.window,
      [line.startPoint.x + dx * t, y - 0.12, line.startPoint.z + dz * t],
      dir,
      [0, 1, 0],
      side,
      0.12,
      0.085,
      0.02,
      neonCol,
      1.0,
      { ...neonMeta, swayWeight: 0.035 },
    )
  }
  const cordSteps = 6
  for (let step = 0; step < cordSteps; step++) {
    const t0 = step / cordSteps
    const t1 = (step + 1) / cordSteps
    const y0 = line.height - Math.sin(t0 * Math.PI) * sag
    const y1 = line.height - Math.sin(t1 * Math.PI) * sag
    pushLocalBox(
      buckets.trim,
      [
        line.startPoint.x + dx * ((t0 + t1) * 0.5),
        (y0 + y1) * 0.5,
        line.startPoint.z + dz * ((t0 + t1) * 0.5),
      ],
      dir,
      [0, 1, 0],
      side,
      (len / cordSteps) * 0.52,
      0.014,
      0.014,
      NEO_DARK_STEEL,
      0.78,
      { ...meta, swayWeight: 0.012 },
    )
  }
}

export function buildPackedTownMeshes(model: TownModel): {
  buckets: Record<MaterialBucketName, PackedBucketData>
  instanceBatches: PackedInstanceBatch[]
  exactChimneyOutlets: ExactOutletAnchor[]
  exactWeathervaneAnchors: ExactOutletAnchor[]
} {
  const solidEstimate = Math.max(64, Math.ceil(model.cells.length * 0.6))
  const buckets: Record<MaterialBucketName, GeometryBucketBuilder> = {
    stucco: createBucketBuilder(solidEstimate * 28),
    roof: createBucketBuilder(solidEstimate * 40),
    stone: createBucketBuilder(solidEstimate * 48),
    trim: createBucketBuilder(solidEstimate * 48),
    window: createBucketBuilder(solidEstimate * 16),
    foliage: createBucketBuilder(solidEstimate * 16),
  }
  const instances = createInstanceBatchCollector()
  const exactChimneyOutlets: ExactOutletAnchor[] = []
  const exactWeathervaneAnchors: ExactOutletAnchor[] = []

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

    match(model.buildingStyle)
      .with("coastal", () => {
        buildPlinthAndCourtyard(cell, buckets, instances, meta)
        if (cell.kind === "building") {
          buildBuilding(
            cell,
            buckets,
            instances,
            meta,
            exactChimneyOutlets,
            exactWeathervaneAnchors,
          )
        }
      })
      .with("kyoto", () => {
        buildKyotoPlinthAndCourtyard(cell, buckets, instances, meta)
        if (cell.kind === "building") {
          buildKyotoBuilding(cell, buckets, instances, meta)
        }
      })
      .with("neo-harbor", () => {
        buildNeoHarborPlinthAndCourtyard(cell, buckets, instances, meta)
        if (cell.kind === "building") {
          buildNeoHarborBuilding(
            cell,
            buckets,
            instances,
            meta,
            exactChimneyOutlets,
            exactWeathervaneAnchors,
          )
        }
      })
      .exhaustive()
  }

  for (const bridge of model.bridges) {
    match(model.buildingStyle)
      .with("coastal", () => buildCanalBridge(bridge, buckets))
      .with("kyoto", () => buildKyotoBridge(bridge, buckets))
      .with("neo-harbor", () => buildNeoHarborBridge(bridge, buckets))
      .exhaustive()
  }

  for (const line of model.clotheslines) {
    match(model.buildingStyle)
      .with("coastal", () => buildClothesline(line, buckets))
      .with("kyoto", () => buildKyotoLanternString(line, buckets, instances))
      .with("neo-harbor", () => buildNeoHarborCableSigns(line, buckets))
      .exhaustive()
  }

  return {
    buckets: {
      stucco: packBucket(buckets.stucco),
      roof: packBucket(buckets.roof),
      stone: packBucket(buckets.stone),
      trim: packBucket(buckets.trim),
      window: packBucket(buckets.window),
      foliage: packBucket(buckets.foliage),
    },
    instanceBatches: packInstanceBatches(instances),
    exactChimneyOutlets,
    exactWeathervaneAnchors,
  }
}

export function buildPackedTownData(
  years: YearContributions[],
  selection: YearSelection,
  combineMode: AllYearsCombineMode = "archipelago",
  buildingStyle: TownBuildingStyle = "coastal",
): PackedTownBuildResult {
  const model = buildTownModelForSelection(
    years,
    selection,
    combineMode,
    buildingStyle,
  )
  const packedMeshes = buildPackedTownMeshes(model)
  const sdfResolution = model.boundsRadius > 22 ? 512 : 256
  const coastlineSignedDistanceField = computeCoastlineSignedDistanceFieldData(
    model,
    sdfResolution,
  )
  return {
    model,
    buckets: packedMeshes.buckets,
    instanceBatches: packedMeshes.instanceBatches,
    exactChimneyOutlets: packedMeshes.exactChimneyOutlets,
    exactWeathervaneAnchors: packedMeshes.exactWeathervaneAnchors,
    coastlineSignedDistanceField,
  }
}

export function buildTownMeshes(model: TownModel): TownMeshBundle {
  const packed = buildPackedTownMeshes(model)
  return {
    buckets: {
      stucco: unpackBucketGeometry(packed.buckets.stucco),
      roof: unpackBucketGeometry(packed.buckets.roof),
      stone: unpackBucketGeometry(packed.buckets.stone),
      trim: unpackBucketGeometry(packed.buckets.trim),
      window: unpackBucketGeometry(packed.buckets.window),
      foliage: unpackBucketGeometry(packed.buckets.foliage),
    },
    instanceBatches: packed.instanceBatches,
    exactChimneyOutlets: packed.exactChimneyOutlets,
    exactWeathervaneAnchors: packed.exactWeathervaneAnchors,
  }
}

export function disposeTownMeshBundle(bundle: TownMeshBundle) {
  for (const geometry of Object.values(bundle.buckets)) {
    geometry.dispose()
  }
}

function finalizePrototypeGeometry(
  builder: GeometryBucketBuilder,
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(builder.positions.toTrimmedArray(), 3),
  )
  geometry.setAttribute(
    "normal",
    new THREE.BufferAttribute(builder.normals.toTrimmedArray(), 3),
  )
  geometry.setAttribute(
    "uv",
    new THREE.BufferAttribute(builder.uvs.toTrimmedArray(), 2),
  )
  geometry.setAttribute(
    "color",
    new THREE.BufferAttribute(builder.colors.toTrimmedArray(), 3),
  )
  geometry.setAttribute(
    "aIsLamp",
    new THREE.BufferAttribute(builder.lampFlags.toTrimmedArray(), 1),
  )
  geometry.setAttribute(
    "aSwayWeight",
    new THREE.BufferAttribute(builder.swayWeights.toTrimmedArray(), 1),
  )
  geometry.setIndex(
    new THREE.BufferAttribute(builder.indices.toTrimmedArray(), 1),
  )
  geometry.computeBoundingSphere()
  return geometry
}

export function createInstancePrototypeRegistry(): InstancePrototypeRegistry {
  const right: Vector3Tuple = [1, 0, 0]
  const up: Vector3Tuple = [0, 1, 0]
  const forward: Vector3Tuple = [0, 0, 1]
  const baseMeta: VertexMeta = {
    cellIndex: 0,
    revealDelay: 0,
    pivotX: 0,
    pivotY: 0,
    pivotZ: 0,
    windowSeed: 0,
    isLamp: 0,
    swayWeight: 0,
  }

  const buildPrototype = (
    prototypeIdentifier: InstancePrototypeIdentifier,
    populate: (builder: GeometryBucketBuilder) => void,
  ): InstancePrototypeEntry => {
    const specification =
      INSTANCE_PROTOTYPE_SPECIFICATIONS[prototypeIdentifier]
    const builder = createBucketBuilder(64)
    populate(builder)
    return {
      bucket: specification.bucket,
      castShadow: specification.castShadow,
      hasInstanceColor: specification.hasInstanceColor,
      geometry: finalizePrototypeGeometry(builder),
    }
  }

  const refW = COASTAL_WINDOW_REF_WIDTH
  const refH = COASTAL_WINDOW_REF_HEIGHT
  const doorWidth = 0.28
  const doorHeight = 0.42
  const balconyW = COASTAL_BALCONY_REF_WIDTH
  const balconyDepth = 0.16
  const kyotoW = KYOTO_WINDOW_REF_WIDTH
  const kyotoH = KYOTO_WINDOW_REF_HEIGHT

  return {
    "coastal-window-glass": buildPrototype("coastal-window-glass", (builder) => {
      pushLocalBox(
        builder,
        [0, 0, 0.012],
        right,
        up,
        forward,
        refW * 0.44,
        refH * 0.44,
        0.012,
        WINDOW_GLASS_COLOR,
        0.85,
        baseMeta,
        0.85,
        0.85 * 0.72,
        BOX_FACE_FRONT,
      )
    }),
    "coastal-window-frame": buildPrototype("coastal-window-frame", (builder) => {
      pushLocalBox(
        builder,
        [0, -refH * 0.48, 0.026],
        right,
        up,
        forward,
        refW * 0.56,
        0.028,
        0.042,
        LIMESTONE_COLOR,
        0.92,
        baseMeta,
        1.03,
        0.92 * 0.72,
        BOX_FACE_NO_BACK,
      )
      pushLocalBox(
        builder,
        [0, refH * 0.49, 0.02],
        right,
        up,
        forward,
        refW * 0.53,
        0.03,
        0.034,
        LIMESTONE_COLOR,
        0.95,
        baseMeta,
        1.02,
        0.95 * 0.72,
        BOX_FACE_NO_BACK,
      )
      for (const side of [-1, 1]) {
        pushLocalBox(
          builder,
          [side * refW * 0.46, 0, 0.015],
          right,
          up,
          forward,
          0.022,
          refH * 0.46,
          0.026,
          LIMESTONE_COLOR,
          0.86,
          baseMeta,
          0.86,
          0.86 * 0.72,
          BOX_FACE_NO_BACK,
        )
      }
    }),
    "coastal-window-mullions": buildPrototype(
      "coastal-window-mullions",
      (builder) => {
        pushLocalBox(
          builder,
          [0, refH * 0.04, 0.024],
          right,
          up,
          forward,
          refW * 0.42,
          0.01,
          0.01,
          LIMESTONE_COLOR,
          0.95,
          baseMeta,
          0.95,
          0.95 * 0.72,
          BOX_FACE_NO_BACK,
        )
        pushLocalBox(
          builder,
          [0, 0, 0.024],
          right,
          up,
          forward,
          0.01,
          refH * 0.42,
          0.01,
          LIMESTONE_COLOR,
          0.95,
          baseMeta,
          0.95,
          0.95 * 0.72,
          BOX_FACE_NO_BACK,
        )
      },
    ),
    "coastal-window-shutters": buildPrototype(
      "coastal-window-shutters",
      (builder) => {
        for (const side of [-1, 1]) {
          pushLocalBox(
            builder,
            [side * refW * 0.62, 0, 0.022],
            right,
            up,
            forward,
            refW * 0.14,
            refH * 0.44,
            0.014,
            WHITE_COLOR,
            0.9,
            baseMeta,
            0.9,
            0.9 * 0.72,
            BOX_FACE_NO_BACK,
          )
        }
      },
    ),
    "coastal-flower-box-pot": buildPrototype(
      "coastal-flower-box-pot",
      (builder) => {
        pushLocalBox(
          builder,
          [0, -refH * 0.42, 0.048],
          right,
          up,
          forward,
          refW * 0.42,
          0.036,
          0.038,
          TERRACOTTA_POT_COLOR,
          0.86,
          baseMeta,
          0.86,
          0.86 * 0.72,
          BOX_FACE_NO_BACK,
        )
      },
    ),
    "coastal-flower-box-foliage": buildPrototype(
      "coastal-flower-box-foliage",
      (builder) => {
        for (const offset of [-0.22, 0, 0.22]) {
          pushLowPolySphere(
            builder,
            [offset * refW, -refH * 0.42 + 0.055, 0.048],
            0.042,
            0.038,
            0.038,
            FOLIAGE_PALETTE[0],
            baseMeta,
            0.024,
            3,
            5,
          )
        }
      },
    ),
    "coastal-flower-box-bloom": buildPrototype(
      "coastal-flower-box-bloom",
      (builder) => {
        pushLowPolySphere(
          builder,
          [0.06, -refH * 0.42 + 0.078, 0.048],
          0.028,
          0.026,
          0.028,
          WHITE_COLOR,
          baseMeta,
          0.028,
          3,
          4,
        )
      },
    ),
    "coastal-door-stone": buildPrototype("coastal-door-stone", (builder) => {
      pushLocalBox(
        builder,
        [0, 0.035, 0.06],
        right,
        up,
        forward,
        doorWidth * 0.72,
        0.035,
        0.075,
        LIMESTONE_COLOR,
        0.85,
        baseMeta,
        1.0,
        0.85 * 0.72,
        BOX_FACE_NO_BACK,
      )
      pushLocalBox(
        builder,
        [0, doorHeight + 0.02, 0.022],
        right,
        up,
        forward,
        doorWidth * 0.6,
        0.038,
        0.038,
        LIMESTONE_COLOR,
        0.92,
        baseMeta,
        0.92,
        0.92 * 0.72,
        BOX_FACE_NO_BACK,
      )
      for (const side of [-1, 1]) {
        pushLocalBox(
          builder,
          [side * doorWidth * 0.5, doorHeight * 0.52, 0.018],
          right,
          up,
          forward,
          0.03,
          doorHeight * 0.48,
          0.032,
          LIMESTONE_COLOR,
          0.84,
          baseMeta,
          0.84,
          0.84 * 0.72,
          BOX_FACE_NO_BACK,
        )
      }
    }),
    "coastal-door-panel": buildPrototype("coastal-door-panel", (builder) => {
      pushLocalBox(
        builder,
        [0, doorHeight * 0.5 + 0.03, 0.012],
        right,
        up,
        forward,
        doorWidth * 0.46,
        doorHeight * 0.46,
        0.016,
        WHITE_COLOR,
        0.72,
        baseMeta,
        0.72,
        0.72 * 0.72,
        BOX_FACE_NO_BACK,
      )
    }),
    "coastal-door-sconce": buildPrototype("coastal-door-sconce", (builder) => {
      pushLowPolySphere(
        builder,
        [doorWidth * 0.72, doorHeight * 0.78, 0.052],
        0.032,
        0.038,
        0.032,
        LAMP_CORE_COLOR,
        { ...baseMeta, isLamp: 1 },
        0,
        3,
        5,
      )
    }),
    "coastal-balcony-stone": buildPrototype(
      "coastal-balcony-stone",
      (builder) => {
        pushLocalBox(
          builder,
          [0, 0, balconyDepth * 0.5],
          right,
          up,
          forward,
          balconyW * 0.5,
          0.028,
          balconyDepth * 0.5,
          LIMESTONE_COLOR,
          0.92,
          baseMeta,
          1.03,
          0.92 * 0.72,
          BOX_FACE_NO_BACK,
        )
      },
    ),
    "coastal-balcony-iron": buildPrototype("coastal-balcony-iron", (builder) => {
      pushLocalBox(
        builder,
        [0, 0.17, balconyDepth - 0.015],
        right,
        up,
        forward,
        balconyW * 0.49,
        0.012,
        0.012,
        DARK_IRON_COLOR,
        0.88,
        baseMeta,
      )
      for (let picketIndex = -2; picketIndex <= 2; picketIndex++) {
        const offset = (picketIndex / 2) * (balconyW * 0.44)
        pushLocalBox(
          builder,
          [offset, 0.09, balconyDepth - 0.015],
          right,
          up,
          forward,
          0.01,
          0.08,
          0.01,
          DARK_IRON_COLOR,
          0.85,
          baseMeta,
        )
      }
    }),
    "coastal-lamp-pole": buildPrototype("coastal-lamp-pole", (builder) => {
      pushCylinder(
        builder,
        0,
        0,
        0.14,
        0,
        0.048,
        0.032,
        6,
        DARK_IRON_COLOR,
        0.85,
        0.95,
        baseMeta,
      )
      pushCylinder(
        builder,
        0,
        0.14,
        0.54,
        0,
        0.022,
        0.017,
        6,
        DARK_IRON_COLOR,
        0.95,
        1.0,
        baseMeta,
      )
      pushCylinder(
        builder,
        0,
        0.65,
        0.72,
        0,
        0.075,
        0.008,
        6,
        DARK_IRON_COLOR,
        0.95,
        1.0,
        baseMeta,
      )
    }),
    "coastal-lamp-globe": buildPrototype("coastal-lamp-globe", (builder) => {
      pushLowPolySphere(
        builder,
        [0, 0.6, 0],
        0.056,
        0.068,
        0.056,
        LAMP_CORE_COLOR,
        { ...baseMeta, isLamp: 1 },
        0,
        4,
        6,
      )
    }),
    "kyoto-window-shoji": buildPrototype("kyoto-window-shoji", (builder) => {
      pushLocalBox(
        builder,
        [0, 0, 0.012],
        right,
        up,
        forward,
        kyotoW * 0.45,
        kyotoH * 0.44,
        0.012,
        KYOTO_SHOJI_PAPER,
        0.92,
        baseMeta,
        0.92,
        0.92 * 0.72,
        BOX_FACE_FRONT,
      )
    }),
    "kyoto-window-lattice": buildPrototype("kyoto-window-lattice", (builder) => {
      for (const verticalOffset of [-0.46, 0, 0.46]) {
        pushLocalBox(
          builder,
          [0, verticalOffset * kyotoH, 0.024],
          right,
          up,
          forward,
          kyotoW * 0.5,
          verticalOffset === 0 ? 0.011 : 0.022,
          0.018,
          KYOTO_YAKISUGI,
          0.78,
          baseMeta,
          0.78,
          0.78 * 0.72,
          BOX_FACE_NO_BACK,
        )
      }
      for (const horizontalOffset of [-0.47, 0, 0.47]) {
        pushLocalBox(
          builder,
          [horizontalOffset * kyotoW, 0, 0.024],
          right,
          up,
          forward,
          horizontalOffset === 0 ? 0.011 : 0.022,
          kyotoH * 0.46,
          0.018,
          KYOTO_YAKISUGI,
          0.78,
          baseMeta,
          0.78,
          0.78 * 0.72,
          BOX_FACE_NO_BACK,
        )
      }
    }),
    "kyoto-lantern-body": buildPrototype("kyoto-lantern-body", (builder) => {
      const lanternMeta: VertexMeta = { ...baseMeta, isLamp: 1.6 }
      pushCylinder(
        builder,
        0,
        -0.5,
        0.5,
        0,
        0.92,
        0.92,
        7,
        WHITE_COLOR,
        0.96,
        1.04,
        lanternMeta,
        false,
        false,
      )
      pushLowPolySphere(
        builder,
        [0, 0, 0],
        1.06,
        0.56,
        1.06,
        WHITE_COLOR,
        lanternMeta,
        0.015,
        4,
        7,
      )
    }),
    "kyoto-lantern-caps": buildPrototype("kyoto-lantern-caps", (builder) => {
      pushCylinder(
        builder,
        0,
        0.44,
        0.54,
        0,
        0.72,
        0.65,
        6,
        KYOTO_YAKISUGI,
        0.72,
        0.9,
        baseMeta,
      )
      pushCylinder(
        builder,
        0,
        -0.54,
        -0.44,
        0,
        0.65,
        0.72,
        6,
        KYOTO_YAKISUGI,
        0.68,
        0.84,
        baseMeta,
      )
    }),
    "neo-ribbon-glass": buildPrototype("neo-ribbon-glass", (builder) => {
      pushLocalBox(
        builder,
        [0, 0, 0.014],
        right,
        up,
        forward,
        1.0,
        0.14,
        0.014,
        NEO_RIBBON_GLASS,
        0.92,
        baseMeta,
        0.92,
        0.92 * 0.72,
        BOX_FACE_FRONT,
      )
    }),
    "neo-ribbon-mullion": buildPrototype("neo-ribbon-mullion", (builder) => {
      pushLocalBox(
        builder,
        [0, 0, 0.026],
        right,
        up,
        forward,
        0.022,
        0.16,
        0.02,
        NEO_DARK_STEEL,
        0.9,
        baseMeta,
        0.9,
        0.9 * 0.72,
        BOX_FACE_NO_BACK,
      )
    }),
    "neo-sign-brackets": buildPrototype("neo-sign-brackets", (builder) => {
      for (const bracketY of [-0.18, 0.18]) {
        pushLocalBox(
          builder,
          [0, bracketY, 0.09],
          right,
          up,
          forward,
          0.018,
          0.018,
          0.09,
          NEO_DARK_STEEL,
          0.9,
          baseMeta,
          0.9,
          0.9 * 0.72,
          BOX_FACE_NO_BACK,
        )
      }
    }),
    "neo-sign-blade": buildPrototype("neo-sign-blade", (builder) => {
      pushLocalBox(
        builder,
        [0, 0, 0.19],
        right,
        up,
        forward,
        0.026,
        0.3,
        0.095,
        WHITE_COLOR,
        1.0,
        { ...baseMeta, isLamp: 2.0 },
      )
    }),
    "neo-pylon-frame": buildPrototype("neo-pylon-frame", (builder) => {
      pushLocalBox(
        builder,
        [0, 0.06, 0],
        right,
        up,
        forward,
        0.065,
        0.06,
        0.065,
        NEO_DARK_STEEL,
        0.82,
        baseMeta,
      )
      pushLocalBox(
        builder,
        [0, 0.42, 0],
        right,
        up,
        forward,
        0.026,
        0.33,
        0.026,
        NEO_DARK_STEEL,
        0.9,
        baseMeta,
      )
      pushLocalBox(
        builder,
        [0, 0.76, 0.05],
        right,
        up,
        forward,
        0.04,
        0.02,
        0.07,
        NEO_DARK_STEEL,
        0.96,
        baseMeta,
      )
    }),
    "neo-pylon-glow": buildPrototype("neo-pylon-glow", (builder) => {
      pushLocalBox(
        builder,
        [0, 0.58, 0.032],
        right,
        up,
        forward,
        0.016,
        0.17,
        0.012,
        WHITE_COLOR,
        1.0,
        { ...baseMeta, isLamp: 2.0 },
        1.0,
        0.72,
        BOX_FACE_NO_BACK,
      )
    }),
  }
}

export function disposeInstancePrototypeRegistry(
  registry: InstancePrototypeRegistry,
) {
  for (const entry of Object.values(registry)) {
    entry.geometry.dispose()
  }
}

export function buildRowboatGeometry(
  hullHex: string,
  stripeHex: string,
  buildingStyle: TownBuildingStyle = "coastal",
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

  return match(buildingStyle)
    .with("kyoto", () => {
      // Sleek flat-bottomed dark cedar wasen river punt with upturned bow/stern
      pushAxisBox(
        builder,
        0,
        0.035,
        0,
        0.2,
        0.09,
        0.72,
        hullColor,
        0.9,
        meta,
        0.98,
      )
      pushAxisBox(
        builder,
        0,
        0.068,
        0.41,
        0.13,
        0.1,
        0.18,
        hullColor,
        0.92,
        meta,
        1.0,
      )
      pushAxisBox(
        builder,
        0,
        0.068,
        -0.41,
        0.13,
        0.1,
        0.18,
        hullColor,
        0.92,
        meta,
        1.0,
      )
      pushAxisBox(
        builder,
        0,
        0.088,
        0,
        0.22,
        0.025,
        0.74,
        stripeColor,
        0.98,
        meta,
      )
      pushAxisBox(
        builder,
        0,
        0.08,
        0.08,
        0.18,
        0.02,
        0.08,
        KYOTO_CEDAR,
        0.9,
        meta,
      )
      pushAxisBox(
        builder,
        0,
        0.08,
        -0.14,
        0.18,
        0.02,
        0.08,
        KYOTO_CEDAR,
        0.9,
        meta,
      )
      return finalizeBucket(builder)
    })
    .with("neo-harbor", () => {
      // Angular stealth harbor skiff with glowing neon accent rail
      pushAxisBox(
        builder,
        0,
        0.045,
        0,
        0.28,
        0.1,
        0.62,
        hullColor,
        0.9,
        meta,
        1.0,
      )
      pushAxisBox(
        builder,
        0,
        0.055,
        0.38,
        0.14,
        0.08,
        0.18,
        hullColor,
        0.94,
        meta,
        1.02,
      )
      pushAxisBox(
        builder,
        0,
        0.115,
        -0.06,
        0.18,
        0.075,
        0.24,
        NEO_DARK_STEEL,
        0.88,
        meta,
        1.05,
      )
      pushAxisBox(
        builder,
        0,
        0.095,
        0,
        0.3,
        0.026,
        0.64,
        stripeColor,
        1.0,
        meta,
        1.08,
      )
      return finalizeBucket(builder)
    })
    .with("coastal", () => {
      // Tapered canoe-like hull
      pushAxisBox(
        builder,
        0,
        0.04,
        0,
        0.24,
        0.12,
        0.56,
        hullColor,
        0.94,
        meta,
        1.0,
      )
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
    })
    .exhaustive()
}
