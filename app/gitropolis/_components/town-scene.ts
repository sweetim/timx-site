import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { match } from "ts-pattern"
import { TownAudioController } from "../_lib/town-audio"
import { DECK_TOP_Y, STORY_HEIGHT } from "../_lib/town-grammar"
import { createSeededRandom } from "../_lib/town-grid"
import {
  buildPackedTownMeshes,
  buildRowboatGeometry,
  createInstancePrototypeRegistry,
  disposeInstancePrototypeRegistry,
  type InstancePrototypeRegistry,
  unpackBucketGeometry,
} from "../_lib/town-mesh"
import type {
  ExactOutletAnchor,
  MaterialBucketName,
  PackedTownBuildResult,
} from "../_lib/town-packed-types"
import {
  type CoastlineSignedDistanceField,
  computeCoastlineSignedDistanceFieldData,
  createArchitecturalPanelBumpTexture,
  createCoastlineSignedDistanceFieldTexture,
  createLimestoneBumpTexture,
  createRoofTileBumpTexture,
  createStuccoBumpTexture,
  createWaterDetailTexture,
} from "../_lib/town-textures"
import type {
  Point2D,
  TimeOfDayPreset,
  TownBuildingStyle,
  TownCell,
  TownModel,
} from "../_lib/town-types"

export type HoveredCellPayload = {
  cell: TownCell
  screenX: number
  screenY: number
}

export type TownSceneOptions = {
  container: HTMLElement
  initialTimeOfDay: TimeOfDayPreset
  staticTimeOfDay?: TimeOfDayPreset
  disableInitialPopIn: boolean
  onHoverCell?: (payload: HoveredCellPayload | null) => void
  onSelectCell?: (payload: HoveredCellPayload | null) => void
  onDarkThemeChange?: (isDark: boolean) => void
}

type LightingPreset = {
  sunDirection: THREE.Vector3
  sunColor: THREE.Color
  sunIntensity: number
  skyZenith: THREE.Color
  skyMid: THREE.Color
  skyHorizon: THREE.Color
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  hemiIntensity: number
  fillColor: THREE.Color
  fillIntensity: number
  waterShallow: THREE.Color
  waterDeep: THREE.Color
  foamColor: THREE.Color
  sunDiscColor: THREE.Color
  fogDensity: number
  twilightAmount: number
  exposure: number
}

type CyclePresetName = TimeOfDayPreset | "dawn"

const TIME_CYCLE_DURATION_SECONDS = 60
const REVEAL_WAVE_SECONDS = 2.6

const DAWN_PRESET: LightingPreset = {
  sunDirection: new THREE.Vector3(0.76, 0.28, -0.44).normalize(),
  sunColor: new THREE.Color("#ffd0a1"),
  sunIntensity: 1.85,
  skyZenith: new THREE.Color("#4a73b0"),
  skyMid: new THREE.Color("#d6a2a8"),
  skyHorizon: new THREE.Color("#f7d6be"),
  hemiSky: new THREE.Color("#e8b8c0"),
  hemiGround: new THREE.Color("#68748f"),
  hemiIntensity: 0.94,
  fillColor: new THREE.Color("#9db9e2"),
  fillIntensity: 0.62,
  waterShallow: new THREE.Color("#2dc4be"),
  waterDeep: new THREE.Color("#0b5d8a"),
  foamColor: new THREE.Color("#fff3f5"),
  sunDiscColor: new THREE.Color("#ffe1ba"),
  fogDensity: 0.0092,
  twilightAmount: 0.32,
  exposure: 1.05,
}

const CYCLE_STOPS: readonly { progress: number; name: CyclePresetName }[] = [
  { progress: 0.0, name: "morning" },
  { progress: 0.3, name: "golden-hour" },
  { progress: 0.56, name: "twilight" },
  { progress: 0.82, name: "dawn" },
]

const INITIAL_CYCLE_PROGRESS: Record<TimeOfDayPreset, number> = {
  morning: 0.0,
  "golden-hour": 0.3,
  twilight: 0.56,
}

const LIGHTING_PRESETS: Record<TimeOfDayPreset, LightingPreset> = {
  morning: {
    sunDirection: new THREE.Vector3(0.62, 0.72, 0.34).normalize(),
    sunColor: new THREE.Color("#fff3dc"),
    sunIntensity: 2.35,
    skyZenith: new THREE.Color("#68aee6"),
    skyMid: new THREE.Color("#a8d6f5"),
    skyHorizon: new THREE.Color("#e8f1f4"),
    hemiSky: new THREE.Color("#b8dcfa"),
    hemiGround: new THREE.Color("#88a5b5"),
    hemiIntensity: 1.08,
    fillColor: new THREE.Color("#a8cef5"),
    fillIntensity: 0.62,
    waterShallow: new THREE.Color("#2cd0c6"),
    waterDeep: new THREE.Color("#08618f"),
    foamColor: new THREE.Color("#ffffff"),
    sunDiscColor: new THREE.Color("#fff9e6"),
    fogDensity: 0.0085,
    twilightAmount: 0.0,
    exposure: 1.06,
  },
  "golden-hour": {
    sunDirection: new THREE.Vector3(-0.78, 0.34, 0.44).normalize(),
    sunColor: new THREE.Color("#ffbe78"),
    sunIntensity: 2.65,
    skyZenith: new THREE.Color("#567bb8"),
    skyMid: new THREE.Color("#d9a39b"),
    skyHorizon: new THREE.Color("#f7d4ac"),
    hemiSky: new THREE.Color("#f5c199"),
    hemiGround: new THREE.Color("#6f6e8a"),
    hemiIntensity: 0.92,
    fillColor: new THREE.Color("#9fb4e0"),
    fillIntensity: 0.68,
    waterShallow: new THREE.Color("#31bdb5"),
    waterDeep: new THREE.Color("#0c5580"),
    foamColor: new THREE.Color("#fff5e8"),
    sunDiscColor: new THREE.Color("#ffe0a3"),
    fogDensity: 0.0095,
    twilightAmount: 0.46,
    exposure: 1.04,
  },
  twilight: {
    sunDirection: new THREE.Vector3(-0.68, 0.24, -0.52).normalize(),
    sunColor: new THREE.Color("#a5b8e8"),
    sunIntensity: 0.85,
    skyZenith: new THREE.Color("#182848"),
    skyMid: new THREE.Color("#334c78"),
    skyHorizon: new THREE.Color("#7f6c8a"),
    hemiSky: new THREE.Color("#5670a6"),
    hemiGround: new THREE.Color("#2b3650"),
    hemiIntensity: 0.78,
    fillColor: new THREE.Color("#8a9dd1"),
    fillIntensity: 0.56,
    waterShallow: new THREE.Color("#14546b"),
    waterDeep: new THREE.Color("#07213b"),
    foamColor: new THREE.Color("#b0d4e6"),
    sunDiscColor: new THREE.Color("#dde8ff"),
    fogDensity: 0.011,
    twilightAmount: 1.0,
    exposure: 1.08,
  },
}

type SharedTownUniforms = {
  uBuildTime: { value: number }
  uHoverCellIndex: { value: number }
  uBounceCellIndex: { value: number }
  uBounceTime: { value: number }
  uTime: { value: number }
  uTwilightAmount: { value: number }
  uStyleMode: { value: number }
}

const STYLE_MODE_VALUES: Record<TownBuildingStyle, number> = {
  coastal: 0,
  kyoto: 1,
  "neo-harbor": 2,
}

const KYOTO_WATER_SHALLOW_DAY = new THREE.Color("#2da693")
const KYOTO_WATER_SHALLOW_NIGHT = new THREE.Color("#13424f")
const KYOTO_WATER_DEEP_DAY = new THREE.Color("#0c4559")
const KYOTO_WATER_DEEP_NIGHT = new THREE.Color("#081c2e")

const NEO_WATER_SHALLOW_DAY = new THREE.Color("#135e73")
const NEO_WATER_SHALLOW_NIGHT = new THREE.Color("#0a2a3f")
const NEO_WATER_DEEP_DAY = new THREE.Color("#071b31")
const NEO_WATER_DEEP_NIGHT = new THREE.Color("#050d1c")
const NEO_SKY_ZENITH_DAY = new THREE.Color("#243b63")
const NEO_SKY_ZENITH_NIGHT = new THREE.Color("#0d1429")
const NEO_SKY_HORIZON_DAY = new THREE.Color("#b6ccd9")
const NEO_SKY_HORIZON_NIGHT = new THREE.Color("#3b3054")

type SeagullEntry = {
  group: THREE.Group
  leftWing: THREE.Mesh
  rightWing: THREE.Mesh
  baseOrbitRadius: number
  height: number
  speed: number
  angleOffset: number
  flapSpeed: number
  direction: 1 | -1
}

type RippleEvent = {
  x: number
  z: number
  startTime: number
  maxRadius: number
}

type SmokeParticle = {
  outletIndex: number
  age: number
  lifetime: number
  driftX: number
  driftZ: number
}

type PoofBurst = {
  x: number
  y: number
  z: number
  dirX: number
  dirY: number
  dirZ: number
  startTime: number
  scale: number
}

const SKY_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldDirection;
void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldDirection = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

const SKY_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uSkyZenith;
uniform vec3 uSkyMid;
uniform vec3 uSkyHorizon;
uniform vec3 uSunDirection;
uniform vec3 uSunDiscColor;
uniform float uTime;
varying vec3 vWorldDirection;

float hashValue(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

float valueNoise(vec2 point) {
  vec2 cell = floor(point);
  vec2 local = fract(point);
  vec2 smoothLocal = local * local * (3.0 - 2.0 * local);
  float a = hashValue(cell);
  float b = hashValue(cell + vec2(1.0, 0.0));
  float c = hashValue(cell + vec2(0.0, 1.0));
  float d = hashValue(cell + vec2(1.0, 1.0));
  return mix(mix(a, b, smoothLocal.x), mix(c, d, smoothLocal.x), smoothLocal.y);
}

void main() {
  vec3 direction = normalize(vWorldDirection);
  float elevation = clamp(direction.y, 0.0, 1.0);
  vec3 gradient = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.34, elevation));
  gradient = mix(gradient, uSkyZenith, smoothstep(0.28, 0.88, elevation));

  float sunDot = max(dot(direction, normalize(uSunDirection)), 0.0);
  gradient += uSunDiscColor * pow(sunDot, 22.0) * 0.24;
  gradient += uSunDiscColor * smoothstep(0.9965, 0.999, sunDot) * 0.85;

  // Soft stylized coastal clouds drifting gently across the sky
  if (direction.y > 0.04) {
    vec2 cloudUv = direction.xz / (direction.y + 0.22) * 1.6;
    cloudUv.x += uTime * 0.014;
    float cloudNoise = valueNoise(cloudUv) * 0.65 + valueNoise(cloudUv * 2.1 + 4.3) * 0.35;
    float cloudMask = smoothstep(0.57, 0.78, cloudNoise) * smoothstep(0.04, 0.26, direction.y) * smoothstep(0.92, 0.45, direction.y);
    vec3 cloudColor = mix(uSkyHorizon, vec3(1.0, 0.98, 0.95), 0.55);
    gradient = mix(gradient, cloudColor, cloudMask * 0.42);
  }

  gl_FragColor = vec4(gradient, 1.0);
}
`

const MAX_BOAT_WAKES = 24
const WATER_RADIUS = 480
const WATER_INNER_RADIUS = 40

function evaluateBathymetryOffset(worldX: number, worldZ: number): number {
  const waveOne = Math.sin(worldX * 0.17 + worldZ * 0.13) * 0.24
  const waveTwo = Math.cos(worldX * -0.23 + worldZ * 0.29 + 1.4) * 0.18
  const waveThree = Math.sin(worldX * 0.41 - worldZ * 0.37 + 2.7) * 0.1
  const waveFour = Math.cos(worldX * 0.09 + worldZ * 0.11 - 0.8) * 0.16
  return waveOne + waveTwo + waveThree + waveFour
}

function evaluateSeabedDepth(
  openDistance: number,
  worldX: number,
  worldZ: number,
  waterReveal: number,
): number {
  const shelfFraction = smoothstepRange(0.0, 7.8, openDistance)
  const midDrop = 1.0 - Math.exp(-openDistance * 0.26)
  const baseDepth =
    0.32 + (3.35 - 0.32) * (midDrop * 0.78 + shelfFraction * 0.22)
  const undulationScale =
    0.1 + (0.55 - 0.1) * smoothstepRange(0.2, 3.2, openDistance)
  const revealedDepth = Math.max(
    0.18,
    Math.min(
      4.2,
      baseDepth - evaluateBathymetryOffset(worldX, worldZ) * undulationScale,
    ),
  )
  return 3.6 + (revealedDepth - 3.6) * waterReveal
}

function sampleCoastlineSignedDistanceFieldCpu(
  rgba: Uint8Array,
  resolution: number,
  worldHalfExtent: number,
  maxDistanceWorld: number,
  fineMinWorld: number,
  fineMaxWorld: number,
  worldX: number,
  worldZ: number,
): { signedDistance: number; revealOrder: number } {
  const worldSpan = worldHalfExtent * 2
  const normalizedU = (worldX + worldHalfExtent) / worldSpan
  const normalizedV = (worldZ + worldHalfExtent) / worldSpan
  if (
    normalizedU < 0
    || normalizedU > 1
    || normalizedV < 0
    || normalizedV > 1
  ) {
    return { signedDistance: maxDistanceWorld, revealOrder: 1 }
  }
  const pixelX = Math.max(
    0,
    Math.min(resolution - 1, Math.floor(normalizedU * resolution)),
  )
  const pixelZ = Math.max(
    0,
    Math.min(resolution - 1, Math.floor(normalizedV * resolution)),
  )
  const pixelOffset = (pixelZ * resolution + pixelX) * 4
  const fineNormalized = rgba[pixelOffset] / 255
  const wideNormalized = rgba[pixelOffset + 1] / 255
  const revealOrder = rgba[pixelOffset + 2] / 255
  const fineDistance =
    fineMinWorld + (fineMaxWorld - fineMinWorld) * fineNormalized
  const wideDistance = (wideNormalized - 0.5) * (2 * maxDistanceWorld)
  const blend = smoothstepRange(2.0, 2.75, wideDistance)
  const signedDistance = fineDistance + (wideDistance - fineDistance) * blend
  return { signedDistance, revealOrder }
}

function createCoastalBoulderGeometry(seed: number): THREE.BufferGeometry {
  const random = createSeededRandom(seed)
  const geometry = new THREE.IcosahedronGeometry(0.45, 2)
  const positions = geometry.getAttribute("position") as THREE.BufferAttribute
  const phaseA = random() * Math.PI * 2
  const phaseB = random() * Math.PI * 2
  const phaseC = random() * Math.PI * 2
  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index)
    const y = positions.getY(index)
    const z = positions.getZ(index)
    const crag =
      1.0
      + Math.sin(x * 4.8 + phaseA) * 0.14
      + Math.cos(z * 5.2 + phaseB) * 0.13
      + Math.sin(y * 5.7 + x * 2.1 + phaseC) * 0.11
    const flattenedY = y < 0 ? y * 0.52 : y * 0.86
    positions.setXYZ(index, x * crag * 1.12, flattenedY * crag, z * crag * 0.94)
  }
  positions.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

function createSeabedFloraClusterGeometry(): THREE.BufferGeometry {
  const lobeOne = new THREE.IcosahedronGeometry(0.14, 1)
  lobeOne.scale(1.15, 0.62, 1.0)
  lobeOne.translate(0, 0.055, 0)

  const lobeTwo = new THREE.IcosahedronGeometry(0.105, 1)
  lobeTwo.scale(1.0, 0.72, 1.15)
  lobeTwo.translate(0.085, 0.045, 0.04)

  const lobeThree = new THREE.IcosahedronGeometry(0.095, 1)
  lobeThree.scale(1.1, 0.58, 0.95)
  lobeThree.translate(-0.075, 0.04, -0.055)

  return mergeNormalizedParts([lobeOne, lobeTwo, lobeThree])
}

function createRadialWaterGeometry(
  maxRadius = WATER_RADIUS,
  angularSegments = 64,
  radialRings = 52,
  innerRadius = WATER_INNER_RADIUS,
): THREE.BufferGeometry {
  const vertexCount = 1 + radialRings * angularSegments
  const positions = new Float32Array(vertexCount * 3)
  const normals = new Float32Array(vertexCount * 3)
  const uvs = new Float32Array(vertexCount * 2)

  // Center vertex
  positions[0] = 0
  positions[1] = 0
  positions[2] = 0
  normals[1] = 1
  uvs[0] = 0.5
  uvs[1] = 0.5

  let writeVertex = 1
  for (let ring = 1; ring <= radialRings; ring++) {
    const t = ring / radialRings
    const radius = innerRadius * t + (maxRadius - innerRadius) * t ** 3.2
    for (let segment = 0; segment < angularSegments; segment++) {
      const angle = (segment / angularSegments) * Math.PI * 2
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const pOffset = writeVertex * 3
      const uvOffset = writeVertex * 2
      positions[pOffset] = x
      positions[pOffset + 1] = 0
      positions[pOffset + 2] = z
      normals[pOffset] = 0
      normals[pOffset + 1] = 1
      normals[pOffset + 2] = 0
      uvs[uvOffset] = x / (maxRadius * 2) + 0.5
      uvs[uvOffset + 1] = z / (maxRadius * 2) + 0.5
      writeVertex += 1
    }
  }

  const indexCount =
    angularSegments * 3 + (radialRings - 1) * angularSegments * 6
  const indices = new Uint32Array(indexCount)
  let writeIndex = 0

  // Inner fan wound counter-clockwise when viewed from +Y
  for (let segment = 0; segment < angularSegments; segment++) {
    const nextSegment = (segment + 1) % angularSegments
    indices[writeIndex++] = 0
    indices[writeIndex++] = 1 + nextSegment
    indices[writeIndex++] = 1 + segment
  }

  for (let ring = 1; ring < radialRings; ring++) {
    const innerBase = 1 + (ring - 1) * angularSegments
    const outerBase = 1 + ring * angularSegments
    for (let segment = 0; segment < angularSegments; segment++) {
      const nextSegment = (segment + 1) % angularSegments
      const i0 = innerBase + segment
      const i1 = innerBase + nextSegment
      const o0 = outerBase + segment
      const o1 = outerBase + nextSegment
      indices[writeIndex++] = i0
      indices[writeIndex++] = i1
      indices[writeIndex++] = o1
      indices[writeIndex++] = i0
      indices[writeIndex++] = o1
      indices[writeIndex++] = o0
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3))
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2))
  geometry.setIndex(new THREE.BufferAttribute(indices, 1))
  geometry.computeBoundingSphere()
  return geometry
}

function getStyleSwellScale(styleMode: number): number {
  if (styleMode > 1.5) return 0.72
  if (styleMode > 0.5) return 0.42
  return 1.0
}

function smoothstepRange(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function evaluateWaterSwell(
  worldX: number,
  worldZ: number,
  time: number,
  styleMode: number,
  centerX: number,
  centerZ: number,
): { height: number; slopeX: number; slopeZ: number } {
  const dx = worldX - centerX
  const dz = worldZ - centerZ
  const distance = Math.hypot(dx, dz)
  const fade = 1 - smoothstepRange(100, 220, distance)
  const amplitudeScale = getStyleSwellScale(styleMode) * fade
  if (amplitudeScale <= 0.0001) {
    return { height: 0, slopeX: 0, slopeZ: 0 }
  }

  const phase1 = worldX * 0.24 * 0.84 + worldZ * 0.24 * 0.54 + time * 0.92
  const phase2 = worldX * 0.36 * -0.48 + worldZ * 0.36 * 0.88 + time * 1.18
  const phase3 = worldX * 0.51 * 0.62 + worldZ * 0.51 * -0.78 + time * 1.42

  const height =
    (Math.sin(phase1) * 0.03
      + Math.sin(phase2) * 0.018
      + Math.sin(phase3) * 0.011)
    * amplitudeScale
  const slopeX =
    (Math.cos(phase1) * 0.03 * 0.24 * 0.84
      + Math.cos(phase2) * 0.018 * 0.36 * -0.48
      + Math.cos(phase3) * 0.011 * 0.51 * 0.62)
    * amplitudeScale
  const slopeZ =
    (Math.cos(phase1) * 0.03 * 0.24 * 0.54
      + Math.cos(phase2) * 0.018 * 0.36 * 0.88
      + Math.cos(phase3) * 0.011 * 0.51 * -0.78)
    * amplitudeScale

  return { height, slopeX, slopeZ }
}

const BATHYMETRY_GLSL = /* glsl */ `
float evaluateBathymetryOffset(vec2 worldXZ) {
  float waveOne = sin(worldXZ.x * 0.17 + worldXZ.y * 0.13) * 0.24;
  float waveTwo = cos(worldXZ.x * -0.23 + worldXZ.y * 0.29 + 1.4) * 0.18;
  float waveThree = sin(worldXZ.x * 0.41 - worldXZ.y * 0.37 + 2.7) * 0.10;
  float waveFour = cos(worldXZ.x * 0.09 + worldXZ.y * 0.11 - 0.8) * 0.16;
  return waveOne + waveTwo + waveThree + waveFour;
}

vec2 evaluateBathymetryGradient(vec2 worldXZ) {
  float dWaveOne = cos(worldXZ.x * 0.17 + worldXZ.y * 0.13) * 0.24;
  float dWaveTwo = -sin(worldXZ.x * -0.23 + worldXZ.y * 0.29 + 1.4) * 0.18;
  float dWaveThree = cos(worldXZ.x * 0.41 - worldXZ.y * 0.37 + 2.7) * 0.10;
  float dWaveFour = -sin(worldXZ.x * 0.09 + worldXZ.y * 0.11 - 0.8) * 0.16;
  float slopeX = dWaveOne * 0.17 + dWaveTwo * -0.23 + dWaveThree * 0.41 + dWaveFour * 0.09;
  float slopeZ = dWaveOne * 0.13 + dWaveTwo * 0.29 + dWaveThree * -0.37 + dWaveFour * 0.11;
  return vec2(slopeX, slopeZ);
}

float evaluateSeabedDepth(float openDistance, vec2 worldXZ, float waterReveal) {
  float shelfFraction = smoothstep(0.0, 7.8, openDistance);
  float midDrop = 1.0 - exp(-openDistance * 0.26);
  float baseDepth = mix(0.32, 3.35, midDrop * 0.78 + shelfFraction * 0.22);
  float undulationScale = mix(0.10, 0.55, smoothstep(0.2, 3.2, openDistance));
  float revealedDepth = clamp(
    baseDepth - evaluateBathymetryOffset(worldXZ) * undulationScale,
    0.18,
    4.2
  );
  return mix(3.6, revealedDepth, waterReveal);
}
`

const SEABED_VERTEX_SHADER = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>

uniform sampler2D uCoastSignedDistanceField;
uniform float uWorldHalfExtent;
uniform float uMaxDistanceWorld;
uniform float uFineMinWorld;
uniform float uFineMaxWorld;
uniform float uBuildTime;
uniform float uStyleMode;
uniform float uUseVertexSignedDistanceField;

varying vec3 vWorldPosition;
varying vec3 vSeabedNormal;
varying float vSeabedDepth;

${BATHYMETRY_GLSL}

void main() {
  vec3 baseWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  float seabedDepth = 2.4;
  vec3 seabedNormal = vec3(0.0, 1.0, 0.0);

  if (uUseVertexSignedDistanceField > 0.5) {
    bool isNeoHarbor = uStyleMode > 1.5;
    vec2 sdfUv = baseWorld.xz / (2.0 * uWorldHalfExtent) + 0.5;
    vec2 sdfEdgeDist = min(sdfUv, 1.0 - sdfUv);
    float sdfValid = smoothstep(0.0, 0.08, min(sdfEdgeDist.x, sdfEdgeDist.y));
    vec4 sdfSample = texture2D(uCoastSignedDistanceField, clamp(sdfUv, 0.0, 1.0));
    float fineDist = mix(uFineMinWorld, uFineMaxWorld, sdfSample.r);
    float wideDist = (sdfSample.g - 0.5) * (2.0 * uMaxDistanceWorld);
    float blendedDist = mix(fineDist, wideDist, smoothstep(2.0, 2.75, wideDist));
    float rawSignedDistance = mix(uMaxDistanceWorld, blendedDist, sdfValid);
    float seawallOffset = isNeoHarbor ? 0.02 : 0.04;
    float openDist = max(rawSignedDistance - seawallOffset, 0.0);

    float offshoreRevealDelay = sdfSample.a * ${REVEAL_WAVE_SECONDS.toFixed(1)};
    float offshoreLocalTime = uBuildTime - offshoreRevealDelay;
    float waterReveal = smoothstep(0.02 + openDist * 0.06, 0.44 + openDist * 0.06, offshoreLocalTime);
    seabedDepth = evaluateSeabedDepth(openDist, baseWorld.xz, waterReveal);

    float undulationScale = mix(0.10, 0.55, smoothstep(0.2, 3.2, openDist)) * waterReveal;
    vec2 slope = evaluateBathymetryGradient(baseWorld.xz) * undulationScale;
    seabedNormal = normalize(vec3(-slope.x, 1.0, -slope.y));
  }

  vec3 transformed = position;
  transformed.y = -seabedDepth;
  vec3 transformedNormal = normalMatrix * seabedNormal;

  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;

  #include <shadowmap_vertex>

  vWorldPosition = worldPosition.xyz;
  vSeabedNormal = seabedNormal;
  vSeabedDepth = seabedDepth;
  gl_Position = projectionMatrix * mvPosition;
}
`

const SEABED_FRAGMENT_SHADER = /* glsl */ `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

uniform sampler2D uCoastSignedDistanceField;
uniform sampler2D uWaterDetailMap;
uniform float uWorldHalfExtent;
uniform float uMaxDistanceWorld;
uniform float uFineMinWorld;
uniform float uFineMaxWorld;
uniform float uTime;
uniform float uBuildTime;
uniform float uStyleMode;
uniform float uTwilightAmount;
uniform vec3 uSunDirection;
uniform vec3 uSunColor;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;

varying vec3 vWorldPosition;
varying vec3 vSeabedNormal;
varying float vSeabedDepth;

${BATHYMETRY_GLSL}

float seabedHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
}

float seabedValueNoise(vec2 point) {
  vec2 cell = floor(point);
  vec2 local = fract(point);
  vec2 smoothLocal = local * local * (3.0 - 2.0 * local);
  float a = seabedHash(cell);
  float b = seabedHash(cell + vec2(1.0, 0.0));
  float c = seabedHash(cell + vec2(0.0, 1.0));
  float d = seabedHash(cell + vec2(1.0, 1.0));
  return mix(mix(a, b, smoothLocal.x), mix(c, d, smoothLocal.x), smoothLocal.y);
}

void main() {
  bool isNeoHarbor = uStyleMode > 1.5;
  bool isKyoto = uStyleMode > 0.5 && uStyleMode <= 1.5;

  vec2 sdfUv = vWorldPosition.xz / (2.0 * uWorldHalfExtent) + 0.5;
  vec2 sdfEdgeDist = min(sdfUv, 1.0 - sdfUv);
  float sdfValid = smoothstep(0.0, 0.08, min(sdfEdgeDist.x, sdfEdgeDist.y));
  vec4 sdfSample = texture2D(uCoastSignedDistanceField, clamp(sdfUv, 0.0, 1.0));
  float fineDist = mix(uFineMinWorld, uFineMaxWorld, sdfSample.r);
  float wideDist = (sdfSample.g - 0.5) * (2.0 * uMaxDistanceWorld);
  float blendedDist = mix(fineDist, wideDist, smoothstep(2.0, 2.75, wideDist));
  float rawSignedDistance = mix(uMaxDistanceWorld, blendedDist, sdfValid);
  float seawallOffset = isNeoHarbor ? 0.02 : 0.04;
  float shoreDist = rawSignedDistance - seawallOffset;
  float openDist = max(shoreDist, 0.0);

  float shoreRevealDelay = sdfSample.b * ${REVEAL_WAVE_SECONDS.toFixed(1)};
  float offshoreRevealDelay = sdfSample.a * ${REVEAL_WAVE_SECONDS.toFixed(1)};
  float shoreReveal = smoothstep(0.02, 0.36, uBuildTime - shoreRevealDelay);
  float waterReveal = smoothstep(
    0.02 + openDist * 0.06,
    0.44 + openDist * 0.06,
    uBuildTime - offshoreRevealDelay
  );
  float seabedDepth = evaluateSeabedDepth(openDist, vWorldPosition.xz, waterReveal);

  // Dual-scale rotated sand ripples & reef pebbles reusing mipmapped water detail A
  mat2 rot37 = mat2(0.7986, -0.6018, 0.6018, 0.7986);
  float detailNear = texture2D(uWaterDetailMap, vWorldPosition.xz * 0.16).a;
  float detailFar = texture2D(uWaterDetailMap, (rot37 * vWorldPosition.xz) * 0.075 + vec2(0.31, 0.17)).a;
  float bedDetail = mix(detailNear, detailFar, 0.42);
  float organicPatch = seabedValueNoise(vWorldPosition.xz * 0.42 + vec2(3.1, 7.4));
  float finePebble = seabedValueNoise(vWorldPosition.xz * 5.2 + vec2(11.3, 4.7));
  float darkSpeckle = smoothstep(0.76, 0.90, finePebble);
  float shellSpeckle = smoothstep(0.84, 0.95, seabedValueNoise(vWorldPosition.xz * 6.8 + vec2(2.4, 9.1)));

  vec3 baseAlbedo;
  if (isNeoHarbor) {
    vec3 slateLight = vec3(0.17, 0.21, 0.26);
    vec3 slateDark = vec3(0.105, 0.135, 0.18);
    baseAlbedo = mix(slateDark, slateLight, smoothstep(0.24, 0.78, bedDetail));
    baseAlbedo = mix(baseAlbedo, vec3(0.08, 0.10, 0.13), darkSpeckle * 0.45);
  } else if (isKyoto) {
    vec3 siltWarm = vec3(0.69, 0.64, 0.55);
    vec3 cobbleDark = vec3(0.39, 0.41, 0.38);
    vec3 mossTint = vec3(0.26, 0.44, 0.34);
    baseAlbedo = mix(cobbleDark, siltWarm, smoothstep(0.22, 0.78, bedDetail));
    float mossMask = smoothstep(0.58, 0.84, organicPatch) * (1.0 - smoothstep(1.8, 5.2, openDist));
    baseAlbedo = mix(baseAlbedo, mossTint, mossMask * 0.34);
    baseAlbedo = mix(baseAlbedo, vec3(0.25, 0.26, 0.24), darkSpeckle * 0.42);
  } else {
    vec3 sandBright = vec3(0.94, 0.865, 0.70);
    vec3 sandMid = vec3(0.84, 0.735, 0.535);
    vec3 sandDeep = vec3(0.60, 0.505, 0.355);
    float deepTone = smoothstep(0.55, 3.1, seabedDepth);
    baseAlbedo = mix(sandMid, sandBright, smoothstep(0.26, 0.80, bedDetail));
    baseAlbedo = mix(baseAlbedo, sandDeep, deepTone * 0.58);
    float algaeMask = smoothstep(0.60, 0.86, organicPatch) * smoothstep(0.35, 1.4, openDist) * (1.0 - smoothstep(4.2, 7.6, openDist));
    baseAlbedo = mix(baseAlbedo, vec3(0.34, 0.46, 0.32), algaeMask * 0.28);
    baseAlbedo = mix(baseAlbedo, vec3(0.28, 0.26, 0.22), darkSpeckle * 0.38);
    baseAlbedo = mix(baseAlbedo, vec3(0.96, 0.92, 0.82), shellSpeckle * 0.24);
  }

  // Wet-sand contact darkening right next to battered stone seawalls
  float wallContact = mix(1.0, smoothstep(0.0, 0.75, openDist), shoreReveal);
  baseAlbedo *= mix(0.64, 1.0, wallContact);

  // Direct sunlight + hemisphere sky bounce + real directional shadows
  vec3 sunDir = normalize(uSunDirection);
  vec3 bedNormal = normalize(vSeabedNormal);
  float sunShadow = getShadowMask();
  float sunDiffuse = max(dot(bedNormal, sunDir), 0.0);
  vec3 hemiBounce = mix(uHemiGround, uHemiSky, bedNormal.y * 0.5 + 0.5);
  float sunColumnTransmit = exp(-seabedDepth / max(sunDir.y, 0.25) * 0.22);
  vec3 ambientLight = hemiBounce * 0.56;
  vec3 directLight = uSunColor * sunDiffuse * sunShadow * sunColumnTransmit * 0.88;
  vec3 litColor = baseAlbedo * (ambientLight + directLight);

  // Sun-refracted dual-layer Voronoi caustics with subtle RGB dispersion in shallows
  float speedScale = isNeoHarbor ? 1.12 : (isKyoto ? 0.62 : 1.0);
  float distanceToCamera = length(cameraPosition - vWorldPosition);
  float causticFadeDist = 1.0 - smoothstep(80.0, 200.0, distanceToCamera);
  float causticDepthMask = smoothstep(0.04, 0.26, seabedDepth) * exp(-seabedDepth * 0.34);
  float sunElevation = smoothstep(0.06, 0.38, sunDir.y);
  float moonElevation = uTwilightAmount * 0.09;
  float causticStyle = isNeoHarbor ? 0.18 : (isKyoto ? 0.44 : 0.78);
  float causticWeight = max(sunElevation, moonElevation) * causticStyle * mix(0.14, 1.0, sunShadow) * causticFadeDist * causticDepthMask * waterReveal;

  if (causticWeight > 0.004) {
    vec2 refractedCausticXZ = vWorldPosition.xz - sunDir.xz / max(sunDir.y, 0.28) * seabedDepth * 0.55;
    vec2 uvA = refractedCausticXZ * 0.22 + vec2(uTime * 0.026 * speedScale, -uTime * 0.020 * speedScale);
    vec2 uvB = (rot37 * refractedCausticXZ) * 0.34 + vec2(-uTime * 0.022 * speedScale, uTime * 0.028 * speedScale) + vec2(0.37, 0.61);
    vec2 dispersionOffset = normalize(sunDir.xz + vec2(1e-4)) * 0.006 * smoothstep(2.6, 0.4, seabedDepth);

    float cAR = texture2D(uWaterDetailMap, uvA + dispersionOffset).g;
    float cAG = texture2D(uWaterDetailMap, uvA).g;
    float cAB = texture2D(uWaterDetailMap, uvA - dispersionOffset).g;
    float cB = texture2D(uWaterDetailMap, uvB).g;

    vec3 causticNet = vec3(
      clamp(pow((cAR + cB) * 0.64, 1.55) + cAR * cB * 1.9, 0.0, 1.35),
      clamp(pow((cAG + cB) * 0.64, 1.55) + cAG * cB * 1.9, 0.0, 1.35),
      clamp(pow((cAB + cB) * 0.64, 1.55) + cAB * cB * 1.9, 0.0, 1.35)
    );
    vec3 causticColor = mix(vec3(0.76, 1.0, 0.96), uSunColor * 1.08, 0.34);
    litColor += causticNet * causticColor * causticWeight;
  }

  gl_FragColor = vec4(litColor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const WATER_VERTEX_SHADER = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>

uniform float uTime;
uniform float uStyleMode;
uniform vec2 uIslandCenter;
uniform mat4 uReflectionMatrix;

varying vec3 vWorldPosition;
varying vec3 vViewPosition;
varying vec4 vClipPosition;
varying vec4 vReflectionCoord;

vec3 evaluateMacroSwell(vec2 worldXZ, float time, float styleMode, vec2 center) {
  float distanceFromCenter = length(worldXZ - center);
  float fade = 1.0 - smoothstep(100.0, 220.0, distanceFromCenter);
  float styleScale = styleMode > 1.5 ? 0.72 : (styleMode > 0.5 ? 0.42 : 1.0);
  float amplitudeScale = styleScale * fade;

  float phase1 = dot(worldXZ, vec2(0.84, 0.54)) * 0.24 + time * 0.92;
  float phase2 = dot(worldXZ, vec2(-0.48, 0.88)) * 0.36 + time * 1.18;
  float phase3 = dot(worldXZ, vec2(0.62, -0.78)) * 0.51 + time * 1.42;

  float height = (sin(phase1) * 0.030 + sin(phase2) * 0.018 + sin(phase3) * 0.011) * amplitudeScale;
  float slopeX = (cos(phase1) * 0.030 * 0.24 * 0.84 + cos(phase2) * 0.018 * 0.36 * -0.48 + cos(phase3) * 0.011 * 0.51 * 0.62) * amplitudeScale;
  float slopeZ = (cos(phase1) * 0.030 * 0.24 * 0.54 + cos(phase2) * 0.018 * 0.36 * 0.88 + cos(phase3) * 0.011 * 0.51 * -0.78) * amplitudeScale;
  return vec3(height, slopeX, slopeZ);
}

void main() {
  vec3 baseWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 swell = evaluateMacroSwell(baseWorld.xz, uTime, uStyleMode, uIslandCenter);

  vec3 transformed = position;
  transformed.y += swell.x;
  vec3 transformedNormal = normalMatrix * normalize(vec3(-swell.y, 1.0, -swell.z));

  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;

  #include <shadowmap_vertex>

  vWorldPosition = worldPosition.xyz;
  vViewPosition = mvPosition.xyz;
  vClipPosition = projectionMatrix * mvPosition;
  vReflectionCoord = uReflectionMatrix * vec4(worldPosition.x, 0.0, worldPosition.z, 1.0);
  gl_Position = vClipPosition;
}
`

const WATER_FRAGMENT_SHADER = /* glsl */ `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

uniform sampler2D uCoastSignedDistanceField;
uniform sampler2D uReflectionMap;
uniform sampler2D uRefractionMap;
uniform sampler2D uRefractionDepth;
uniform sampler2D uWaterDetailMap;
uniform float uCameraNear;
uniform float uCameraFar;
uniform float uUseDepthRefraction;
uniform float uWaterFogStart;
uniform float uWorldHalfExtent;
uniform float uMaxDistanceWorld;
uniform float uFineMinWorld;
uniform float uFineMaxWorld;
uniform float uTime;
uniform float uBuildTime;
uniform float uStyleMode;
uniform float uTwilightAmount;
uniform vec3 uWaterShallow;
uniform vec3 uWaterDeep;
uniform vec3 uFoamColor;
uniform vec3 uSkyZenith;
uniform vec3 uSkyMid;
uniform vec3 uSkyHorizon;
uniform vec3 uHorizonColor;
uniform vec3 uSunDirection;
uniform vec3 uSunColor;
uniform vec3 uSunDiscColor;
uniform float uFogDensity;
uniform int uBoatWakeCount;
uniform vec4 uBoatWakes[${MAX_BOAT_WAKES}];
uniform float uBoatWakeRevealDelays[${MAX_BOAT_WAKES}];

varying vec3 vWorldPosition;
varying vec3 vViewPosition;
varying vec4 vClipPosition;
varying vec4 vReflectionCoord;

float waterHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
}

float waterValueNoise(vec2 point) {
  vec2 cell = floor(point);
  vec2 local = fract(point);
  vec2 smoothLocal = local * local * (3.0 - 2.0 * local);
  float a = waterHash(cell);
  float b = waterHash(cell + vec2(1.0, 0.0));
  float c = waterHash(cell + vec2(0.0, 1.0));
  float d = waterHash(cell + vec2(1.0, 1.0));
  return mix(mix(a, b, smoothLocal.x), mix(c, d, smoothLocal.x), smoothLocal.y);
}

float octaveFade(float freq, float pixelFootprint) {
  float cyclesPerPixel = (freq * pixelFootprint) / 6.2831853;
  return 1.0 - smoothstep(0.08, 0.24, cyclesPerPixel);
}

void accumulateWave(
  vec2 p,
  vec2 dir,
  float freq,
  float speed,
  float amp,
  float steepness,
  float time,
  float weight,
  inout float height,
  inout vec2 grad
) {
  if (weight <= 0.001) return;
  float phase = dot(p, dir) * freq + time * speed;
  float s = sin(phase);
  float c = cos(phase);
  float sin2 = 2.0 * s * c;
  float cos2 = c * c - s * s;
  float wAmp = amp * weight;
  height += (s - 0.5 * steepness * cos2) * wAmp;
  float dHdPhase = c + steepness * sin2;
  grad += dir * (dHdPhase * freq * wAmp);
}

vec3 evaluateWaterWaves(
  vec2 worldXZ,
  float time,
  float speedScale,
  float pixelFootprint,
  float chopScale
) {
  float scaledTime = time * speedScale;

  // Stronger organic domain warp so open ocean never reads as parallel zebra bands
  vec2 warp = vec2(
    waterValueNoise(worldXZ * 0.13 + vec2(scaledTime * 0.05, 0.0)) - 0.5,
    waterValueNoise(worldXZ * 0.13 + vec2(7.4, -scaledTime * 0.04)) - 0.5
  ) * 1.55;
  warp += vec2(
    waterValueNoise(worldXZ * 0.27 + vec2(-scaledTime * 0.04, 3.9)) - 0.5,
    waterValueNoise(worldXZ * 0.27 + vec2(12.1, scaledTime * 0.03)) - 0.5
  ) * 0.55;
  vec2 p = worldXZ + warp;

  float height = 0.0;
  vec2 grad = vec2(0.0);

  // 4 balanced cross-directional 2nd-order Stokes swells with footprint AA
  accumulateWave(p, normalize(vec2(0.78, 0.62)), 0.46, 0.88, 0.058, 0.20, scaledTime, octaveFade(0.46, pixelFootprint), height, grad);
  accumulateWave(p, normalize(vec2(-0.62, 0.78)), 0.71, -1.08, 0.052, 0.22, scaledTime, octaveFade(0.71, pixelFootprint), height, grad);
  accumulateWave(p, normalize(vec2(0.28, -0.96)), 1.24, 1.38, 0.036, 0.24, scaledTime, octaveFade(1.24, pixelFootprint), height, grad);
  accumulateWave(p, normalize(vec2(0.95, -0.31)), 2.15, -1.78, 0.022, 0.22, scaledTime, octaveFade(2.15, pixelFootprint) * chopScale, height, grad);

  return vec3(height, grad.x, grad.y);
}

vec2 evaluateMicroGradient(vec2 worldXZ, float time, float speedScale, float pixelFootprint) {
  if (pixelFootprint > 0.24) return vec2(0.0);
  float scaledTime = time * speedScale;
  // Organic domain warp breaks up regular interference dot-matrix grids in specular glitter
  vec2 warp = vec2(
    waterValueNoise(worldXZ * 0.62 + vec2(scaledTime * 0.14, 1.7)) - 0.5,
    waterValueNoise(worldXZ * 0.62 + vec2(8.3, -scaledTime * 0.11)) - 0.5
  ) * 1.45;
  vec2 p = worldXZ + warp;
  vec2 gradient = vec2(0.0);
  vec2 m1 = normalize(vec2(0.79, 0.61));
  gradient += m1 * (cos(dot(p, m1) * 5.7 + scaledTime * 2.5) * 0.042 * octaveFade(5.7, pixelFootprint));
  vec2 m2 = normalize(vec2(-0.64, 0.77));
  gradient += m2 * (cos(dot(p, m2) * 9.3 - scaledTime * 3.1) * 0.032 * octaveFade(9.3, pixelFootprint));
  vec2 m3 = normalize(vec2(0.19, -0.98));
  gradient += m3 * (cos(dot(p, m3) * 14.1 + scaledTime * 3.7) * 0.022 * octaveFade(14.1, pixelFootprint));
  return gradient;
}

vec3 sampleAnalyticalSky(vec3 direction, float time) {
  vec3 dir = normalize(direction);
  float elevation = clamp(dir.y, 0.0, 1.0);
  vec3 gradient = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.34, elevation));
  gradient = mix(gradient, uSkyZenith, smoothstep(0.28, 0.88, elevation));

  float sunDot = max(dot(dir, normalize(uSunDirection)), 0.0);
  gradient += uSunDiscColor * pow(sunDot, 22.0) * 0.24;
  gradient += uSunDiscColor * smoothstep(0.9965, 0.999, sunDot) * 0.72;

  if (dir.y > 0.04) {
    vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.6;
    cloudUv.x += time * 0.014;
    float cloudNoise = waterValueNoise(cloudUv) * 0.65 + waterValueNoise(cloudUv * 2.1 + 4.3) * 0.35;
    float cloudMask = smoothstep(0.57, 0.78, cloudNoise) * smoothstep(0.04, 0.26, dir.y) * smoothstep(0.92, 0.45, dir.y);
    vec3 cloudColor = mix(uSkyHorizon, vec3(1.0, 0.98, 0.95), 0.55);
    gradient = mix(gradient, cloudColor, cloudMask * 0.16);
  }
  return gradient;
}

float getWaterShadowMask(vec2 waveGrad) {
  float shadow = 1.0;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow directionalLight;
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i++) {
      directionalLight = directionalLightShadows[i];
      vec4 coord = vDirectionalShadowCoord[i];
      coord.xy += waveGrad * 0.0085 * coord.w;
      float softRadius = max(directionalLight.shadowRadius * 3.8, 3.8);
      shadow *= receiveShadow
        ? getShadow(
            directionalShadowMap[i],
            directionalLight.shadowMapSize,
            directionalLight.shadowIntensity,
            directionalLight.shadowBias,
            softRadius,
            coord
          )
        : 1.0;
    }
    #pragma unroll_loop_end
  #else
    shadow = getShadowMask();
  #endif
  return shadow;
}

void main() {
  bool isNeoHarbor = uStyleMode > 1.5;
  bool isKyoto = uStyleMode > 0.5 && uStyleMode <= 1.5;
  bool isCoastal = uStyleMode <= 0.5;

  // Dual-range SDF decode: high-precision R near shore blended into wide G offshore
  vec2 sdfUv = vWorldPosition.xz / (2.0 * uWorldHalfExtent) + 0.5;
  vec2 sdfEdgeDist = min(sdfUv, 1.0 - sdfUv);
  float sdfValid = smoothstep(0.0, 0.08, min(sdfEdgeDist.x, sdfEdgeDist.y));
  vec4 sdfSample = texture2D(uCoastSignedDistanceField, clamp(sdfUv, 0.0, 1.0));
  float fineDist = mix(uFineMinWorld, uFineMaxWorld, sdfSample.r);
  float wideDist = (sdfSample.g - 0.5) * (2.0 * uMaxDistanceWorld);
  float blendedDist = mix(fineDist, wideDist, smoothstep(2.0, 2.75, wideDist));
  float rawSignedDistance = mix(uMaxDistanceWorld, blendedDist, sdfValid);
  float seawallOffset = isNeoHarbor ? 0.02 : 0.04;
  float shoreDist = rawSignedDistance - seawallOffset;
  float openDist = max(shoreDist, 0.0);

  // Synchronize coastline water cues with the building pop-in wave
  float shoreRevealDelay = sdfSample.b * ${REVEAL_WAVE_SECONDS.toFixed(1)};
  float offshoreRevealDelay = sdfSample.a * ${REVEAL_WAVE_SECONDS.toFixed(1)};
  float shoreLocalTime = uBuildTime - shoreRevealDelay;
  float offshoreLocalTime = uBuildTime - offshoreRevealDelay;
  float shoreReveal = smoothstep(0.02, 0.36, shoreLocalTime);
  float waterReveal = smoothstep(0.02 + openDist * 0.06, 0.44 + openDist * 0.06, offshoreLocalTime);
  float waveReveal = smoothstep(0.04 + openDist * 0.14, 0.44 + openDist * 0.14, offshoreLocalTime);
  float revealedOpenDist = mix(uMaxDistanceWorld, openDist, waterReveal);

  // Per-style glassy swell personality with screen-space footprint anti-aliasing
  float distanceToCamera = length(cameraPosition - vWorldPosition);
  float pixelFootprint = max(length(fwidth(vWorldPosition.xz)), 0.001);
  float horizonCalm = 1.0 - smoothstep(140.0, 340.0, distanceToCamera) * 0.75;
  float speedScale = isNeoHarbor ? 1.12 : (isKyoto ? 0.62 : 1.0);
  float normalScale = isNeoHarbor ? 1.18 : (isKyoto ? 0.56 : 1.05);
  float chopScale = isNeoHarbor ? 1.08 : (isKyoto ? 0.44 : 0.90);
  float coveCalm = mix(1.0, mix(0.72, 1.0, smoothstep(0.0, 1.8, openDist)), waterReveal);

  vec3 waveData = evaluateWaterWaves(vWorldPosition.xz, uTime, speedScale, pixelFootprint, chopScale);
  float waveHeightNorm = clamp((waveData.x * coveCalm * horizonCalm * (isKyoto ? 0.65 : 1.0)) / 0.14, -1.0, 1.0);
  vec2 waveGrad = waveData.yz * normalScale * coveCalm * horizonCalm;
  vec2 microGrad = evaluateMicroGradient(vWorldPosition.xz, uTime, speedScale, pixelFootprint) * normalScale * coveCalm;

  vec3 waterNormal = normalize(vec3(-waveGrad.x, 1.0, -waveGrad.y));
  vec3 skyReflNormal = normalize(vec3(-waveGrad.x * 0.92, 1.0, -waveGrad.y * 0.92));
  vec3 microNormal = normalize(vec3(-(waveGrad.x + microGrad.x * 1.45), 1.0, -(waveGrad.y + microGrad.y * 1.45)));

  // Soft, wave-perturbed directional shadows attenuated on open water at grazing sun angles
  float rawSunShadow = getWaterShadowMask(waveGrad);
  float lowSunSoften = smoothstep(0.14, 0.58, uSunDirection.y);
  float openShadowFade = mix(1.0, mix(0.28, 0.58, lowSunSoften), smoothstep(1.8, 13.0, revealedOpenDist));
  float waterShadowFactor = mix(1.0, rawSunShadow, openShadowFade);
  float wallShadow = mix(1.0, smoothstep(0.0, 0.50, openDist), shoreReveal);

  vec3 sunDir = normalize(uSunDirection);
  vec3 viewDir = normalize(cameraPosition - vWorldPosition);
  vec3 rayDir = -viewDir;
  float sunElevation = smoothstep(0.06, 0.45, sunDir.y);
  mat2 rot37 = mat2(0.7986, -0.6018, 0.6018, 0.7986);

  // Depth-guarded optical refraction over the 3D seabed, boulders, flora & seawalls
  vec3 absorption = isNeoHarbor
    ? vec3(0.90, 0.42, 0.32)
    : (isKyoto ? vec3(0.70, 0.25, 0.22) : vec3(0.70, 0.22, 0.12));
  vec3 refractedScene;
  float opticalPathLength;
  float verticalDepth;

  if (uUseDepthRefraction > 0.5) {
    vec2 screenUv = clamp((vClipPosition.xy / max(vClipPosition.w, 1e-5)) * 0.5 + 0.5, 0.001, 0.999);
    float surfaceLinearDepth = max(-vViewPosition.z, uCameraNear);
    float viewRayScale = length(vViewPosition) / surfaceLinearDepth;
    float downCos = max(-rayDir.y, 0.08);

    float rawDepthBase = texture2D(uRefractionDepth, screenUv).x;
    float baseUnderwaterLinearDepth = rawDepthBase >= 0.9999
      ? surfaceLinearDepth + 12.0
      : -perspectiveDepthToViewZ(rawDepthBase, uCameraNear, uCameraFar);
    float baseOpticalLength = max(0.0, baseUnderwaterLinearDepth - surfaceLinearDepth) * viewRayScale;
    float baseVerticalDepth = baseOpticalLength * downCos;

    float refractFade = smoothstep(0.0, 0.35, baseVerticalDepth);
    float refractStrength = isKyoto ? 0.018 : (isNeoHarbor ? 0.022 : 0.026);
    vec2 refractUv = clamp(screenUv + waveGrad * refractStrength * refractFade, 0.001, 0.999);

    float rawDepthRefracted = texture2D(uRefractionDepth, refractUv).x;
    float refractedLinearDepth = rawDepthRefracted >= 0.9999
      ? surfaceLinearDepth + 12.0
      : -perspectiveDepthToViewZ(rawDepthRefracted, uCameraNear, uCameraFar);
    float validRefract = smoothstep(0.01, 0.14, refractedLinearDepth - surfaceLinearDepth);

    vec2 finalRefractUv = mix(screenUv, refractUv, validRefract);
    float finalLinearDepth = mix(baseUnderwaterLinearDepth, refractedLinearDepth, validRefract);
    opticalPathLength = max(0.0, finalLinearDepth - surfaceLinearDepth) * viewRayScale;
    verticalDepth = opticalPathLength * downCos;
    refractedScene = texture2D(uRefractionMap, finalRefractUv).rgb;
  } else {
    // Fallback analytical seabed path when WebGL2 depth textures are unavailable
    opticalPathLength = mix(uMaxDistanceWorld, max(0.0, openDist + waveHeightNorm * 0.25), waterReveal);
    verticalDepth = opticalPathLength * 0.55;
    vec2 refractedXZ = vWorldPosition.xz - waveGrad * (0.42 + min(opticalPathLength, 6.0) * 0.14);
    float bedSampleA = texture2D(uWaterDetailMap, refractedXZ * 0.17).a;
    float bedSampleB = texture2D(uWaterDetailMap, (rot37 * refractedXZ) * 0.085 + vec2(0.31, 0.17)).a;
    float seabedDetail = mix(bedSampleA, bedSampleB, 0.45);
    vec3 shallowBedLight = isNeoHarbor
      ? vec3(0.18, 0.26, 0.34)
      : (isKyoto ? vec3(0.56, 0.62, 0.52) : vec3(0.92, 0.84, 0.62));
    vec3 shallowBedDark = isNeoHarbor
      ? vec3(0.08, 0.14, 0.22)
      : (isKyoto ? vec3(0.18, 0.32, 0.30) : vec3(0.16, 0.42, 0.44));
    refractedScene = mix(shallowBedDark, shallowBedLight, smoothstep(0.18, 0.78, seabedDetail));
    refractedScene *= mix(vec3(1.0), uSunColor * 1.06, 0.35) * mix(1.0, 0.32, uTwilightAmount);
    vec2 causticUvA = refractedXZ * 0.22 + vec2(uTime * 0.028 * speedScale, -uTime * 0.022 * speedScale);
    vec2 causticUvB = (rot37 * refractedXZ) * 0.31 + vec2(-uTime * 0.024 * speedScale, uTime * 0.030 * speedScale) + vec2(0.37, 0.61);
    float c1 = texture2D(uWaterDetailMap, causticUvA).g;
    float c2 = texture2D(uWaterDetailMap, causticUvB).g;
    float causticWeb = clamp(pow((c1 + c2) * 0.66, 1.55) + c1 * c2 * 2.1, 0.0, 1.4);
    float causticStyle = isCoastal ? 1.0 : (isKyoto ? 0.55 : 0.20);
    refractedScene += mix(vec3(0.82, 1.0, 0.96), uSunColor, 0.38) * causticWeb * sunElevation * causticStyle * rawSunShadow * exp(-opticalPathLength * 0.24) * 0.7;
    refractedScene *= mix(vec3(0.45, 0.60, 0.74), vec3(1.0), waterShadowFactor) * mix(0.68, 1.0, wallShadow);
  }

  // True Beer-Lambert RGB absorption blending refracted seabed into luminous volume scatter
  vec3 transmittance = exp(-opticalPathLength * absorption);
  float scatterDepthMix = 1.0 - exp(-verticalDepth * 0.58);
  vec3 volumeScatter = mix(uWaterShallow, uWaterDeep, smoothstep(0.0, 1.0, scatterDepthMix));
  volumeScatter *= mix(vec3(0.74, 0.84, 0.94), vec3(1.0), waterShadowFactor);
  vec3 waterColor = refractedScene * transmittance + volumeScatter * (1.0 - transmittance);

  // Subtle sculptural swell shading and emerald-aqua crest subsurface scattering
  float sunSlope = clamp(dot(waterNormal.xz, sunDir.xz) * 1.9, -1.0, 1.0);
  float slopeShade = mix(0.92, 1.08, sunSlope * 0.5 + 0.5);
  float heightShade = mix(0.95, 1.06, waveHeightNorm * 0.5 + 0.5);
  waterColor *= slopeShade * heightShade;

  float crestMask = smoothstep(0.05, 0.88, waveHeightNorm);
  float viewAgainstSun = pow(clamp(dot(-viewDir, sunDir) * 0.5 + 0.5, 0.0, 1.0), 2.2);
  float sssStyle = isNeoHarbor ? 0.26 : (isKyoto ? 0.44 : 0.85);
  float sssAmount = crestMask * (0.34 + 0.66 * viewAgainstSun) * sunElevation * sssStyle * mix(0.35, 1.0, rawSunShadow);
  vec3 sssTint = mix(uWaterShallow, vec3(0.26, 0.95, 0.90), 0.46);
  waterColor += sssTint * sssAmount * 0.18;

  // Sample cellular sea-foam lace & micro-bubble spray before reflections/surf
  vec2 foamUvA = vWorldPosition.xz * 0.28 + vec2(uTime * 0.016 * speedScale, -uTime * 0.013 * speedScale);
  vec2 foamUvB = (rot37 * vWorldPosition.xz) * 0.52 + vec2(-uTime * 0.022 * speedScale, uTime * 0.018 * speedScale) + vec2(0.43, 0.27);
  vec4 detailA = texture2D(uWaterDetailMap, foamUvA);
  vec4 detailB = texture2D(uWaterDetailMap, foamUvB);
  float foamLace = clamp(detailA.r * 0.64 + detailB.r * 0.52, 0.0, 1.0);
  float bubbleDots = clamp(max(detailA.b, detailB.b * 0.92), 0.0, 1.0);

  // Analytical 3-stop sky dome reflection driven by clean wave normals
  vec3 reflectDir = reflect(-viewDir, skyReflNormal);
  reflectDir.y = abs(reflectDir.y) + 0.02;
  vec3 skyReflect = sampleAnalyticalSky(reflectDir, uTime);

  // Anisotropically rippled 5-tap alpha-weighted planar town/lantern/neon reflection
  vec3 reflectionColor = skyReflect;
  float refAlpha = 0.0;
  vec3 planarColor = skyReflect;
  if (vReflectionCoord.w > 0.001) {
    vec2 baseUv = vReflectionCoord.xy / vReflectionCoord.w;
    float edgeFade = smoothstep(0.0, 0.04, baseUv.x)
      * smoothstep(1.0, 0.96, baseUv.x)
      * smoothstep(0.0, 0.04, baseUv.y)
      * smoothstep(1.0, 0.96, baseUv.y);
    vec2 viewFwdXZ = normalize(vec2(vWorldPosition.x - cameraPosition.x, vWorldPosition.z - cameraPosition.z) + vec2(1e-5));
    vec2 viewRightXZ = vec2(-viewFwdXZ.y, viewFwdXZ.x);
    vec2 reflSlope = vec2(
      dot(waveGrad + microGrad * 0.45, viewRightXZ),
      dot(waveGrad + microGrad * 0.45, viewFwdXZ)
    );
    float distRamp = mix(0.28, 1.35, smoothstep(0.0, 3.6, revealedOpenDist));
    vec2 distortScale = isNeoHarbor
      ? vec2(0.034, 0.062)
      : (isKyoto ? vec2(0.018, 0.032) : vec2(0.028, 0.048));
    vec2 distort = reflSlope * distortScale * distRamp;
    vec2 uvCenter = clamp(baseUv + distort, 0.001, 0.999);
    vec2 blurOffset = isNeoHarbor ? vec2(0.003, 0.012) : vec2(0.0024, 0.0032);

    vec4 tap0 = texture2D(uReflectionMap, uvCenter);
    vec4 tap1 = texture2D(uReflectionMap, clamp(uvCenter + vec2(blurOffset.x, 0.0), 0.001, 0.999));
    vec4 tap2 = texture2D(uReflectionMap, clamp(uvCenter - vec2(blurOffset.x, 0.0), 0.001, 0.999));
    vec4 tap3 = texture2D(uReflectionMap, clamp(uvCenter + vec2(0.0, blurOffset.y), 0.001, 0.999));
    vec4 tap4 = texture2D(uReflectionMap, clamp(uvCenter - vec2(0.0, blurOffset.y), 0.001, 0.999));

    vec3 colorSum = tap0.rgb * tap0.a * 0.40
      + tap1.rgb * tap1.a * 0.15
      + tap2.rgb * tap2.a * 0.15
      + tap3.rgb * tap3.a * 0.15
      + tap4.rgb * tap4.a * 0.15;
    float alphaSum = tap0.a * 0.40
      + tap1.a * 0.15
      + tap2.a * 0.15
      + tap3.a * 0.15
      + tap4.a * 0.15;

    if (alphaSum > 0.001) {
      planarColor = colorSum / alphaSum;
      float refLuma = dot(planarColor, vec3(0.2126, 0.7152, 0.0722));
      float glowBoost = isNeoHarbor
        ? (1.0 + smoothstep(0.6, 1.8, refLuma) * 0.55)
        : (isKyoto ? (1.0 + smoothstep(0.55, 1.6, refLuma) * 0.30) : 1.0);
      planarColor *= glowBoost;
    }
    refAlpha = clamp(alphaSum, 0.0, 1.0) * edgeFade;
    reflectionColor = mix(skyReflect, planarColor, refAlpha);
  }

  // Physically-grounded Schlick Fresnel keeps overhead views clear and far water rich blue
  float cosTheta = clamp(dot(waterNormal, viewDir), 0.0, 1.0);
  float fresnelCurve = pow(1.0 - cosTheta, 5.0);
  float skyFresnel = isNeoHarbor
    ? mix(0.10, 0.72, fresnelCurve)
    : (isKyoto ? mix(0.06, 0.56, fresnelCurve) : mix(0.025, 0.42, fresnelCurve));
  float waveBreak = mix(0.58, 1.15, clamp(fresnelCurve * 1.9 + 0.25, 0.0, 1.0));
  float reflFade = mix(1.0, 0.62, smoothstep(1.5, 10.0, revealedOpenDist));
  float buildingReflWeight = refAlpha * waveBreak * reflFade * (isNeoHarbor ? 0.68 : (isKyoto ? 0.54 : 0.40));
  float finalFresnel = clamp(max(skyFresnel, buildingReflWeight), 0.0, 0.85);
  waterColor = mix(waterColor, reflectionColor, finalFresnel);

  // Organic sun glitter + broad sheen + subtle sky catchlight
  vec3 halfVector = normalize(sunDir + viewDir);
  float sunVis = mix(0.22, 1.0, rawSunShadow) * smoothstep(0.03, 0.22, sunDir.y);
  float specBroad = pow(max(dot(waterNormal, halfVector), 0.0), 64.0);
  float sparkleMask = smoothstep(0.28, 0.82, detailB.b * 0.65 + detailA.r * 0.35 + waterValueNoise(vWorldPosition.xz * 2.4 + vec2(uTime * 0.4, -uTime * 0.3)) * 0.35);
  float specGlitter = pow(max(dot(microNormal, halfVector), 0.0), 220.0) * (0.28 + 0.95 * sparkleMask);
  float broadStrength = isNeoHarbor ? 0.22 : (isKyoto ? 0.14 : 0.18);
  float glitterStrength = isNeoHarbor ? 0.62 : (isKyoto ? 0.48 : 0.72);
  waterColor += uSunColor * (specBroad * broadStrength + specGlitter * glitterStrength) * sunVis;

  vec3 skyKeyDir = normalize(vec3(-sunDir.x * 0.45, 0.86, -sunDir.z * 0.45));
  vec3 skyHalfVector = normalize(skyKeyDir + viewDir);
  float skySpec = pow(max(dot(waterNormal, skyHalfVector), 0.0), 32.0);
  float skySpecStrength = isNeoHarbor ? 0.09 : (isKyoto ? 0.05 : 0.06);
  waterColor += mix(uSkyMid, uSkyZenith, 0.35) * skySpec * skySpecStrength;

  // Soft lacy contact froth pooling organically in coves & around emerging rocks
  float shoreContactGate = mix(shoreReveal, 1.0, smoothstep(0.08, 0.55, openDist));
  float contactBand = 1.0 - smoothstep(0.0, 0.22 + foamLace * 0.18, verticalDepth);
  float foamCarve = smoothstep(0.32, 0.72, foamLace * 0.65 + bubbleDots * 0.55);
  float tightRim = (1.0 - smoothstep(0.0, 0.045, verticalDepth)) * 0.35;
  float depthContact = contactBand * clamp(foamCarve + tightRim, 0.0, 1.0) * shoreContactGate;

  // Subtle wispy shoreline lapping surf strictly near the coast
  float lapWave = sin(openDist * 4.4 + uTime * 1.35 * speedScale + (detailA.r - 0.5) * 3.1);
  float lapBand = smoothstep(0.38, 0.94, lapWave)
    * exp(-openDist * 1.85)
    * smoothstep(-0.04, 0.06, shoreDist);
  float shoreLapping = lapBand
    * smoothstep(0.38, 0.78, foamLace * 0.64 + bubbleDots * 0.50)
    * waveReveal;

  // Delicate concentric wakes around active moored boats
  float boatWake = 0.0;
  for (int i = 0; i < ${MAX_BOAT_WAKES}; i++) {
    if (i >= uBoatWakeCount) break;
    float boatLocalTime = uBuildTime - uBoatWakeRevealDelays[i];
    if (boatLocalTime <= 0.0) continue;
    float boatWakeReveal = smoothstep(0.0, 0.35, boatLocalTime);
    vec4 boat = uBoatWakes[i];
    float boatScale = max(boat.z, 0.5);
    float boatDist = length(vWorldPosition.xz - boat.xy) / boatScale;
    if (boatDist < 1.95) {
      float wakeCycle = fract(boatDist * 1.45 - uTime * 0.48 * speedScale + boat.w);
      float wakeRing = smoothstep(0.05, 0.18, wakeCycle) * (1.0 - smoothstep(0.18, 0.42, wakeCycle));
      float wakeFade = exp(-max(0.0, boatDist - 0.26) * 1.75) * smoothstep(0.18, 0.34, boatDist);
      boatWake = max(boatWake, wakeRing * wakeFade * boatWakeReveal);
    }
  }

  float foamMask = isNeoHarbor
    ? (depthContact * 0.28 + shoreLapping * 0.14 + boatWake * 0.22)
    : (isKyoto
      ? (depthContact * 0.32 + shoreLapping * 0.18 + boatWake * 0.24)
      : (depthContact * 0.48 + shoreLapping * 0.34 + boatWake * 0.28));
  foamMask = clamp(foamMask, 0.0, 1.0);

  vec3 shadedFoam = uFoamColor * mix(0.84, 1.0, waterShadowFactor);
  vec3 finalColor = mix(waterColor, shadedFoam, foamMask);

  // Delayed horizon fog scaled to town size so lagoon & channel water stays vivid
  float fogDist = max(0.0, distanceToCamera - uWaterFogStart);
  float fogAmount = 1.0 - exp(-pow(fogDist * uFogDensity * 0.76, 2.0));
  finalColor = mix(finalColor, uHorizonColor, clamp(fogAmount, 0.0, 1.0));

  gl_FragColor = vec4(finalColor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const CONTACT_AO_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const CONTACT_AO_FRAGMENT_SHADER = /* glsl */ `
#include <packing>
uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform vec2 uResolution;
uniform float uCameraNear;
uniform float uCameraFar;
uniform float uStrength;
varying vec2 vUv;

float readViewZ(vec2 uv) {
  float fragCoordZ = texture2D(tDepth, uv).x;
  return perspectiveDepthToViewZ(fragCoordZ, uCameraNear, uCameraFar);
}

void main() {
  vec4 baseSample = texture2D(tDiffuse, vUv);
  float centerRawDepth = texture2D(tDepth, vUv).x;

  // Never darken sky dome pixels
  if (centerRawDepth >= 0.99985) {
    gl_FragColor = baseSample;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  float centerViewZ = perspectiveDepthToViewZ(centerRawDepth, uCameraNear, uCameraFar);
  vec2 texelSize = 1.0 / uResolution;
  float sampleRadius = clamp(180.0 / max(1.0, -centerViewZ), 2.5, 9.5);

  float occlusionSum = 0.0;
  // 8-tap golden-angle Vogel disk for smooth, fast crevice AO
  const float goldenAngle = 2.39996323;
  for (int index = 0; index < 8; index++) {
    float radiusScale = sqrt((float(index) + 0.5) / 8.0);
    float angle = float(index) * goldenAngle;
    vec2 offset = vec2(cos(angle), sin(angle)) * radiusScale * sampleRadius * texelSize;
    vec2 sampleUv = clamp(vUv + offset, 0.0, 1.0);
    float sampleRawDepth = texture2D(tDepth, sampleUv).x;
    if (sampleRawDepth >= 0.99985) continue;

    float sampleViewZ = perspectiveDepthToViewZ(sampleRawDepth, uCameraNear, uCameraFar);
    float depthDelta = sampleViewZ - centerViewZ;
    // Reject far-away foreground/background edges so roofs never get dark halos against sky
    float rangeCheck = smoothstep(0.0, 1.0, 1.35 / (abs(depthDelta) + 0.45));
    float occluder = smoothstep(0.04, 0.28, depthDelta) * (1.0 - smoothstep(1.3, 2.8, depthDelta));
    occlusionSum += occluder * rangeCheck;
  }

  float occlusion = clamp(occlusionSum / 8.0, 0.0, 1.0) * uStrength;
  float luma = dot(baseSample.rgb, vec3(0.2126, 0.7152, 0.0722));
  occlusion *= 1.0 - smoothstep(0.62, 1.35, luma) * 0.6;
  // Soft cool-periwinkle occlusion tint matching painted clay diorama lighting
  vec3 tint = mix(vec3(1.0), vec3(0.46, 0.54, 0.72), occlusion);
  gl_FragColor = vec4(baseSample.rgb * tint, baseSample.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const FADING_RIPPLE_VERTEX_SHADER = /* glsl */ `
attribute float aAlpha;
varying float vAlpha;
void main() {
  vAlpha = aAlpha;
  vec4 worldPosition = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

const FADING_RIPPLE_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  if (vAlpha <= 0.01) discard;
  gl_FragColor = vec4(uColor, vAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const FADING_SMOKE_VERTEX_SHADER = /* glsl */ `
attribute float aAlpha;
varying float vAlpha;
varying float vTopLight;
void main() {
  vAlpha = aAlpha;
  vec3 worldNormal = normalize(mat3(instanceMatrix) * normal);
  vTopLight = 0.72 + 0.28 * clamp(worldNormal.y * 0.5 + 0.5, 0.0, 1.0);
  vec4 worldPosition = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`

const FADING_SMOKE_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
varying float vTopLight;
void main() {
  if (vAlpha <= 0.01) discard;
  gl_FragColor = vec4(uColor * vTopLight, vAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

type SpatialPickingCell = {
  cellIndex: number
  topY: number
  centerX: number
  centerZ: number
  corners: [Point2D, Point2D, Point2D, Point2D]
  edgeNormalsX: [number, number, number, number]
  edgeNormalsZ: [number, number, number, number]
}

type SpatialPickingGrid = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  cellSize: number
  columns: number
  rows: number
  maxTopY: number
  buckets: number[][]
  cells: SpatialPickingCell[]
  visitedStamps: Uint32Array
  stamp: number
}

function buildSpatialPickingGrid(model: TownModel): SpatialPickingGrid | null {
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  let maxTopY = 0
  const solidCells: SpatialPickingCell[] = []

  for (const cell of model.cells) {
    if (cell.kind === "water") continue
    const topY =
      cell.kind === "building"
        ? DECK_TOP_Y + cell.storyCount * STORY_HEIGHT + 0.5
        : DECK_TOP_Y + 0.1
    if (topY > maxTopY) maxTopY = topY
    const corners = cell.quad.corners
    const centerX = cell.quad.center.x
    const centerZ = cell.quad.center.z
    const edgeNormalsX: [number, number, number, number] = [0, 0, 0, 0]
    const edgeNormalsZ: [number, number, number, number] = [0, 0, 0, 0]

    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      const start = corners[edgeIndex]
      const end = corners[(edgeIndex + 1) % 4]
      if (start.x < minX) minX = start.x
      if (start.x > maxX) maxX = start.x
      if (start.z < minZ) minZ = start.z
      if (start.z > maxZ) maxZ = start.z

      let normalX = -(end.z - start.z)
      let normalZ = end.x - start.x
      const inwardDot =
        (centerX - start.x) * normalX + (centerZ - start.z) * normalZ
      if (inwardDot < 0) {
        normalX = -normalX
        normalZ = -normalZ
      }
      edgeNormalsX[edgeIndex] = normalX
      edgeNormalsZ[edgeIndex] = normalZ
    }

    solidCells.push({
      cellIndex: cell.cellIndex,
      topY,
      centerX,
      centerZ,
      corners,
      edgeNormalsX,
      edgeNormalsZ,
    })
  }

  if (solidCells.length === 0) return null

  minX -= 0.1
  maxX += 0.1
  minZ -= 0.1
  maxZ += 0.1
  const span = Math.max(maxX - minX, maxZ - minZ, 1)
  const cellSize = Math.max(2.5, span / 128)
  const columns = Math.max(1, Math.ceil((maxX - minX) / cellSize))
  const rows = Math.max(1, Math.ceil((maxZ - minZ) / cellSize))
  const buckets: number[][] = Array.from({ length: columns * rows }, () => [])

  for (let entryIndex = 0; entryIndex < solidCells.length; entryIndex++) {
    const corners = solidCells[entryIndex].corners
    let cellMinX = corners[0].x
    let cellMaxX = corners[0].x
    let cellMinZ = corners[0].z
    let cellMaxZ = corners[0].z
    for (let cornerIndex = 1; cornerIndex < 4; cornerIndex++) {
      const corner = corners[cornerIndex]
      if (corner.x < cellMinX) cellMinX = corner.x
      if (corner.x > cellMaxX) cellMaxX = corner.x
      if (corner.z < cellMinZ) cellMinZ = corner.z
      if (corner.z > cellMaxZ) cellMaxZ = corner.z
    }
    const startColumn = Math.max(
      0,
      Math.min(columns - 1, Math.floor((cellMinX - minX) / cellSize)),
    )
    const endColumn = Math.max(
      0,
      Math.min(columns - 1, Math.floor((cellMaxX - minX) / cellSize)),
    )
    const startRow = Math.max(
      0,
      Math.min(rows - 1, Math.floor((cellMinZ - minZ) / cellSize)),
    )
    const endRow = Math.max(
      0,
      Math.min(rows - 1, Math.floor((cellMaxZ - minZ) / cellSize)),
    )
    for (let row = startRow; row <= endRow; row++) {
      const rowOffset = row * columns
      for (let column = startColumn; column <= endColumn; column++) {
        buckets[rowOffset + column].push(entryIndex)
      }
    }
  }

  return {
    minX,
    maxX,
    minZ,
    maxZ,
    cellSize,
    columns,
    rows,
    maxTopY,
    buckets,
    cells: solidCells,
    visitedStamps: new Uint32Array(solidCells.length),
    stamp: 0,
  }
}

function intersectRayQuadPrism(
  originX: number,
  originY: number,
  originZ: number,
  directionX: number,
  directionY: number,
  directionZ: number,
  cell: SpatialPickingCell,
): number {
  let tMin = 0
  let tMax = Infinity

  if (Math.abs(directionY) < 1e-9) {
    if (originY < 0 || originY > cell.topY) return -1
  } else {
    const invY = 1 / directionY
    let t0 = (0 - originY) * invY
    let t1 = (cell.topY - originY) * invY
    if (t0 > t1) {
      const swap = t0
      t0 = t1
      t1 = swap
    }
    if (t0 > tMin) tMin = t0
    if (t1 < tMax) tMax = t1
    if (tMin > tMax) return -1
  }

  for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
    const start = cell.corners[edgeIndex]
    const normalX = cell.edgeNormalsX[edgeIndex]
    const normalZ = cell.edgeNormalsZ[edgeIndex]
    const numerator =
      (originX - start.x) * normalX + (originZ - start.z) * normalZ
    const denominator = directionX * normalX + directionZ * normalZ

    if (Math.abs(denominator) < 1e-9) {
      if (numerator < 0) return -1
    } else {
      const tEdge = -numerator / denominator
      if (denominator > 0) {
        if (tEdge > tMin) tMin = tEdge
      } else {
        if (tEdge < tMax) tMax = tEdge
      }
      if (tMin > tMax) return -1
    }
  }

  return tMax >= 0 ? Math.max(0, tMin) : -1
}

function pickCellFromSpatialGrid(
  grid: SpatialPickingGrid,
  origin: THREE.Vector3,
  direction: THREE.Vector3,
): number {
  let slabMin = 0
  let slabMax = Infinity
  if (Math.abs(direction.y) < 1e-9) {
    if (origin.y < 0 || origin.y > grid.maxTopY) return -1
  } else {
    const invY = 1 / direction.y
    let t0 = (0 - origin.y) * invY
    let t1 = (grid.maxTopY - origin.y) * invY
    if (t0 > t1) {
      const swap = t0
      t0 = t1
      t1 = swap
    }
    slabMin = Math.max(0, t0)
    slabMax = t1
    if (slabMin > slabMax) return -1
  }

  if (Math.abs(direction.x) < 1e-9) {
    if (origin.x < grid.minX || origin.x > grid.maxX) return -1
  } else {
    const invX = 1 / direction.x
    let t0 = (grid.minX - origin.x) * invX
    let t1 = (grid.maxX - origin.x) * invX
    if (t0 > t1) {
      const swap = t0
      t0 = t1
      t1 = swap
    }
    slabMin = Math.max(slabMin, t0)
    slabMax = Math.min(slabMax, t1)
    if (slabMin > slabMax) return -1
  }

  if (Math.abs(direction.z) < 1e-9) {
    if (origin.z < grid.minZ || origin.z > grid.maxZ) return -1
  } else {
    const invZ = 1 / direction.z
    let t0 = (grid.minZ - origin.z) * invZ
    let t1 = (grid.maxZ - origin.z) * invZ
    if (t0 > t1) {
      const swap = t0
      t0 = t1
      t1 = swap
    }
    slabMin = Math.max(slabMin, t0)
    slabMax = Math.min(slabMax, t1)
    if (slabMin > slabMax) return -1
  }

  grid.stamp += 1
  if (grid.stamp === 0xffffffff) {
    grid.visitedStamps.fill(0)
    grid.stamp = 1
  }
  const stamp = grid.stamp

  const startX = origin.x + direction.x * slabMin
  const startZ = origin.z + direction.z * slabMin
  const endX = origin.x + direction.x * slabMax
  const endZ = origin.z + direction.z * slabMax

  let column = Math.floor((startX - grid.minX) / grid.cellSize)
  let row = Math.floor((startZ - grid.minZ) / grid.cellSize)
  const endColumn = Math.floor((endX - grid.minX) / grid.cellSize)
  const endRow = Math.floor((endZ - grid.minZ) / grid.cellSize)

  const stepX = direction.x > 0 ? 1 : direction.x < 0 ? -1 : 0
  const stepZ = direction.z > 0 ? 1 : direction.z < 0 ? -1 : 0
  const tDeltaX =
    stepX !== 0 ? Math.abs(grid.cellSize / direction.x) : Infinity
  const tDeltaZ =
    stepZ !== 0 ? Math.abs(grid.cellSize / direction.z) : Infinity

  let tMaxX = Infinity
  if (stepX > 0) {
    const nextBoundaryX = grid.minX + (column + 1) * grid.cellSize
    tMaxX = slabMin + (nextBoundaryX - startX) / direction.x
  } else if (stepX < 0) {
    const nextBoundaryX = grid.minX + column * grid.cellSize
    tMaxX = slabMin + (nextBoundaryX - startX) / direction.x
  }

  let tMaxZ = Infinity
  if (stepZ > 0) {
    const nextBoundaryZ = grid.minZ + (row + 1) * grid.cellSize
    tMaxZ = slabMin + (nextBoundaryZ - startZ) / direction.z
  } else if (stepZ < 0) {
    const nextBoundaryZ = grid.minZ + row * grid.cellSize
    tMaxZ = slabMin + (nextBoundaryZ - startZ) / direction.z
  }

  // Clamp starting coordinates inside the grid if the ray hits from outside
  let bestT = Infinity
  let bestCellIndex = -1
  const maxSteps = grid.columns + grid.rows + 6

  for (let step = 0; step < maxSteps; step++) {
    if (
      column >= 0
      && column < grid.columns
      && row >= 0
      && row < grid.rows
    ) {
      const bucket = grid.buckets[row * grid.columns + column]
      for (let i = 0; i < bucket.length; i++) {
        const entryIndex = bucket[i]
        if (grid.visitedStamps[entryIndex] === stamp) continue
        grid.visitedStamps[entryIndex] = stamp
        const cell = grid.cells[entryIndex]
        const hitT = intersectRayQuadPrism(
          origin.x,
          origin.y,
          origin.z,
          direction.x,
          direction.y,
          direction.z,
          cell,
        )
        if (hitT >= 0 && hitT < bestT) {
          bestT = hitT
          bestCellIndex = cell.cellIndex
        }
      }
    }

    if (column === endColumn && row === endRow) break
    const currentExitT = Math.min(tMaxX, tMaxZ)
    if (currentExitT > bestT || currentExitT > slabMax) break

    if (tMaxX < tMaxZ) {
      column += stepX
      tMaxX += tDeltaX
    } else {
      row += stepZ
      tMaxZ += tDeltaZ
    }
  }

  return bestCellIndex
}

function mergeNormalizedParts(
  parts: THREE.BufferGeometry[],
): THREE.BufferGeometry {
  const normalized = parts.map((part) => {
    const nonIndexed = part.index ? part.toNonIndexed() : part.clone()
    if (!nonIndexed.getAttribute("normal")) {
      nonIndexed.computeVertexNormals()
    }
    part.dispose()
    return nonIndexed
  })
  const merged = mergeGeometries(normalized, false)
  for (const part of normalized) {
    part.dispose()
  }
  if (!merged) {
    throw new Error("Could not merge weathervane geometries")
  }
  merged.computeBoundingSphere()
  return merged
}

function createWeathervaneGeometries(isNeoHarbor: boolean): {
  primary: THREE.BufferGeometry
  accent: THREE.BufferGeometry | null
} {
  if (isNeoHarbor) {
    const mast = new THREE.CylinderGeometry(0.016, 0.02, 0.24, 6)
    mast.translate(0, 0.1, 0)
    const scannerBar = new THREE.BoxGeometry(0.46, 0.04, 0.05)
    scannerBar.translate(0, 0.22, 0)

    const tipLeft = new THREE.BoxGeometry(0.06, 0.05, 0.06)
    tipLeft.translate(-0.23, 0.22, 0)
    const tipRight = new THREE.BoxGeometry(0.06, 0.05, 0.06)
    tipRight.translate(0.23, 0.22, 0)

    return {
      primary: mergeNormalizedParts([mast, scannerBar]),
      accent: mergeNormalizedParts([tipLeft, tipRight]),
    }
  }

  const mast = new THREE.CylinderGeometry(0.014, 0.014, 0.36, 5)
  mast.translate(0, 0.14, 0)
  const flag = new THREE.BoxGeometry(0.32, 0.12, 0.02)
  flag.translate(0.14, 0.24, 0)
  return {
    primary: mergeNormalizedParts([mast, flag]),
    accent: null,
  }
}

function attachTownVertexAnimation(
  material: THREE.MeshStandardMaterial | THREE.MeshDepthMaterial,
  sharedUniforms: SharedTownUniforms,
  options: { isWindowMaterial: boolean; isDepthMaterial: boolean },
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBuildTime = sharedUniforms.uBuildTime
    shader.uniforms.uHoverCellIndex = sharedUniforms.uHoverCellIndex
    shader.uniforms.uBounceCellIndex = sharedUniforms.uBounceCellIndex
    shader.uniforms.uBounceTime = sharedUniforms.uBounceTime
    shader.uniforms.uTime = sharedUniforms.uTime
    shader.uniforms.uTwilightAmount = sharedUniforms.uTwilightAmount
    shader.uniforms.uStyleMode = sharedUniforms.uStyleMode

    const vertexHeader = /* glsl */ `
attribute float aCellIndex;
attribute float aRevealDelay;
attribute vec3 aPivot;
attribute float aWindowSeed;
attribute float aIsLamp;
attribute float aSwayWeight;

uniform float uBuildTime;
uniform float uHoverCellIndex;
uniform float uBounceCellIndex;
uniform float uBounceTime;
uniform float uTime;
${
  options.isWindowMaterial
    ? "varying float vWindowSeed;\nvarying float vIsLamp;\nvarying float vWindowHover;"
    : ""
}
`
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>\n${vertexHeader}`,
    )

    const projectBody = /* glsl */ `
vec4 townWorldPos = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  townWorldPos = instanceMatrix * townWorldPos;
#endif
vec3 townAnimated = townWorldPos.xyz;
float townHoverActive = (aCellIndex >= 0.0 && abs(aCellIndex - uHoverCellIndex) < 0.25) ? 1.0 : 0.0;
${
  options.isWindowMaterial
    ? "vWindowSeed = aWindowSeed;\nvIsLamp = aIsLamp;\nvWindowHover = townHoverActive;"
    : ""
}

vec3 townOffset = townAnimated - aPivot;
float townLocalTime = uBuildTime - aRevealDelay;
if (townLocalTime <= 0.0) {
  townAnimated = aPivot + vec3(0.0, -24.0, 0.0);
} else {
  float clampedTime = min(townLocalTime, 3.0);
  float springWave = 1.0 - exp(-7.2 * clampedTime) * cos(12.5 * clampedTime);
  float settleFactor = smoothstep(0.85, 1.45, clampedTime);
  float scaleY = mix(max(0.06, springWave), 1.0, settleFactor);
  float scaleXZ = mix(clamp(1.0 / sqrt(scaleY), 0.72, 1.38), 1.0, smoothstep(0.65, 1.25, clampedTime));

  if (aCellIndex >= 0.0 && abs(aCellIndex - uBounceCellIndex) < 0.25 && uBounceTime < 1.0) {
    float bounce = exp(-6.8 * uBounceTime) * sin(16.5 * uBounceTime);
    scaleY *= 1.0 + bounce * 0.24;
    scaleXZ *= 1.0 - bounce * 0.1;
  }

  townOffset.x *= scaleXZ;
  townOffset.z *= scaleXZ;
  townOffset.y *= scaleY;

  if (townHoverActive > 0.5) {
    townOffset.y += 0.095;
    townOffset.x *= 1.018;
    townOffset.z *= 1.018;
  }

  townAnimated = aPivot + townOffset;
  if (aSwayWeight > 0.001) {
    float breeze = sin(uTime * 1.9 + aPivot.x * 0.65 + aPivot.z * 0.55);
    float gust = sin(uTime * 0.8 + aPivot.x * 0.22);
    townAnimated.x += (breeze * 0.75 + gust * 0.25) * aSwayWeight;
    townAnimated.z += breeze * 0.45 * aSwayWeight;
  }
}

vec4 mvPosition = modelViewMatrix * vec4( townAnimated, 1.0 );
gl_Position = projectionMatrix * mvPosition;
`
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      projectBody,
    )

    if (!options.isDepthMaterial) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = modelMatrix * vec4( townAnimated, 1.0 );
#endif`,
      )
    }

    if (options.isWindowMaterial && !options.isDepthMaterial) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
uniform float uTwilightAmount;
uniform float uStyleMode;
varying float vWindowSeed;
varying float vIsLamp;
varying float vWindowHover;`,
      )

      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
if (vIsLamp >= 1.8) {
  float neonIntensity = mix(0.85, 2.55, smoothstep(0.0, 1.0, uTwilightAmount));
  totalEmissiveRadiance += vColor.rgb * neonIntensity;
} else if (vIsLamp >= 1.35) {
  float lanternIntensity = mix(0.42, 2.35, smoothstep(0.0, 1.0, uTwilightAmount));
  totalEmissiveRadiance += mix(vColor.rgb, vec3(1.0, 0.72, 0.42), 0.35) * lanternIntensity;
} else if (vIsLamp >= 0.5) {
  float lampIntensity = mix(0.28, 2.35, smoothstep(0.0, 1.0, uTwilightAmount));
  totalEmissiveRadiance += vec3(1.0, 0.78, 0.42) * lampIntensity;
} else if (vIsLamp > 0.05 && vIsLamp < 0.35) {
  if (uStyleMode > 1.5) {
    totalEmissiveRadiance += vColor.rgb * mix(0.55, 1.45, uTwilightAmount);
  } else {
    // Bright fountain / koi pond water catchlight
    totalEmissiveRadiance += vec3(0.14, 0.32, 0.36) * mix(0.4, 0.9, uTwilightAmount);
  }
} else if (uStyleMode < 0.5) {
  float duskThreshold = mix(1.25, 0.15, uTwilightAmount);
  float litWindow = smoothstep(duskThreshold - 0.12, duskThreshold + 0.12, 1.0 - vWindowSeed);
  float glowStrength = litWindow * smoothstep(0.2, 0.85, uTwilightAmount) * 1.65;
  glowStrength += vWindowHover * 0.55;
  totalEmissiveRadiance += vec3(1.0, 0.74, 0.38) * glowStrength;
} else if (uStyleMode < 1.5) {
  float duskThreshold = mix(1.12, 0.12, uTwilightAmount);
  float litWindow = smoothstep(duskThreshold - 0.12, duskThreshold + 0.12, 1.0 - vWindowSeed);
  float glowStrength = litWindow * smoothstep(0.14, 0.82, uTwilightAmount) * 1.72;
  glowStrength += vWindowHover * 0.55;
  totalEmissiveRadiance += vec3(1.0, 0.8, 0.48) * glowStrength;
} else {
  float hueRoll = fract(vWindowSeed * 7.3);
  vec3 neoTint = hueRoll < 0.42
    ? vec3(0.28, 0.88, 1.0)
    : hueRoll < 0.76
      ? vec3(1.0, 0.72, 0.32)
      : vec3(0.76, 0.9, 1.0);
  float duskThreshold = mix(0.72, 0.08, uTwilightAmount);
  float litWindow = smoothstep(duskThreshold - 0.1, duskThreshold + 0.1, 1.0 - vWindowSeed);
  float glowStrength = mix(0.18, 1.55, smoothstep(0.05, 0.85, uTwilightAmount)) * litWindow;
  glowStrength += vWindowHover * 0.65;
  totalEmissiveRadiance += neoTint * glowStrength;
}`,
      )
    }
  }
  material.customProgramCacheKey = () =>
    options.isDepthMaterial
      ? "town-depth-popin-v2"
      : options.isWindowMaterial
        ? "town-window-popin-glow-v2"
        : "town-standard-popin-v2"
}

type PropShaderUniforms = {
  uBuildTime: { value: number }
  uTime: { value: number }
  uSunDirection: { value: THREE.Vector3 }
  uSunColor: { value: THREE.Color }
  uWaterDetailMap: { value: THREE.Texture }
  uTwilightAmount: { value: number }
  uStyleMode: { value: number }
}

function attachPropRevealAndCaustics(
  material: THREE.MeshStandardMaterial,
  propUniforms: PropShaderUniforms,
  options: {
    cacheKey: string
    wetBaseDarkening: boolean
    submergedCaustics: boolean
    sway: boolean
  },
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBuildTime = propUniforms.uBuildTime
    shader.uniforms.uTime = propUniforms.uTime
    shader.uniforms.uSunDirection = propUniforms.uSunDirection
    shader.uniforms.uSunColor = propUniforms.uSunColor
    shader.uniforms.uWaterDetailMap = propUniforms.uWaterDetailMap
    shader.uniforms.uTwilightAmount = propUniforms.uTwilightAmount
    shader.uniforms.uStyleMode = propUniforms.uStyleMode

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
attribute float aRevealDelay;
uniform float uBuildTime;
uniform float uTime;
varying vec3 vPropWorldPosition;
varying vec3 vPropWorldNormal;`,
    )

    const swayCode = options.sway
      ? `float swayHeight = max(transformed.y, 0.0);
vec3 swayOrigin = vec3(0.0);
#ifdef USE_INSTANCING
  swayOrigin = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#endif
transformed.x += sin(uTime * 1.45 + swayOrigin.x * 0.9 + swayOrigin.z * 0.7) * swayHeight * 0.14;
transformed.z += cos(uTime * 1.2 + swayOrigin.z * 0.8 + swayOrigin.x * 0.6) * swayHeight * 0.11;`
      : ""

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
float propLocalTime = uBuildTime - aRevealDelay;
if (propLocalTime <= 0.0) {
  transformed = vec3(0.0, -24.0, 0.0);
} else {
  float propScale = smoothstep(0.0, 0.35, propLocalTime);
  transformed *= propScale;
  ${swayCode}
}`,
    )

    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
{
  vec4 propWorldPos = vec4(transformed, 1.0);
  vec3 propNormal = objectNormal;
  #ifdef USE_INSTANCING
    propWorldPos = instanceMatrix * propWorldPos;
    propNormal = mat3(instanceMatrix) * propNormal;
  #endif
  propWorldPos = modelMatrix * propWorldPos;
  vPropWorldPosition = propWorldPos.xyz;
  vPropWorldNormal = normalize(mat3(modelMatrix) * propNormal);
}`,
    )

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
uniform float uTime;
uniform vec3 uSunDirection;
uniform vec3 uSunColor;
uniform sampler2D uWaterDetailMap;
uniform float uTwilightAmount;
uniform float uStyleMode;
varying vec3 vPropWorldPosition;
varying vec3 vPropWorldNormal;`,
    )

    if (options.wetBaseDarkening) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float wetFactor = smoothstep(-0.02, 0.16, vPropWorldPosition.y);
diffuseColor.rgb *= mix(0.54, 1.0, wetFactor);`,
      )
    }

    if (options.submergedCaustics) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
if (vPropWorldPosition.y < -0.10) {
  vec3 propSunDir = normalize(uSunDirection);
  float propDepth = max(0.0, -vPropWorldPosition.y);
  float propSpeed = uStyleMode > 1.5 ? 1.12 : (uStyleMode > 0.5 ? 0.62 : 1.0);
  float propCausticStyle = uStyleMode > 1.5 ? 0.14 : (uStyleMode > 0.5 ? 0.32 : 0.62);
  float propSunVis = max(smoothstep(0.06, 0.38, propSunDir.y), uTwilightAmount * 0.08);
  float propUpMask = max(normalize(vPropWorldNormal).y, 0.0);
  float propDepthMask = smoothstep(0.08, 0.28, propDepth) * exp(-propDepth * 0.48);
  mat2 propRot = mat2(0.7986, -0.6018, 0.6018, 0.7986);
  vec2 propXZ = vPropWorldPosition.xz - propSunDir.xz / max(propSunDir.y, 0.28) * propDepth * 0.5;
  float pc1 = texture2D(uWaterDetailMap, propXZ * 0.22 + vec2(uTime * 0.026 * propSpeed, -uTime * 0.020 * propSpeed)).g;
  float pc2 = texture2D(uWaterDetailMap, (propRot * propXZ) * 0.34 + vec2(-uTime * 0.022 * propSpeed, uTime * 0.028 * propSpeed) + vec2(0.37, 0.61)).g;
  float propCaustic = clamp(pow((pc1 + pc2) * 0.60, 1.8) + pc1 * pc2 * 1.1, 0.0, 0.9);
  totalEmissiveRadiance += mix(vec3(0.72, 1.0, 0.95), uSunColor, 0.35) * propCaustic * propUpMask * propDepthMask * propSunVis * propCausticStyle * 0.16;
}`,
      )
    }
  }
  material.customProgramCacheKey = () => options.cacheKey
}

export class TownSceneController {
  private container: HTMLElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  private audio = new TownAudioController()

  private onHoverCell?: (payload: HoveredCellPayload | null) => void
  private onSelectCell?: (payload: HoveredCellPayload | null) => void
  private onDarkThemeChange?: (isDark: boolean) => void

  private sharedUniforms: SharedTownUniforms = {
    uBuildTime: { value: 0 },
    uHoverCellIndex: { value: -1 },
    uBounceCellIndex: { value: -1 },
    uBounceTime: { value: 2.0 },
    uTime: { value: 0 },
    uTwilightAmount: { value: 0 },
    uStyleMode: { value: 0 },
  }

  private materials: Record<MaterialBucketName, THREE.MeshStandardMaterial>
  private sharedDepthMaterial: THREE.MeshDepthMaterial
  private textures: THREE.Texture[] = []
  private stuccoBump: THREE.CanvasTexture
  private roofBump: THREE.CanvasTexture
  private limestoneBump: THREE.CanvasTexture
  private panelBump: THREE.CanvasTexture
  private seagullBodyMaterial: THREE.MeshStandardMaterial | null = null
  private activeBuildingStyle: TownBuildingStyle = "coastal"
  private tempSkyZenith = new THREE.Color()
  private tempSkyHorizon = new THREE.Color()
  private tempWaterShallow = new THREE.Color()
  private tempWaterDeep = new THREE.Color()
  private tempTargetColor = new THREE.Color()

  private townGroup = new THREE.Group()
  private ambientGroup = new THREE.Group()
  private instancePrototypes: InstancePrototypeRegistry
  private activeTownGeometries: THREE.BufferGeometry[] = []
  private currentChimneyOutlets: ExactOutletAnchor[] = []
  private currentModel: TownModel | null = null
  private pickingGrid: SpatialPickingGrid | null = null
  private sdfData: CoastlineSignedDistanceField | null = null

  private skyDome: THREE.Mesh
  private skyMaterial: THREE.ShaderMaterial
  private seabedMesh: THREE.Mesh
  private seabedMaterial: THREE.ShaderMaterial
  private waterMaterial: THREE.ShaderMaterial
  private waterMesh: THREE.Mesh
  private waterDetailTexture: THREE.DataTexture
  private placeholderSdfTexture: THREE.DataTexture
  private placeholderReflectionTexture: THREE.DataTexture
  private placeholderRefractionColorTexture: THREE.DataTexture
  private placeholderRefractionDepthTexture: THREE.DataTexture
  private reflectionRenderTarget: THREE.WebGLRenderTarget | null = null
  private refractionRenderTarget: THREE.WebGLRenderTarget | null = null
  private refractionClearColor = new THREE.Color()
  private propUniforms: PropShaderUniforms | null = null
  private submergedBouldersMesh: THREE.InstancedMesh | null = null
  private emergingBouldersMesh: THREE.InstancedMesh | null = null
  private submergedFloraMesh: THREE.InstancedMesh | null = null
  private propMaterials: THREE.Material[] = []
  private reflectionCamera = new THREE.PerspectiveCamera()
  private reflectionTextureMatrix = new THREE.Matrix4()
  private reflectionBiasMatrix = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0,
  )
  private reflectionPlane = new THREE.Plane()
  private reflectionNormal = new THREE.Vector3(0, 1, 0)
  private reflectionOrigin = new THREE.Vector3(0, 0, 0)
  private reflectionCameraPosition = new THREE.Vector3()
  private reflectionLookAt = new THREE.Vector3()
  private reflectionView = new THREE.Vector3()
  private reflectionTarget = new THREE.Vector3()
  private reflectionRotationMatrix = new THREE.Matrix4()
  private reflectionClipPlane = new THREE.Vector4()
  private reflectionClipQ = new THREE.Vector4()
  private reflectionClearColor = new THREE.Color()
  private fog: THREE.FogExp2
  private sunLight: THREE.DirectionalLight
  private fillLight: THREE.DirectionalLight
  private hemiLight: THREE.HemisphereLight

  // Post-processing depth contact AO
  private useContactAo = true
  private sceneRenderTarget: THREE.WebGLRenderTarget | null = null
  private aoScene: THREE.Scene | null = null
  private aoCamera: THREE.OrthographicCamera | null = null
  private aoMaterial: THREE.ShaderMaterial | null = null

  // Living coastal ambient state
  private seagulls: SeagullEntry[] = []
  private boatGroups: {
    group: THREE.Group
    x: number
    z: number
    rotationY: number
    baseY: number
    phase: number
    revealDelay: number
  }[] = []
  private boatWakeUniforms: THREE.Vector4[] = Array.from(
    { length: MAX_BOAT_WAKES },
    () => new THREE.Vector4(0, 0, 1, 0),
  )
  private boatWakeRevealDelays = new Float32Array(MAX_BOAT_WAKES)
  private weathervaneAnchors: {
    x: number
    y: number
    z: number
    phase: number
    revealDelay: number
  }[] = []
  private weathervanePrimaryMesh: THREE.InstancedMesh | null = null
  private weathervaneAccentMesh: THREE.InstancedMesh | null = null
  private weathervaneMaterials: THREE.Material[] = []
  private smokeMesh: THREE.InstancedMesh | null = null
  private smokeAlphaAttribute: THREE.InstancedBufferAttribute | null = null
  private smokeMaterial: THREE.ShaderMaterial | null = null
  private smokeParticles: SmokeParticle[] = []
  private rippleMesh: THREE.InstancedMesh | null = null
  private rippleAlphaAttribute: THREE.InstancedBufferAttribute | null = null
  private rippleMaterial: THREE.ShaderMaterial | null = null
  private rippleEvents: RippleEvent[] = []
  private poofMesh: THREE.InstancedMesh | null = null
  private poofBursts: PoofBurst[] = []
  private nextPoofIndex = 0
  private nextRippleIndex = 0
  private revealedCells = new Uint8Array(0)
  private tempMatrix = new THREE.Matrix4()
  private tempPosition = new THREE.Vector3()
  private tempQuaternion = new THREE.Quaternion()
  private tempScale = new THREE.Vector3()
  private tempEuler = new THREE.Euler()

  // Time-of-day automatic cycle & smooth interpolation
  private currentPreset: LightingPreset
  private targetPreset: LightingPreset
  private activeTimeOfDay: TimeOfDayPreset
  private staticTimeOfDay?: TimeOfDayPreset
  private cycleProgress = 0
  private lastReportedDarkTheme = false
  private sunDistance = 34
  private fogDistanceScale = 1

  // Interaction & animation loop state
  private raycaster = new THREE.Raycaster()
  private pointerNormalized = new THREE.Vector2()
  private pointerDownPoint = { x: 0, y: 0 }
  private isPointerDown = false
  private isPointerDragging = false
  private lastHoveredCellIndex = -1
  private animationFrameId: number | null = null
  private lastTimestamp = 0
  private disableInitialPopIn: boolean
  private reducedMotion = false
  private resizeObserver: ResizeObserver | null = null
  private disposed = false

  constructor(options: TownSceneOptions) {
    this.container = options.container
    this.onHoverCell = options.onHoverCell
    this.onSelectCell = options.onSelectCell
    this.onDarkThemeChange = options.onDarkThemeChange
    this.activeTimeOfDay = options.staticTimeOfDay ?? options.initialTimeOfDay
    this.staticTimeOfDay = options.staticTimeOfDay
    this.cycleProgress = INITIAL_CYCLE_PROGRESS[this.activeTimeOfDay]
    this.lastReportedDarkTheme = this.activeTimeOfDay === "twilight"
    this.disableInitialPopIn = options.disableInitialPopIn
    this.reducedMotion =
      typeof window !== "undefined"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches

    this.currentPreset = this.clonePreset(
      LIGHTING_PRESETS[this.activeTimeOfDay],
    )
    this.targetPreset = LIGHTING_PRESETS[this.activeTimeOfDay]

    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(width, height)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = this.currentPreset.exposure
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.domElement.style.display = "block"
    this.renderer.domElement.style.width = "100%"
    this.renderer.domElement.style.height = "100%"
    this.container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.fog = new THREE.FogExp2(
      this.currentPreset.skyHorizon.getHex(),
      this.currentPreset.fogDensity,
    )
    this.scene.fog = this.fog
    this.scene.background = this.currentPreset.skyHorizon.clone()

    this.camera = new THREE.PerspectiveCamera(30, width / height, 0.5, 720)
    this.camera.position.set(22, 18, 22)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.minPolarAngle = 0.28
    this.controls.maxPolarAngle = Math.PI * 0.5 - 0.14
    this.controls.minDistance = 8
    this.controls.maxDistance = 68
    this.controls.target.set(0, 1.4, 0)
    this.controls.update()

    // Sky dome
    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSkyZenith: { value: this.currentPreset.skyZenith.clone() },
        uSkyMid: { value: this.currentPreset.skyMid.clone() },
        uSkyHorizon: { value: this.currentPreset.skyHorizon.clone() },
        uSunDirection: { value: this.currentPreset.sunDirection.clone() },
        uSunDiscColor: { value: this.currentPreset.sunDiscColor.clone() },
        uTime: { value: 0 },
      },
    })
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(480, 32, 20),
      this.skyMaterial,
    )
    this.scene.add(this.skyDome)

    // Lighting rig: warm directional key + cool sky bounce + gentle rim fill
    this.hemiLight = new THREE.HemisphereLight(
      this.currentPreset.hemiSky.clone(),
      this.currentPreset.hemiGround.clone(),
      this.currentPreset.hemiIntensity,
    )
    this.scene.add(this.hemiLight)

    this.sunLight = new THREE.DirectionalLight(
      this.currentPreset.sunColor.clone(),
      this.currentPreset.sunIntensity,
    )
    this.sunLight.position
      .copy(this.currentPreset.sunDirection)
      .multiplyScalar(32)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.set(2048, 2048)
    this.sunLight.shadow.camera.near = 6
    this.sunLight.shadow.camera.far = 78
    const shadowExtent = 20
    this.sunLight.shadow.camera.left = -shadowExtent
    this.sunLight.shadow.camera.right = shadowExtent
    this.sunLight.shadow.camera.top = shadowExtent
    this.sunLight.shadow.camera.bottom = -shadowExtent
    this.sunLight.shadow.bias = -0.0004
    this.sunLight.shadow.normalBias = 0.032
    this.scene.add(this.sunLight)

    this.fillLight = new THREE.DirectionalLight(
      this.currentPreset.fillColor.clone(),
      this.currentPreset.fillIntensity,
    )
    this.fillLight.position.set(-18, 12, -20)
    this.scene.add(this.fillLight)

    // Procedural bump textures
    this.stuccoBump = createStuccoBumpTexture()
    this.roofBump = createRoofTileBumpTexture()
    this.limestoneBump = createLimestoneBumpTexture()
    this.panelBump = createArchitecturalPanelBumpTexture()
    this.waterDetailTexture = createWaterDetailTexture()
    this.textures.push(
      this.stuccoBump,
      this.roofBump,
      this.limestoneBump,
      this.panelBump,
      this.waterDetailTexture,
    )

    // Shared custom depth material keeps cast shadows synchronized with pop-in spring
    this.sharedDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
    })
    attachTownVertexAnimation(this.sharedDepthMaterial, this.sharedUniforms, {
      isWindowMaterial: false,
      isDepthMaterial: true,
    })

    // 6 batched PBR materials
    this.materials = {
      stucco: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.91,
        metalness: 0.0,
        bumpMap: this.stuccoBump,
        bumpScale: 0.025,
      }),
      roof: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.78,
        metalness: 0.02,
        bumpMap: this.roofBump,
        bumpScale: 0.045,
      }),
      stone: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
        metalness: 0.0,
        bumpMap: this.limestoneBump,
        bumpScale: 0.04,
      }),
      trim: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.72,
        metalness: 0.08,
      }),
      window: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.18,
        metalness: 0.12,
      }),
      foliage: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.0,
      }),
    }

    for (const [name, material] of Object.entries(this.materials)) {
      attachTownVertexAnimation(material, this.sharedUniforms, {
        isWindowMaterial: name === "window",
        isDepthMaterial: false,
      })
    }

    // Dual-range coastline SDF + planar reflection + depth refraction + 3D seabed
    const placeholderData = new Uint8Array([255, 255, 255, 255])
    this.placeholderSdfTexture = new THREE.DataTexture(
      placeholderData,
      1,
      1,
      THREE.RGBAFormat,
    )
    this.placeholderSdfTexture.needsUpdate = true
    const placeholderRefData = new Uint8Array([0, 0, 0, 0])
    this.placeholderReflectionTexture = new THREE.DataTexture(
      placeholderRefData,
      1,
      1,
      THREE.RGBAFormat,
    )
    this.placeholderReflectionTexture.needsUpdate = true
    const placeholderRefractColorData = new Uint8Array([7, 78, 118, 255])
    this.placeholderRefractionColorTexture = new THREE.DataTexture(
      placeholderRefractColorData,
      1,
      1,
      THREE.RGBAFormat,
    )
    this.placeholderRefractionColorTexture.needsUpdate = true
    const placeholderRefractDepthData = new Uint8Array([255, 255, 255, 255])
    this.placeholderRefractionDepthTexture = new THREE.DataTexture(
      placeholderRefractDepthData,
      1,
      1,
      THREE.RGBAFormat,
    )
    this.placeholderRefractionDepthTexture.needsUpdate = true

    const canSampleVertexTextures =
      this.renderer.capabilities.maxVertexTextures > 0

    const customSeabedUniforms = {
      uCoastSignedDistanceField: { value: this.placeholderSdfTexture },
      uWaterDetailMap: { value: this.waterDetailTexture },
      uWorldHalfExtent: { value: 22.0 },
      uMaxDistanceWorld: { value: 9.0 },
      uFineMinWorld: { value: -1.5 },
      uFineMaxWorld: { value: 3.0 },
      uTime: { value: 0 },
      uBuildTime: { value: 0 },
      uStyleMode: { value: 0 },
      uTwilightAmount: { value: this.currentPreset.twilightAmount },
      uUseVertexSignedDistanceField: {
        value: canSampleVertexTextures ? 1.0 : 0.0,
      },
      uSunDirection: { value: this.currentPreset.sunDirection.clone() },
      uSunColor: { value: this.currentPreset.sunColor.clone() },
      uHemiSky: { value: this.currentPreset.hemiSky.clone() },
      uHemiGround: { value: this.currentPreset.hemiGround.clone() },
    }
    this.seabedMaterial = new THREE.ShaderMaterial({
      vertexShader: SEABED_VERTEX_SHADER,
      fragmentShader: SEABED_FRAGMENT_SHADER,
      lights: true,
      toneMapped: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.lights,
        customSeabedUniforms,
      ]),
    })
    this.seabedMaterial.uniforms.uBuildTime = this.sharedUniforms.uBuildTime
    this.seabedMesh = new THREE.Mesh(
      createRadialWaterGeometry(WATER_RADIUS, 96, 72, 42),
      this.seabedMaterial,
    )
    this.seabedMesh.receiveShadow = true
    this.seabedMesh.visible = false
    this.seabedMesh.position.set(0, 0, 0)
    this.scene.add(this.seabedMesh)

    this.propUniforms = {
      uBuildTime: this.sharedUniforms.uBuildTime,
      uTime: this.sharedUniforms.uTime,
      uSunDirection: { value: this.currentPreset.sunDirection.clone() },
      uSunColor: { value: this.currentPreset.sunColor.clone() },
      uWaterDetailMap: { value: this.waterDetailTexture },
      uTwilightAmount: this.sharedUniforms.uTwilightAmount,
      uStyleMode: this.sharedUniforms.uStyleMode,
    }

    const customWaterUniforms = {
      uCoastSignedDistanceField: { value: this.placeholderSdfTexture },
      uReflectionMap: { value: this.placeholderReflectionTexture },
      uRefractionMap: { value: this.placeholderRefractionColorTexture },
      uRefractionDepth: { value: this.placeholderRefractionDepthTexture },
      uCameraNear: { value: this.camera.near },
      uCameraFar: { value: this.camera.far },
      uUseDepthRefraction: { value: 0.0 },
      uWaterFogStart: { value: 55.0 },
      uWaterDetailMap: { value: this.waterDetailTexture },
      uReflectionMatrix: { value: this.reflectionTextureMatrix.clone() },
      uWorldHalfExtent: { value: 22.0 },
      uMaxDistanceWorld: { value: 9.0 },
      uFineMinWorld: { value: -1.5 },
      uFineMaxWorld: { value: 3.0 },
      uTime: { value: 0 },
      uBuildTime: { value: 0 },
      uStyleMode: { value: 0 },
      uTwilightAmount: { value: this.currentPreset.twilightAmount },
      uIslandCenter: { value: new THREE.Vector2(0, 0) },
      uWaterShallow: { value: this.currentPreset.waterShallow.clone() },
      uWaterDeep: { value: this.currentPreset.waterDeep.clone() },
      uFoamColor: { value: this.currentPreset.foamColor.clone() },
      uSkyZenith: { value: this.currentPreset.skyZenith.clone() },
      uSkyMid: { value: this.currentPreset.skyMid.clone() },
      uSkyHorizon: { value: this.currentPreset.skyHorizon.clone() },
      uHorizonColor: { value: this.currentPreset.skyHorizon.clone() },
      uSunDirection: { value: this.currentPreset.sunDirection.clone() },
      uSunColor: { value: this.currentPreset.sunColor.clone() },
      uSunDiscColor: { value: this.currentPreset.sunDiscColor.clone() },
      uFogDensity: { value: this.currentPreset.fogDensity },
      uBoatWakeCount: { value: 0 },
      uBoatWakes: { value: this.boatWakeUniforms },
      uBoatWakeRevealDelays: { value: this.boatWakeRevealDelays },
    }
    this.waterMaterial = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      lights: true,
      toneMapped: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.lights,
        customWaterUniforms,
      ]),
    })
    // Share the live uniform object after UniformsUtils.merge (which clones entries)
    this.waterMaterial.uniforms.uBuildTime = this.sharedUniforms.uBuildTime
    this.waterMesh = new THREE.Mesh(
      createRadialWaterGeometry(WATER_RADIUS, 72, 56, 40),
      this.waterMaterial,
    )
    this.waterMesh.receiveShadow = true
    this.waterMesh.position.set(0, 0, 0)
    this.scene.add(this.waterMesh)

    this.instancePrototypes = createInstancePrototypeRegistry()

    this.scene.add(this.townGroup)
    this.scene.add(this.ambientGroup)

    this.initPlanarReflection(width, height)
    this.initUnderwaterRefraction(width, height)
    this.initContactAo(width, height)
    this.initPopInEffectPools()
    this.initSeagulls()

    // Bind events
    this.renderer.domElement.addEventListener(
      "pointerdown",
      this.handlePointerDown,
    )
    this.renderer.domElement.addEventListener(
      "pointermove",
      this.handlePointerMove,
    )
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp)
    this.renderer.domElement.addEventListener(
      "pointerleave",
      this.handlePointerLeave,
    )
    this.renderer.domElement.addEventListener(
      "webglcontextlost",
      this.handleContextLost,
    )
    this.renderer.domElement.addEventListener(
      "webglcontextrestored",
      this.handleContextRestored,
    )

    this.resizeObserver = new ResizeObserver(this.handleResize)
    this.resizeObserver.observe(this.container)

    this.lastTimestamp = performance.now()
    this.animationFrameId = requestAnimationFrame(this.tick)
  }

  private clonePreset(preset: LightingPreset): LightingPreset {
    return {
      sunDirection: preset.sunDirection.clone(),
      sunColor: preset.sunColor.clone(),
      sunIntensity: preset.sunIntensity,
      skyZenith: preset.skyZenith.clone(),
      skyMid: preset.skyMid.clone(),
      skyHorizon: preset.skyHorizon.clone(),
      hemiSky: preset.hemiSky.clone(),
      hemiGround: preset.hemiGround.clone(),
      hemiIntensity: preset.hemiIntensity,
      fillColor: preset.fillColor.clone(),
      fillIntensity: preset.fillIntensity,
      waterShallow: preset.waterShallow.clone(),
      waterDeep: preset.waterDeep.clone(),
      foamColor: preset.foamColor.clone(),
      sunDiscColor: preset.sunDiscColor.clone(),
      fogDensity: preset.fogDensity,
      twilightAmount: preset.twilightAmount,
      exposure: preset.exposure,
    }
  }

  private initPlanarReflection(width: number, height: number) {
    try {
      const pixelRatio = this.renderer.getPixelRatio()
      const targetWidth = Math.max(1, Math.floor(width * pixelRatio * 0.5))
      const targetHeight = Math.max(1, Math.floor(height * pixelRatio * 0.5))
      this.reflectionRenderTarget = new THREE.WebGLRenderTarget(
        targetWidth,
        targetHeight,
        {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: true,
          stencilBuffer: false,
          samples: 0,
        },
      )
      this.waterMaterial.uniforms.uReflectionMap.value =
        this.reflectionRenderTarget.texture
    } catch {
      this.reflectionRenderTarget = null
      this.waterMaterial.uniforms.uReflectionMap.value =
        this.placeholderReflectionTexture
    }
  }

  private initUnderwaterRefraction(width: number, height: number) {
    try {
      if (!this.renderer.capabilities.isWebGL2) {
        this.refractionRenderTarget = null
        this.waterMaterial.uniforms.uUseDepthRefraction.value = 0.0
        return
      }
      const pixelRatio = this.renderer.getPixelRatio()
      const targetWidth = Math.max(1, Math.floor(width * pixelRatio))
      const targetHeight = Math.max(1, Math.floor(height * pixelRatio))

      const depthTexture = new THREE.DepthTexture(targetWidth, targetHeight)
      depthTexture.type = THREE.UnsignedIntType
      depthTexture.format = THREE.DepthFormat
      depthTexture.minFilter = THREE.NearestFilter
      depthTexture.magFilter = THREE.NearestFilter

      this.refractionRenderTarget = new THREE.WebGLRenderTarget(
        targetWidth,
        targetHeight,
        {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: true,
          stencilBuffer: false,
          depthTexture,
          samples: 0,
        },
      )
      this.waterMaterial.uniforms.uRefractionMap.value =
        this.refractionRenderTarget.texture
      this.waterMaterial.uniforms.uRefractionDepth.value = depthTexture
      this.waterMaterial.uniforms.uUseDepthRefraction.value = 1.0
    } catch {
      this.refractionRenderTarget = null
      this.waterMaterial.uniforms.uRefractionMap.value =
        this.placeholderRefractionColorTexture
      this.waterMaterial.uniforms.uRefractionDepth.value =
        this.placeholderRefractionDepthTexture
      this.waterMaterial.uniforms.uUseDepthRefraction.value = 0.0
    }
  }

  private initContactAo(width: number, height: number) {
    try {
      const capabilities = this.renderer.capabilities
      if (!capabilities.isWebGL2) {
        this.useContactAo = false
        return
      }
      const pixelRatio = this.renderer.getPixelRatio()
      const targetWidth = Math.max(1, Math.floor(width * pixelRatio))
      const targetHeight = Math.max(1, Math.floor(height * pixelRatio))

      const depthTexture = new THREE.DepthTexture(targetWidth, targetHeight)
      depthTexture.type = THREE.UnsignedIntType
      depthTexture.format = THREE.DepthFormat
      depthTexture.minFilter = THREE.NearestFilter
      depthTexture.magFilter = THREE.NearestFilter

      this.sceneRenderTarget = new THREE.WebGLRenderTarget(
        targetWidth,
        targetHeight,
        {
          type: THREE.HalfFloatType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthTexture,
          samples: 0,
        },
      )

      this.aoMaterial = new THREE.ShaderMaterial({
        vertexShader: CONTACT_AO_VERTEX_SHADER,
        fragmentShader: CONTACT_AO_FRAGMENT_SHADER,
        depthWrite: false,
        depthTest: false,
        toneMapped: true,
        uniforms: {
          tDiffuse: { value: this.sceneRenderTarget.texture },
          tDepth: { value: depthTexture },
          uResolution: { value: new THREE.Vector2(targetWidth, targetHeight) },
          uCameraNear: { value: this.camera.near },
          uCameraFar: { value: this.camera.far },
          uStrength: { value: 0.44 },
        },
      })

      this.aoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
      this.aoScene = new THREE.Scene()
      const quad = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        this.aoMaterial,
      )
      this.aoScene.add(quad)
      this.useContactAo = true
    } catch {
      this.useContactAo = false
    }
  }

  private initPopInEffectPools() {
    // Thin, smoothly fading white pop-in water ripple rings
    const rippleGeometry = new THREE.RingGeometry(0.8, 0.87, 28)
    rippleGeometry.rotateX(-Math.PI * 0.5)
    const rippleAlphas = new Float32Array(42)
    this.rippleAlphaAttribute = new THREE.InstancedBufferAttribute(
      rippleAlphas,
      1,
    )
    rippleGeometry.setAttribute("aAlpha", this.rippleAlphaAttribute)
    this.rippleMaterial = new THREE.ShaderMaterial({
      vertexShader: FADING_RIPPLE_VERTEX_SHADER,
      fragmentShader: FADING_RIPPLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      toneMapped: true,
      uniforms: {
        uColor: { value: this.currentPreset.foamColor.clone() },
      },
    })
    this.rippleMesh = new THREE.InstancedMesh(
      rippleGeometry,
      this.rippleMaterial,
      42,
    )
    this.rippleMesh.frustumCulled = false
    this.rippleEvents = Array.from({ length: 42 }, () => ({
      x: 0,
      z: 0,
      startTime: -10,
      maxRadius: 1.5,
    }))
    this.ambientGroup.add(this.rippleMesh)

    // Stylized cream placement cloud poofs
    const poofGeometry = new THREE.IcosahedronGeometry(0.24, 1)
    const poofMaterial = new THREE.MeshStandardMaterial({
      color: "#fff8ee",
      roughness: 0.96,
      metalness: 0,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
    this.poofMesh = new THREE.InstancedMesh(poofGeometry, poofMaterial, 96)
    this.poofMesh.frustumCulled = false
    this.poofBursts = Array.from({ length: 96 }, () => ({
      x: 0,
      y: -10,
      z: 0,
      dirX: 0,
      dirY: 1,
      dirZ: 0,
      startTime: -10,
      scale: 0,
    }))
    this.ambientGroup.add(this.poofMesh)
  }

  private initSeagulls() {
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: "#f7f4ee",
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide,
    })
    this.seagullBodyMaterial = bodyMaterial
    // Slender swept-back tapered low-poly gull wing blade
    const wingGeometry = new THREE.BufferGeometry()
    wingGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          0, 0, -0.075, 0.26, 0.02, -0.015, 0, 0, 0.065, 0.26, 0.02, -0.015,
          0.52, -0.01, 0.14, 0, 0, 0.065,
        ],
        3,
      ),
    )
    wingGeometry.computeVertexNormals()
    const bodyGeometry = new THREE.ConeGeometry(0.052, 0.28, 5)
    bodyGeometry.rotateX(Math.PI * 0.5)

    for (let index = 0; index < 7; index++) {
      const group = new THREE.Group()
      group.scale.setScalar(0.78)
      const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
      group.add(body)

      const rightWing = new THREE.Mesh(wingGeometry, bodyMaterial)
      group.add(rightWing)

      const leftWing = new THREE.Mesh(wingGeometry, bodyMaterial)
      leftWing.rotation.y = Math.PI
      group.add(leftWing)

      this.ambientGroup.add(group)
      this.seagulls.push({
        group,
        leftWing,
        rightWing,
        baseOrbitRadius: 5.5 + (index % 4) * 2.8,
        height: 6.4 + (index % 3) * 1.45,
        speed: 0.22 + (index % 3) * 0.05,
        angleOffset: (index / 7) * Math.PI * 2,
        flapSpeed: 5.2 + (index % 4) * 0.8,
        direction: index % 2 === 0 ? 1 : -1,
      })
    }
  }

  setMuted(muted: boolean) {
    this.audio.setMuted(muted)
  }

  private resolveCyclePreset(name: CyclePresetName): LightingPreset {
    if (name === "dawn") return DAWN_PRESET
    return LIGHTING_PRESETS[name]
  }

  private sampleCyclePreset(progress: number, output: LightingPreset) {
    const wrapped = ((progress % 1) + 1) % 1
    let startStop = CYCLE_STOPS[CYCLE_STOPS.length - 1]
    let endStop = CYCLE_STOPS[0]
    let span = 1 - startStop.progress + endStop.progress
    let offset =
      wrapped >= startStop.progress
        ? wrapped - startStop.progress
        : 1 - startStop.progress + wrapped

    for (let index = 0; index < CYCLE_STOPS.length - 1; index++) {
      const current = CYCLE_STOPS[index]
      const next = CYCLE_STOPS[index + 1]
      if (wrapped >= current.progress && wrapped < next.progress) {
        startStop = current
        endStop = next
        span = next.progress - current.progress
        offset = wrapped - current.progress
        break
      }
    }

    const rawFraction = span > 0 ? Math.max(0, Math.min(1, offset / span)) : 0
    const smoothFraction = rawFraction * rawFraction * (3 - 2 * rawFraction)
    const first = this.resolveCyclePreset(startStop.name)
    const second = this.resolveCyclePreset(endStop.name)

    output.sunDirection
      .copy(first.sunDirection)
      .lerp(second.sunDirection, smoothFraction)
      .normalize()
    output.sunColor.copy(first.sunColor).lerp(second.sunColor, smoothFraction)
    output.sunIntensity =
      first.sunIntensity
      + (second.sunIntensity - first.sunIntensity) * smoothFraction
    output.skyZenith
      .copy(first.skyZenith)
      .lerp(second.skyZenith, smoothFraction)
    output.skyMid.copy(first.skyMid).lerp(second.skyMid, smoothFraction)
    output.skyHorizon
      .copy(first.skyHorizon)
      .lerp(second.skyHorizon, smoothFraction)
    output.hemiSky.copy(first.hemiSky).lerp(second.hemiSky, smoothFraction)
    output.hemiGround
      .copy(first.hemiGround)
      .lerp(second.hemiGround, smoothFraction)
    output.hemiIntensity =
      first.hemiIntensity
      + (second.hemiIntensity - first.hemiIntensity) * smoothFraction
    output.fillColor
      .copy(first.fillColor)
      .lerp(second.fillColor, smoothFraction)
    output.fillIntensity =
      first.fillIntensity
      + (second.fillIntensity - first.fillIntensity) * smoothFraction
    output.waterShallow
      .copy(first.waterShallow)
      .lerp(second.waterShallow, smoothFraction)
    output.waterDeep
      .copy(first.waterDeep)
      .lerp(second.waterDeep, smoothFraction)
    output.foamColor
      .copy(first.foamColor)
      .lerp(second.foamColor, smoothFraction)
    output.sunDiscColor
      .copy(first.sunDiscColor)
      .lerp(second.sunDiscColor, smoothFraction)
    output.fogDensity =
      first.fogDensity + (second.fogDensity - first.fogDensity) * smoothFraction
    output.twilightAmount =
      first.twilightAmount
      + (second.twilightAmount - first.twilightAmount) * smoothFraction
    output.exposure =
      first.exposure + (second.exposure - first.exposure) * smoothFraction

    // Keep activeTimeOfDay accurate to the nearest canonical preset
    if (wrapped >= 0.44 && wrapped < 0.72) {
      this.activeTimeOfDay = "twilight"
    } else if (wrapped >= 0.16 && wrapped < 0.44) {
      this.activeTimeOfDay = "golden-hour"
    } else {
      this.activeTimeOfDay = "morning"
    }
  }

  private syncDarkThemeCallback() {
    const nextDark = this.lastReportedDarkTheme
      ? this.currentPreset.twilightAmount > 0.56
      : this.currentPreset.twilightAmount >= 0.68
    if (nextDark !== this.lastReportedDarkTheme) {
      this.lastReportedDarkTheme = nextDark
      this.onDarkThemeChange?.(nextDark)
    }
  }

  setStaticTimeOfDay(preset?: TimeOfDayPreset) {
    this.staticTimeOfDay = preset
    if (preset) {
      this.activeTimeOfDay = preset
      this.cycleProgress = INITIAL_CYCLE_PROGRESS[preset]
      this.targetPreset = LIGHTING_PRESETS[preset]
      this.currentPreset = this.clonePreset(this.targetPreset)
      this.applyLightingToScene()
      this.syncDarkThemeCallback()
    }
  }

  setTimeOfDay(preset: TimeOfDayPreset, instant = false) {
    this.activeTimeOfDay = preset
    this.cycleProgress = INITIAL_CYCLE_PROGRESS[preset]
    this.targetPreset = LIGHTING_PRESETS[preset]
    if (instant) {
      this.currentPreset = this.clonePreset(this.targetPreset)
      this.applyLightingToScene()
      this.syncDarkThemeCallback()
    }
  }

  setCameraPose(
    position: [number, number, number],
    target: [number, number, number],
  ) {
    this.camera.position.set(position[0], position[1], position[2])
    this.controls.target.set(target[0], target[1], target[2])
    this.controls.update()
  }

  replayBuildAnimation() {
    this.sharedUniforms.uBuildTime.value = 0
    this.revealedCells.fill(0)
    for (const event of this.rippleEvents) event.startTime = -10
    for (const burst of this.poofBursts) burst.startTime = -10
  }

  private applyStyleMaterials(buildingStyle: TownBuildingStyle) {
    const applyBump = (
      material: THREE.MeshStandardMaterial,
      bumpMap: THREE.Texture,
      bumpScale: number,
      roughness: number,
      metalness: number,
    ) => {
      const changedMap = material.bumpMap !== bumpMap
      material.bumpMap = bumpMap
      material.bumpScale = bumpScale
      material.roughness = roughness
      material.metalness = metalness
      if (changedMap) {
        material.needsUpdate = true
      }
    }

    match(buildingStyle)
      .with("coastal", () => {
        applyBump(this.materials.stucco, this.stuccoBump, 0.025, 0.91, 0.0)
        applyBump(this.materials.roof, this.roofBump, 0.045, 0.78, 0.02)
        applyBump(this.materials.stone, this.limestoneBump, 0.04, 0.9, 0.0)
        this.materials.trim.roughness = 0.72
        this.materials.trim.metalness = 0.08
      })
      .with("kyoto", () => {
        applyBump(this.materials.stucco, this.stuccoBump, 0.022, 0.92, 0.0)
        applyBump(this.materials.roof, this.roofBump, 0.05, 0.72, 0.06)
        applyBump(this.materials.stone, this.limestoneBump, 0.042, 0.92, 0.0)
        this.materials.trim.roughness = 0.78
        this.materials.trim.metalness = 0.04
      })
      .with("neo-harbor", () => {
        applyBump(this.materials.stucco, this.panelBump, 0.035, 0.62, 0.24)
        applyBump(this.materials.roof, this.panelBump, 0.03, 0.48, 0.42)
        applyBump(this.materials.stone, this.panelBump, 0.03, 0.76, 0.18)
        this.materials.trim.roughness = 0.42
        this.materials.trim.metalness = 0.55
      })
      .exhaustive()

    if (this.seagullBodyMaterial) {
      this.seagullBodyMaterial.color.set(
        match(buildingStyle)
          .with("coastal", () => "#f7f4ee")
          .with("kyoto", () => "#f7f0e6")
          .with("neo-harbor", () => "#253042")
          .exhaustive(),
      )
    }
  }

  private clearActiveTownMeshes() {
    for (const geometry of this.activeTownGeometries) {
      geometry.dispose()
    }
    this.activeTownGeometries = []
    this.townGroup.clear()
    this.pickingGrid = null
    this.currentChimneyOutlets = []
    this.lastHoveredCellIndex = -1
    this.sharedUniforms.uHoverCellIndex.value = -1

    if (this.sdfData) {
      this.sdfData.texture.dispose()
      this.sdfData = null
    }

    for (const entry of this.boatGroups) {
      entry.group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose()
        }
      })
      this.ambientGroup.remove(entry.group)
    }
    this.boatGroups = []

    if (this.weathervanePrimaryMesh) {
      this.weathervanePrimaryMesh.geometry.dispose()
      this.ambientGroup.remove(this.weathervanePrimaryMesh)
      this.weathervanePrimaryMesh = null
    }
    if (this.weathervaneAccentMesh) {
      this.weathervaneAccentMesh.geometry.dispose()
      this.ambientGroup.remove(this.weathervaneAccentMesh)
      this.weathervaneAccentMesh = null
    }
    for (const material of this.weathervaneMaterials) {
      material.dispose()
    }
    this.weathervaneMaterials = []
    this.weathervaneAnchors = []

    if (this.smokeMesh) {
      this.smokeMesh.geometry.dispose()
      this.ambientGroup.remove(this.smokeMesh)
      this.smokeMesh = null
    }
    if (this.smokeMaterial) {
      this.smokeMaterial.dispose()
      this.smokeMaterial = null
    }
    this.smokeAlphaAttribute = null

    if (this.submergedBouldersMesh) {
      this.submergedBouldersMesh.geometry.dispose()
      this.ambientGroup.remove(this.submergedBouldersMesh)
      this.submergedBouldersMesh = null
    }
    if (this.emergingBouldersMesh) {
      this.emergingBouldersMesh.geometry.dispose()
      this.ambientGroup.remove(this.emergingBouldersMesh)
      this.emergingBouldersMesh = null
    }
    if (this.submergedFloraMesh) {
      this.submergedFloraMesh.geometry.dispose()
      this.ambientGroup.remove(this.submergedFloraMesh)
      this.submergedFloraMesh = null
    }
    for (const material of this.propMaterials) {
      material.dispose()
    }
    this.propMaterials = []
  }

  private populateSeabedProps(
    model: TownModel,
    packedSignedDistanceField: PackedTownBuildResult["coastlineSignedDistanceField"],
  ) {
    if (!this.propUniforms) return
    const {
      rgba,
      resolution,
      worldHalfExtent,
      maxDistanceWorld,
      fineMinWorld,
      fineMaxWorld,
    } = packedSignedDistanceField

    const seed =
      (Math.imul(model.cells.length, 73856093)
        ^ Math.imul(model.totalContributions, 19349663)
        ^ Math.imul(model.years[0] ?? 0, 83492791))
      >>> 0
    const random = createSeededRandom(seed)
    const isNearObstacle = (
      x: number,
      z: number,
      boatClearance: number,
      bridgeClearance: number,
    ): boolean => {
      for (const boat of model.boats) {
        if (
          Math.hypot(x - boat.position.x, z - boat.position.z) < boatClearance
        ) {
          return true
        }
      }
      for (const bridge of model.bridges) {
        if (
          Math.hypot(x - bridge.quad.center.x, z - bridge.quad.center.z)
          < bridgeClearance
        ) {
          return true
        }
      }
      return false
    }

    const span = Math.max(12, worldHalfExtent * 2 - 5)
    const minCoord = -worldHalfExtent + 2.5
    const maxCoord = worldHalfExtent - 2.5

    type PropCandidate = {
      x: number
      z: number
      shoreDistance: number
      seabedY: number
      revealDelay: number
    }

    const shuffle = <T>(items: T[]) => {
      for (let index = items.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(random() * (index + 1))
        const temp = items[index]
        items[index] = items[swapIndex]
        items[swapIndex] = temp
      }
    }

    // Gather boulder candidates
    const boulderCandidates: PropCandidate[] = []
    const boulderSpacing = Math.max(2.1, span / 20)
    for (let z = minCoord; z <= maxCoord; z += boulderSpacing) {
      for (let x = minCoord; x <= maxCoord; x += boulderSpacing) {
        const px = x + (random() - 0.5) * boulderSpacing * 0.85
        const pz = z + (random() - 0.5) * boulderSpacing * 0.85
        const { signedDistance, revealOrder } =
          sampleCoastlineSignedDistanceFieldCpu(
            rgba,
            resolution,
            worldHalfExtent,
            maxDistanceWorld,
            fineMinWorld,
            fineMaxWorld,
            px,
            pz,
          )
        const seawallOffset = model.buildingStyle === "neo-harbor" ? 0.02 : 0.04
        const shoreDistance = signedDistance - seawallOffset
        if (shoreDistance < 0.85 || shoreDistance > 8.2) continue
        if (isNearObstacle(px, pz, 1.5, 1.6)) continue
        const seabedY = -evaluateSeabedDepth(shoreDistance, px, pz, 1.0)
        boulderCandidates.push({
          x: px,
          z: pz,
          shoreDistance,
          seabedY,
          revealDelay: revealOrder * REVEAL_WAVE_SECONDS,
        })
      }
    }
    shuffle(boulderCandidates)

    const maxEmergingBoulders =
      model.buildingStyle === "neo-harbor"
        ? 0
        : Math.min(11, Math.max(5, Math.round(model.boundsRadius * 0.38)))
    const maxSubmergedBoulders = Math.min(
      64,
      Math.max(24, Math.round(model.boundsRadius * 2.1)),
    )

    const emergingPlacements: {
      matrix: THREE.Matrix4
      color: THREE.Color
      revealDelay: number
    }[] = []
    const submergedPlacements: {
      matrix: THREE.Matrix4
      color: THREE.Color
      revealDelay: number
    }[] = []

    const emergingColors = match(model.buildingStyle)
      .with("coastal", () => [
        new THREE.Color("#6d6b63"),
        new THREE.Color("#5d5c58"),
        new THREE.Color("#787266"),
        new THREE.Color("#4f5456"),
      ])
      .with("kyoto", () => [
        new THREE.Color("#585a56"),
        new THREE.Color("#4b4f4d"),
        new THREE.Color("#64625c"),
      ])
      .with("neo-harbor", () => [new THREE.Color("#2a3340")])
      .exhaustive()

    const submergedColors = match(model.buildingStyle)
      .with("coastal", () => [
        new THREE.Color("#4b5358"),
        new THREE.Color("#5a5850"),
        new THREE.Color("#3e484c"),
        new THREE.Color("#666157"),
      ])
      .with("kyoto", () => [
        new THREE.Color("#464b48"),
        new THREE.Color("#3d4341"),
        new THREE.Color("#51524c"),
      ])
      .with("neo-harbor", () => [
        new THREE.Color("#262f3b"),
        new THREE.Color("#303a47"),
      ])
      .exhaustive()

    for (const candidate of boulderCandidates) {
      if (
        emergingPlacements.length < maxEmergingBoulders
        && candidate.shoreDistance >= 1.55
        && candidate.shoreDistance <= 4.4
        && candidate.seabedY <= -0.35
      ) {
        const targetTopY = 0.08 + random() * 0.14
        const scaleY = Math.max(
          0.45,
          Math.min(1.22, (targetTopY - (candidate.seabedY - 0.18)) / 0.84),
        )
        const scaleXZ = Math.max(
          0.48,
          Math.min(1.18, scaleY * (0.76 + random() * 0.36)),
        )
        const centerY = targetTopY - 0.52 * scaleY
        this.tempPosition.set(candidate.x, centerY, candidate.z)
        this.tempEuler.set(
          (random() - 0.5) * 0.18,
          random() * Math.PI * 2,
          (random() - 0.5) * 0.18,
        )
        this.tempScale.set(
          scaleXZ * (0.85 + random() * 0.3),
          scaleY,
          scaleXZ * (0.85 + random() * 0.3),
        )
        const matrix = new THREE.Matrix4().compose(
          this.tempPosition,
          this.tempQuaternion.setFromEuler(this.tempEuler),
          this.tempScale,
        )
        emergingPlacements.push({
          matrix,
          color:
            emergingColors[Math.floor(random() * emergingColors.length)].clone(),
          revealDelay: candidate.revealDelay,
        })
        continue
      }

      if (submergedPlacements.length < maxSubmergedBoulders) {
        if (candidate.seabedY >= -0.26) continue
        const maxScaleY = Math.max(0.28, (-0.12 - candidate.seabedY) / 0.62)
        const scaleY = Math.min(maxScaleY, 0.38 + random() * 0.72)
        const scaleXZ = scaleY * (0.9 + random() * 0.65)
        const centerY = candidate.seabedY + scaleY * 0.12
        if (centerY + scaleY * 0.44 > -0.12) continue
        this.tempPosition.set(candidate.x, centerY, candidate.z)
        this.tempEuler.set(
          (random() - 0.5) * 0.25,
          random() * Math.PI * 2,
          (random() - 0.5) * 0.25,
        )
        this.tempScale.set(
          scaleXZ * (0.85 + random() * 0.35),
          scaleY,
          scaleXZ * (0.85 + random() * 0.35),
        )
        const matrix = new THREE.Matrix4().compose(
          this.tempPosition,
          this.tempQuaternion.setFromEuler(this.tempEuler),
          this.tempScale,
        )
        submergedPlacements.push({
          matrix,
          color:
            submergedColors[
              Math.floor(random() * submergedColors.length)
            ].clone(),
          revealDelay: candidate.revealDelay,
        })
      }
    }

    if (submergedPlacements.length > 0) {
      const geometry = createCoastalBoulderGeometry(1013)
      const delays = new Float32Array(submergedPlacements.length)
      const material = new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.92,
        metalness: 0.0,
        bumpMap: this.limestoneBump,
        bumpScale: 0.045,
      })
      attachPropRevealAndCaustics(material, this.propUniforms, {
        cacheKey: "gitropolis-submerged-boulder-v1",
        wetBaseDarkening: false,
        submergedCaustics: true,
        sway: false,
      })
      this.propMaterials.push(material)
      const mesh = new THREE.InstancedMesh(
        geometry,
        material,
        submergedPlacements.length,
      )
      for (let index = 0; index < submergedPlacements.length; index++) {
        mesh.setMatrixAt(index, submergedPlacements[index].matrix)
        mesh.setColorAt(index, submergedPlacements[index].color)
        delays[index] = submergedPlacements[index].revealDelay
      }
      geometry.setAttribute(
        "aRevealDelay",
        new THREE.InstancedBufferAttribute(delays, 1),
      )
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.receiveShadow = true
      mesh.castShadow = false
      mesh.frustumCulled = false
      mesh.visible = false
      this.submergedBouldersMesh = mesh
      this.ambientGroup.add(mesh)
    }

    if (emergingPlacements.length > 0) {
      const geometry = createCoastalBoulderGeometry(2027)
      const delays = new Float32Array(emergingPlacements.length)
      const material = new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.88,
        metalness: 0.02,
        bumpMap: this.limestoneBump,
        bumpScale: 0.05,
      })
      attachPropRevealAndCaustics(material, this.propUniforms, {
        cacheKey: "gitropolis-emerging-boulder-v1",
        wetBaseDarkening: true,
        submergedCaustics: true,
        sway: false,
      })
      this.propMaterials.push(material)
      const mesh = new THREE.InstancedMesh(
        geometry,
        material,
        emergingPlacements.length,
      )
      for (let index = 0; index < emergingPlacements.length; index++) {
        mesh.setMatrixAt(index, emergingPlacements[index].matrix)
        mesh.setColorAt(index, emergingPlacements[index].color)
        delays[index] = emergingPlacements[index].revealDelay
      }
      geometry.setAttribute(
        "aRevealDelay",
        new THREE.InstancedBufferAttribute(delays, 1),
      )
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      this.emergingBouldersMesh = mesh
      this.ambientGroup.add(mesh)
    }

    // Gather submerged flora / moss / coral-pebble / rubble clusters
    const floraCandidates: PropCandidate[] = []
    const floraSpacing = Math.max(1.05, span / 34)
    for (let z = minCoord; z <= maxCoord; z += floraSpacing) {
      for (let x = minCoord; x <= maxCoord; x += floraSpacing) {
        const px = x + (random() - 0.5) * floraSpacing * 0.9
        const pz = z + (random() - 0.5) * floraSpacing * 0.9
        const { signedDistance, revealOrder } =
          sampleCoastlineSignedDistanceFieldCpu(
            rgba,
            resolution,
            worldHalfExtent,
            maxDistanceWorld,
            fineMinWorld,
            fineMaxWorld,
            px,
            pz,
          )
        const seawallOffset = model.buildingStyle === "neo-harbor" ? 0.02 : 0.04
        const shoreDistance = signedDistance - seawallOffset
        if (shoreDistance < 0.65 || shoreDistance > 8.2) continue
        if (isNearObstacle(px, pz, 1.5, 1.6)) continue
        const seabedY = -evaluateSeabedDepth(shoreDistance, px, pz, 1.0)
        if (seabedY >= -0.26) continue
        floraCandidates.push({
          x: px,
          z: pz,
          shoreDistance,
          seabedY,
          revealDelay: revealOrder * REVEAL_WAVE_SECONDS,
        })
      }
    }
    shuffle(floraCandidates)

    const maxFlora =
      model.buildingStyle === "neo-harbor"
        ? Math.min(90, Math.max(40, Math.round(model.boundsRadius * 2.8)))
        : Math.min(420, Math.max(200, Math.round(model.boundsRadius * 14)))

    const coastalKelpColors = [
      new THREE.Color("#2c5b3d"),
      new THREE.Color("#3d6f44"),
      new THREE.Color("#4c7a49"),
      new THREE.Color("#234b39"),
    ]
    const coastalStoneColors = [
      new THREE.Color("#364044"),
      new THREE.Color("#4a4b44"),
    ]
    const coastalCoralColors = [
      new THREE.Color("#c2694d"),
      new THREE.Color("#cf8456"),
      new THREE.Color("#d89d6b"),
    ]
    const kyotoCobbleColors = [
      new THREE.Color("#444946"),
      new THREE.Color("#535650"),
      new THREE.Color("#3a3f3c"),
    ]
    const kyotoMossColors = [
      new THREE.Color("#315b42"),
      new THREE.Color("#3e6d4a"),
    ]
    const neoRubbleColors = [
      new THREE.Color("#222a35"),
      new THREE.Color("#2c3542"),
    ]

    const floraPlacements: {
      matrix: THREE.Matrix4
      color: THREE.Color
      revealDelay: number
    }[] = []
    for (const candidate of floraCandidates) {
      if (floraPlacements.length >= maxFlora) break
      const scaleXZ = 0.95 + random() * 1.45
      const maxScaleY = Math.max(0.4, (-0.14 - candidate.seabedY) / 0.14)
      const scaleY = Math.min(maxScaleY, 0.85 + random() * 1.25)
      const centerY = candidate.seabedY - 0.015
      if (centerY + 0.14 * scaleY > -0.14) continue

      const colorRoll = random()
      const color = match(model.buildingStyle)
        .with("coastal", () => {
          if (colorRoll < 0.6) {
            return coastalKelpColors[
              Math.floor(random() * coastalKelpColors.length)
            ].clone()
          }
          if (colorRoll < 0.82) {
            return coastalStoneColors[
              Math.floor(random() * coastalStoneColors.length)
            ].clone()
          }
          return coastalCoralColors[
            Math.floor(random() * coastalCoralColors.length)
          ].clone()
        })
        .with("kyoto", () =>
          colorRoll < 0.68
            ? kyotoCobbleColors[
                Math.floor(random() * kyotoCobbleColors.length)
              ].clone()
            : kyotoMossColors[
                Math.floor(random() * kyotoMossColors.length)
              ].clone(),
        )
        .with("neo-harbor", () =>
          neoRubbleColors[
            Math.floor(random() * neoRubbleColors.length)
          ].clone(),
        )
        .exhaustive()

      this.tempPosition.set(candidate.x, centerY, candidate.z)
      this.tempEuler.set(0, random() * Math.PI * 2, 0)
      this.tempScale.set(scaleXZ, scaleY, scaleXZ * (0.85 + random() * 0.3))
      floraPlacements.push({
        matrix: new THREE.Matrix4().compose(
          this.tempPosition,
          this.tempQuaternion.setFromEuler(this.tempEuler),
          this.tempScale,
        ),
        color,
        revealDelay: candidate.revealDelay,
      })
    }

    if (floraPlacements.length > 0) {
      const geometry = createSeabedFloraClusterGeometry()
      const delays = new Float32Array(floraPlacements.length)
      const material = new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.94,
        metalness: 0.0,
      })
      attachPropRevealAndCaustics(material, this.propUniforms, {
        cacheKey:
          model.buildingStyle === "neo-harbor"
            ? "gitropolis-submerged-rubble-v1"
            : "gitropolis-submerged-flora-v1",
        wetBaseDarkening: false,
        submergedCaustics: true,
        sway: model.buildingStyle !== "neo-harbor",
      })
      this.propMaterials.push(material)
      const mesh = new THREE.InstancedMesh(
        geometry,
        material,
        floraPlacements.length,
      )
      for (let index = 0; index < floraPlacements.length; index++) {
        mesh.setMatrixAt(index, floraPlacements[index].matrix)
        mesh.setColorAt(index, floraPlacements[index].color)
        delays[index] = floraPlacements[index].revealDelay
      }
      geometry.setAttribute(
        "aRevealDelay",
        new THREE.InstancedBufferAttribute(delays, 1),
      )
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.receiveShadow = true
      mesh.castShadow = false
      mesh.frustumCulled = false
      mesh.visible = false
      this.submergedFloraMesh = mesh
      this.ambientGroup.add(mesh)
    }
  }

  setTownModel(model: TownModel, options?: { preserveCamera?: boolean }) {
    const packedMeshes = buildPackedTownMeshes(model)
    const sdfResolution = model.boundsRadius > 22 ? 512 : 384
    const coastlineSignedDistanceField =
      computeCoastlineSignedDistanceFieldData(model, sdfResolution)
    this.setPackedTownData(
      {
        model,
        buckets: packedMeshes.buckets,
        instanceBatches: packedMeshes.instanceBatches,
        exactChimneyOutlets: packedMeshes.exactChimneyOutlets,
        exactWeathervaneAnchors: packedMeshes.exactWeathervaneAnchors,
        coastlineSignedDistanceField,
      },
      options,
    )
  }

  setPackedTownData(
    packed: PackedTownBuildResult,
    options?: { preserveCamera?: boolean },
  ) {
    const { model } = packed
    this.currentModel = model
    this.activeBuildingStyle = model.buildingStyle
    this.sharedUniforms.uStyleMode.value =
      STYLE_MODE_VALUES[model.buildingStyle]
    this.applyStyleMaterials(model.buildingStyle)

    this.clearActiveTownMeshes()
    this.revealedCells = new Uint8Array(model.cells.length)
    this.currentChimneyOutlets = packed.exactChimneyOutlets
    this.pickingGrid = buildSpatialPickingGrid(model)

    for (const [bucketName, bucketData] of Object.entries(packed.buckets)) {
      if (bucketData.indices.length === 0) continue
      const geometry = unpackBucketGeometry(bucketData)
      this.activeTownGeometries.push(geometry)
      const material = this.materials[bucketName as MaterialBucketName]
      const mesh = new THREE.Mesh(geometry, material)
      mesh.castShadow = bucketName !== "window"
      mesh.receiveShadow = true
      mesh.customDepthMaterial = this.sharedDepthMaterial
      this.townGroup.add(mesh)
    }

    for (const batch of packed.instanceBatches) {
      if (batch.count === 0) continue
      const prototype = this.instancePrototypes[batch.prototypeIdentifier]
      const geometry = prototype.geometry.clone()
      geometry.setAttribute(
        "aCellIndex",
        new THREE.InstancedBufferAttribute(batch.cellIndices, 1),
      )
      geometry.setAttribute(
        "aRevealDelay",
        new THREE.InstancedBufferAttribute(batch.revealDelays, 1),
      )
      geometry.setAttribute(
        "aPivot",
        new THREE.InstancedBufferAttribute(batch.pivots, 3),
      )
      geometry.setAttribute(
        "aWindowSeed",
        new THREE.InstancedBufferAttribute(batch.windowSeeds, 1),
      )
      this.activeTownGeometries.push(geometry)

      const mesh = new THREE.InstancedMesh(
        geometry,
        this.materials[prototype.bucket],
        batch.count,
      )
      mesh.instanceMatrix = new THREE.InstancedBufferAttribute(
        batch.matrices,
        16,
      )
      if (batch.colors) {
        mesh.instanceColor = new THREE.InstancedBufferAttribute(
          batch.colors,
          3,
        )
      }
      mesh.castShadow = prototype.castShadow
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      if (prototype.castShadow) {
        mesh.customDepthMaterial = this.sharedDepthMaterial
      }
      this.townGroup.add(mesh)
    }

    // Coastline SDF texture for 3D seabed displacement, refraction & contact foam
    this.sdfData = createCoastlineSignedDistanceFieldTexture(
      packed.coastlineSignedDistanceField,
    )
    this.waterMaterial.uniforms.uCoastSignedDistanceField.value =
      this.sdfData.texture
    this.waterMaterial.uniforms.uWorldHalfExtent.value =
      this.sdfData.worldHalfExtent
    this.waterMaterial.uniforms.uMaxDistanceWorld.value =
      this.sdfData.maxDistanceWorld
    this.waterMaterial.uniforms.uFineMinWorld.value = this.sdfData.fineMinWorld
    this.waterMaterial.uniforms.uFineMaxWorld.value = this.sdfData.fineMaxWorld
    this.waterMaterial.uniforms.uStyleMode.value =
      STYLE_MODE_VALUES[model.buildingStyle]
    this.waterMaterial.uniforms.uIslandCenter.value.set(
      model.islandCenter.x,
      model.islandCenter.z,
    )
    this.waterMesh.position.set(model.islandCenter.x, 0, model.islandCenter.z)

    this.seabedMaterial.uniforms.uCoastSignedDistanceField.value =
      this.sdfData.texture
    this.seabedMaterial.uniforms.uWorldHalfExtent.value =
      this.sdfData.worldHalfExtent
    this.seabedMaterial.uniforms.uMaxDistanceWorld.value =
      this.sdfData.maxDistanceWorld
    this.seabedMaterial.uniforms.uFineMinWorld.value = this.sdfData.fineMinWorld
    this.seabedMaterial.uniforms.uFineMaxWorld.value = this.sdfData.fineMaxWorld
    this.seabedMaterial.uniforms.uStyleMode.value =
      STYLE_MODE_VALUES[model.buildingStyle]
    this.seabedMesh.position.set(model.islandCenter.x, 0, model.islandCenter.z)

    this.populateSeabedProps(model, packed.coastlineSignedDistanceField)

    // Bobbing moored boats / punts / harbor skiffs + wake uniforms
    const wakeVectors = this.waterMaterial.uniforms.uBoatWakes
      .value as THREE.Vector4[]
    const wakeDelays = this.waterMaterial.uniforms.uBoatWakeRevealDelays
      .value as Float32Array
    const wakeCount = Math.min(MAX_BOAT_WAKES, model.boats.length)
    this.waterMaterial.uniforms.uBoatWakeCount.value = wakeCount
    for (let index = 0; index < MAX_BOAT_WAKES; index++) {
      if (index < wakeCount) {
        const boat = model.boats[index]
        wakeVectors[index].set(
          boat.position.x,
          boat.position.z,
          boat.scale,
          boat.phase,
        )
        wakeDelays[index] = boat.revealOrder * REVEAL_WAVE_SECONDS
      } else {
        wakeVectors[index].set(0, 0, 1, 0)
        wakeDelays[index] = 9999
      }
    }

    for (const boat of model.boats) {
      const boatGroup = new THREE.Group()
      const geometry = buildRowboatGeometry(
        boat.hullHex,
        boat.stripeHex,
        model.buildingStyle,
      )
      const boatMesh = new THREE.Mesh(geometry, this.materials.trim)
      boatMesh.castShadow = true
      boatMesh.receiveShadow = true
      boatGroup.add(boatMesh)
      boatGroup.position.set(boat.position.x, 0.015, boat.position.z)
      boatGroup.rotation.y = boat.rotationY
      boatGroup.scale.setScalar(boat.scale)
      this.ambientGroup.add(boatGroup)
      this.boatGroups.push({
        group: boatGroup,
        x: boat.position.x,
        z: boat.position.z,
        rotationY: boat.rotationY,
        baseY: 0.015,
        phase: boat.phase,
        revealDelay: boat.revealOrder * REVEAL_WAVE_SECONDS,
      })
    }

    // Instanced rotating weathervanes atop bell spires / radar scanner bars atop signal spires
    const anchorCount = packed.exactWeathervaneAnchors.length
    if (anchorCount > 0) {
      const isNeoHarbor = model.buildingStyle === "neo-harbor"
      const vaneMaterial = new THREE.MeshStandardMaterial({
        color: isNeoHarbor ? "#273244" : "#dfb868",
        roughness: isNeoHarbor ? 0.36 : 0.4,
        metalness: isNeoHarbor ? 0.72 : 0.65,
      })
      this.weathervaneMaterials.push(vaneMaterial)
      const geometries = createWeathervaneGeometries(isNeoHarbor)
      this.weathervanePrimaryMesh = new THREE.InstancedMesh(
        geometries.primary,
        vaneMaterial,
        anchorCount,
      )
      this.weathervanePrimaryMesh.frustumCulled = false
      this.ambientGroup.add(this.weathervanePrimaryMesh)

      if (geometries.accent) {
        const radarTipMaterial = new THREE.MeshStandardMaterial({
          color: "#22e6ff",
          emissive: "#22e6ff",
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.1,
        })
        this.weathervaneMaterials.push(radarTipMaterial)
        this.weathervaneAccentMesh = new THREE.InstancedMesh(
          geometries.accent,
          radarTipMaterial,
          anchorCount,
        )
        this.weathervaneAccentMesh.frustumCulled = false
        this.ambientGroup.add(this.weathervaneAccentMesh)
      }

      this.weathervaneAnchors = packed.exactWeathervaneAnchors.map(
        (anchor) => ({
          x: anchor.x,
          y: anchor.y,
          z: anchor.z,
          phase: anchor.phase,
          revealDelay: anchor.revealOrder * REVEAL_WAVE_SECONDS + 0.35,
        }),
      )
    }

    // Delicate dissolving chimney smoke wisps distributed across all islands
    const outletCount = packed.exactChimneyOutlets.length
    if (outletCount > 0) {
      const smokeCount = Math.min(64, outletCount * 2)
      const smokeGeometry = new THREE.IcosahedronGeometry(0.085, 1)
      const smokeAlphas = new Float32Array(smokeCount)
      this.smokeAlphaAttribute = new THREE.InstancedBufferAttribute(
        smokeAlphas,
        1,
      )
      smokeGeometry.setAttribute("aAlpha", this.smokeAlphaAttribute)
      this.smokeMaterial = new THREE.ShaderMaterial({
        vertexShader: FADING_SMOKE_VERTEX_SHADER,
        fragmentShader: FADING_SMOKE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        toneMapped: true,
        uniforms: {
          uColor: { value: new THREE.Color("#f8f5ef") },
        },
      })
      this.smokeMesh = new THREE.InstancedMesh(
        smokeGeometry,
        this.smokeMaterial,
        smokeCount,
      )
      this.smokeMesh.frustumCulled = false
      this.smokeParticles = Array.from({ length: smokeCount }, (_, index) => ({
        outletIndex:
          Math.floor((index * outletCount) / smokeCount) % outletCount,
        age: Math.random() * 4.5,
        lifetime: 3.4 + Math.random() * 2.2,
        driftX: (Math.random() - 0.5) * 0.25,
        driftZ: (Math.random() - 0.5) * 0.25,
      }))
      this.ambientGroup.add(this.smokeMesh)
    }

    // Fit camera comfortably so sky dome, clouds, and horizon frame the spires
    const radius = Math.max(8, model.boundsRadius)
    const peakHeight = Math.max(6, model.maxHeight)
    const targetY = Math.min(3.6, Math.max(2.0, peakHeight * 0.28))
    const heightDrivenDistance = (peakHeight - targetY) / 0.24
    const distance = Math.max(radius * 1.92, heightDrivenDistance)
    if (!options?.preserveCamera) {
      this.camera.position.set(
        model.islandCenter.x + distance * 0.72,
        distance * 0.44,
        model.islandCenter.z + distance * 0.76,
      )
      this.controls.target.set(model.islandCenter.x, targetY, model.islandCenter.z)
      this.controls.maxDistance = Math.max(radius * 3.8, distance * 2.1)
      this.controls.update()
    } else {
      this.controls.maxDistance = Math.max(
        this.controls.maxDistance,
        radius * 3.8,
        distance * 2.1,
      )
    }

    // Fit directional shadow frustum & fog distance tightly around the town or archipelago
    const shadowHalf = radius + Math.max(2.5, model.maxHeight * 0.45)
    this.sunDistance = Math.max(34, radius * 1.65)
    this.fogDistanceScale = Math.min(1, 20 / Math.max(20, radius))
    this.waterMaterial.uniforms.uWaterFogStart.value = Math.max(
      55,
      radius * 2.4,
    )
    this.sunLight.shadow.camera.near = Math.max(
      4,
      this.sunDistance - shadowHalf - 10,
    )
    this.sunLight.shadow.camera.far = this.sunDistance + shadowHalf + 24
    this.sunLight.shadow.camera.left = -shadowHalf
    this.sunLight.shadow.camera.right = shadowHalf
    this.sunLight.shadow.camera.top = shadowHalf
    this.sunLight.shadow.camera.bottom = -shadowHalf
    this.sunLight.shadow.camera.updateProjectionMatrix()
    this.applyLightingToScene()

    if (this.disableInitialPopIn || this.reducedMotion) {
      this.sharedUniforms.uBuildTime.value = 10.0
      this.revealedCells.fill(1)
    } else {
      this.replayBuildAnimation()
    }
  }

  private spawnRipple(x: number, z: number, maxRadius = 1.5) {
    const slot =
      this.rippleEvents[this.nextRippleIndex % this.rippleEvents.length]
    this.nextRippleIndex += 1
    slot.x = x
    slot.z = z
    slot.startTime = this.sharedUniforms.uTime.value
    slot.maxRadius = maxRadius
  }

  private spawnPoofCluster(x: number, y: number, z: number, scale = 1) {
    for (let index = 0; index < 4; index++) {
      const slot = this.poofBursts[this.nextPoofIndex % this.poofBursts.length]
      this.nextPoofIndex += 1
      const angle = (index / 4) * Math.PI * 2 + Math.random() * 0.7
      slot.x = x + Math.cos(angle) * 0.25
      slot.y = y + 0.15
      slot.z = z + Math.sin(angle) * 0.25
      slot.dirX = Math.cos(angle) * (0.45 + Math.random() * 0.35)
      slot.dirY = 0.75 + Math.random() * 0.45
      slot.dirZ = Math.sin(angle) * (0.45 + Math.random() * 0.35)
      slot.startTime = this.sharedUniforms.uTime.value
      slot.scale = scale * (0.78 + Math.random() * 0.48)
    }
  }

  private applyLightingToScene() {
    const preset = this.currentPreset
    const scaledFogDensity = preset.fogDensity * this.fogDistanceScale
    const twilightMix = preset.twilightAmount

    this.tempSkyZenith.copy(preset.skyZenith)
    this.tempSkyHorizon.copy(preset.skyHorizon)
    this.tempWaterShallow.copy(preset.waterShallow)
    this.tempWaterDeep.copy(preset.waterDeep)

    match(this.activeBuildingStyle)
      .with("coastal", () => undefined)
      .with("kyoto", () => {
        this.tempTargetColor
          .copy(KYOTO_WATER_SHALLOW_DAY)
          .lerp(KYOTO_WATER_SHALLOW_NIGHT, twilightMix)
        this.tempWaterShallow.lerp(this.tempTargetColor, 0.58)
        this.tempTargetColor
          .copy(KYOTO_WATER_DEEP_DAY)
          .lerp(KYOTO_WATER_DEEP_NIGHT, twilightMix)
        this.tempWaterDeep.lerp(this.tempTargetColor, 0.58)
      })
      .with("neo-harbor", () => {
        this.tempTargetColor
          .copy(NEO_WATER_SHALLOW_DAY)
          .lerp(NEO_WATER_SHALLOW_NIGHT, twilightMix)
        this.tempWaterShallow.lerp(this.tempTargetColor, 0.78)
        this.tempTargetColor
          .copy(NEO_WATER_DEEP_DAY)
          .lerp(NEO_WATER_DEEP_NIGHT, twilightMix)
        this.tempWaterDeep.lerp(this.tempTargetColor, 0.82)
        this.tempTargetColor
          .copy(NEO_SKY_ZENITH_DAY)
          .lerp(NEO_SKY_ZENITH_NIGHT, twilightMix)
        this.tempSkyZenith.lerp(this.tempTargetColor, 0.62)
        this.tempTargetColor
          .copy(NEO_SKY_HORIZON_DAY)
          .lerp(NEO_SKY_HORIZON_NIGHT, twilightMix)
        this.tempSkyHorizon.lerp(this.tempTargetColor, 0.52)
      })
      .exhaustive()

    this.sunLight.position
      .copy(preset.sunDirection)
      .multiplyScalar(this.sunDistance)
    this.sunLight.color.copy(preset.sunColor)
    this.sunLight.intensity = preset.sunIntensity
    this.hemiLight.color.copy(preset.hemiSky)
    this.hemiLight.groundColor.copy(preset.hemiGround)
    this.hemiLight.intensity = preset.hemiIntensity
    this.fillLight.color.copy(preset.fillColor)
    this.fillLight.intensity = preset.fillIntensity

    this.fog.color.copy(this.tempSkyHorizon)
    this.fog.density = scaledFogDensity
    this.scene.background = this.tempSkyHorizon
    this.renderer.toneMappingExposure = preset.exposure

    this.skyMaterial.uniforms.uSkyZenith.value.copy(this.tempSkyZenith)
    this.skyMaterial.uniforms.uSkyMid.value.copy(preset.skyMid)
    this.skyMaterial.uniforms.uSkyHorizon.value.copy(this.tempSkyHorizon)
    this.skyMaterial.uniforms.uSunDirection.value.copy(preset.sunDirection)
    this.skyMaterial.uniforms.uSunDiscColor.value.copy(preset.sunDiscColor)

    this.waterMaterial.uniforms.uWaterShallow.value.copy(this.tempWaterShallow)
    this.waterMaterial.uniforms.uWaterDeep.value.copy(this.tempWaterDeep)
    this.waterMaterial.uniforms.uFoamColor.value.copy(preset.foamColor)
    this.waterMaterial.uniforms.uSkyZenith.value.copy(this.tempSkyZenith)
    this.waterMaterial.uniforms.uSkyMid.value.copy(preset.skyMid)
    this.waterMaterial.uniforms.uSkyHorizon.value.copy(this.tempSkyHorizon)
    this.waterMaterial.uniforms.uHorizonColor.value.copy(this.tempSkyHorizon)
    this.waterMaterial.uniforms.uSunDirection.value.copy(preset.sunDirection)
    this.waterMaterial.uniforms.uSunColor.value.copy(preset.sunColor)
    this.waterMaterial.uniforms.uSunDiscColor.value.copy(preset.sunDiscColor)
    this.waterMaterial.uniforms.uFogDensity.value = scaledFogDensity
    this.waterMaterial.uniforms.uTwilightAmount.value = preset.twilightAmount
    this.seabedMaterial.uniforms.uSunDirection.value.copy(preset.sunDirection)
    this.seabedMaterial.uniforms.uSunColor.value.copy(preset.sunColor)
    this.seabedMaterial.uniforms.uHemiSky.value.copy(preset.hemiSky)
    this.seabedMaterial.uniforms.uHemiGround.value.copy(preset.hemiGround)
    this.seabedMaterial.uniforms.uTwilightAmount.value = preset.twilightAmount
    if (this.propUniforms) {
      this.propUniforms.uSunDirection.value.copy(preset.sunDirection)
      this.propUniforms.uSunColor.value.copy(preset.sunColor)
    }
    if (this.rippleMaterial) {
      this.rippleMaterial.uniforms.uColor.value.copy(preset.foamColor)
    }
    if (this.smokeMaterial) {
      this.smokeMaterial.uniforms.uColor.value
        .set(this.activeBuildingStyle === "neo-harbor" ? "#b8c7d4" : "#f8f5ef")
        .lerp(this.tempSkyHorizon, 0.32)
    }

    this.sharedUniforms.uTwilightAmount.value = preset.twilightAmount
  }

  private updateAmbientEffects(deltaSeconds: number) {
    const time = this.sharedUniforms.uTime.value
    const buildTime = this.sharedUniforms.uBuildTime.value

    // Trigger pop-in ripples & cloud poofs synchronously with reveal wave
    if (this.currentModel && buildTime < 4.5 && !this.disableInitialPopIn) {
      let playedThisFrame = false
      for (const cell of this.currentModel.cells) {
        if (cell.kind === "water") continue
        if (this.revealedCells[cell.cellIndex] === 1) continue
        const revealDelay = cell.revealOrder * REVEAL_WAVE_SECONDS
        if (buildTime >= revealDelay) {
          this.revealedCells[cell.cellIndex] = 1
          this.spawnRipple(cell.quad.center.x, cell.quad.center.z, 1.55)
          if (cell.cellIndex % 2 === 0 || cell.storyCount >= 4) {
            this.spawnPoofCluster(
              cell.quad.center.x,
              0.55,
              cell.quad.center.z,
              0.85,
            )
          }
          if (!playedThisFrame && cell.kind === "building") {
            this.audio.playPlop(cell.storyCount, 0.42)
            playedThisFrame = true
          }
        }
      }
    }

    // Thin smoothly fading ripple rings
    if (this.rippleMesh && this.rippleAlphaAttribute) {
      const alphas = this.rippleAlphaAttribute.array as Float32Array
      for (let index = 0; index < this.rippleEvents.length; index++) {
        const event = this.rippleEvents[index]
        const age = time - event.startTime
        const lifetime = 1.05
        if (age < 0 || age > lifetime) {
          this.tempScale.set(0, 0, 0)
          this.tempPosition.set(0, -10, 0)
          alphas[index] = 0
        } else {
          const progress = age / lifetime
          const radius = 0.45 + progress * event.maxRadius
          this.tempPosition.set(event.x, 0.025 + progress * 0.015, event.z)
          this.tempScale.set(radius, 1, radius)
          alphas[index] = (1 - progress) * (1 - progress) * 0.65
        }
        this.tempMatrix.compose(
          this.tempPosition,
          this.tempQuaternion.identity(),
          this.tempScale,
        )
        this.rippleMesh.setMatrixAt(index, this.tempMatrix)
      }
      this.rippleMesh.instanceMatrix.needsUpdate = true
      this.rippleAlphaAttribute.needsUpdate = true
    }

    // Cloud poof bursts
    if (this.poofMesh) {
      for (let index = 0; index < this.poofBursts.length; index++) {
        const burst = this.poofBursts[index]
        const age = time - burst.startTime
        const lifetime = 0.72
        if (age < 0 || age > lifetime) {
          this.tempScale.set(0, 0, 0)
          this.tempPosition.set(0, -10, 0)
        } else {
          const progress = age / lifetime
          const easeOut = 1 - (1 - progress) * (1 - progress)
          this.tempPosition.set(
            burst.x + burst.dirX * easeOut * 0.9,
            burst.y + burst.dirY * easeOut * 0.9,
            burst.z + burst.dirZ * easeOut * 0.9,
          )
          const size = burst.scale * Math.sin(progress * Math.PI) * 1.15
          this.tempScale.set(size, size, size)
        }
        this.tempMatrix.compose(
          this.tempPosition,
          this.tempQuaternion.identity(),
          this.tempScale,
        )
        this.poofMesh.setMatrixAt(index, this.tempMatrix)
      }
      this.poofMesh.instanceMatrix.needsUpdate = true
    }

    // Gliding flapping seagulls orbiting around the town or archipelago center
    const orbitScale = Math.max(1, (this.currentModel?.boundsRadius ?? 16) / 16)
    const heightBoost = Math.max(0, (this.currentModel?.maxHeight ?? 0) + 1.4 - 6.4)
    const orbitCenterX = this.currentModel?.islandCenter.x ?? 0
    const orbitCenterZ = this.currentModel?.islandCenter.z ?? 0
    for (const gull of this.seagulls) {
      const orbitRadius = gull.baseOrbitRadius * orbitScale
      const angle = time * gull.speed * gull.direction + gull.angleOffset
      const x = orbitCenterX + Math.cos(angle) * orbitRadius
      const z = orbitCenterZ + Math.sin(angle) * orbitRadius
      const y =
        gull.height + heightBoost + Math.sin(time * 1.1 + gull.angleOffset) * 0.35
      gull.group.position.set(x, y, z)
      gull.group.rotation.y = -angle + (gull.direction === 1 ? Math.PI : 0)
      const flap = Math.sin(time * gull.flapSpeed + gull.angleOffset) * 0.55
      gull.rightWing.rotation.z = flap
      gull.leftWing.rotation.z = -flap
    }

    // Bobbing moored wooden rowboats synchronized with ocean macro swell
    const activeStyleMode = STYLE_MODE_VALUES[this.activeBuildingStyle]
    for (const boat of this.boatGroups) {
      const visible = buildTime >= boat.revealDelay
      boat.group.visible = visible
      if (!visible) continue
      const swell = evaluateWaterSwell(
        boat.x,
        boat.z,
        time,
        activeStyleMode,
        orbitCenterX,
        orbitCenterZ,
      )
      const cosYaw = Math.cos(boat.rotationY)
      const sinYaw = Math.sin(boat.rotationY)
      const slopeLocalX = swell.slopeX * cosYaw - swell.slopeZ * sinYaw
      const slopeLocalZ = swell.slopeX * sinYaw + swell.slopeZ * cosYaw
      boat.group.position.y =
        boat.baseY + swell.height + Math.sin(time * 1.65 + boat.phase) * 0.015
      boat.group.rotation.z =
        Math.atan(slopeLocalX) * 1.45 + Math.sin(time * 1.3 + boat.phase) * 0.025
      boat.group.rotation.x =
        -Math.atan(slopeLocalZ) * 1.45 + Math.cos(time * 1.1 + boat.phase) * 0.018
    }

    // Instanced turning spire weathervanes / spinning radar scanners
    if (this.weathervanePrimaryMesh && this.weathervaneAnchors.length > 0) {
      for (let index = 0; index < this.weathervaneAnchors.length; index++) {
        const vane = this.weathervaneAnchors[index]
        const visible = buildTime >= vane.revealDelay
        if (!visible) {
          this.tempPosition.set(0, -10, 0)
          this.tempScale.set(0, 0, 0)
          this.tempEuler.set(0, 0, 0)
        } else {
          const rotationY =
            this.activeBuildingStyle === "neo-harbor"
              ? time * 1.45 + vane.phase
              : Math.sin(time * 0.72 + vane.phase) * 0.45 + 0.3
          this.tempPosition.set(vane.x, vane.y, vane.z)
          this.tempScale.set(1, 1, 1)
          this.tempEuler.set(0, rotationY, 0)
        }
        this.tempMatrix.compose(
          this.tempPosition,
          this.tempQuaternion.setFromEuler(this.tempEuler),
          this.tempScale,
        )
        this.weathervanePrimaryMesh.setMatrixAt(index, this.tempMatrix)
        this.weathervaneAccentMesh?.setMatrixAt(index, this.tempMatrix)
      }
      this.weathervanePrimaryMesh.instanceMatrix.needsUpdate = true
      if (this.weathervaneAccentMesh) {
        this.weathervaneAccentMesh.instanceMatrix.needsUpdate = true
      }
    }

    // Rising soft dissolving chimney smoke
    if (
      this.smokeMesh
      && this.smokeAlphaAttribute
      && this.currentChimneyOutlets.length > 0
    ) {
      const outlets = this.currentChimneyOutlets
      const alphas = this.smokeAlphaAttribute.array as Float32Array
      for (let index = 0; index < this.smokeParticles.length; index++) {
        const particle = this.smokeParticles[index]
        particle.age += deltaSeconds
        if (particle.age >= particle.lifetime) {
          particle.age = 0
        }
        const outlet = outlets[particle.outletIndex]
        if (
          !outlet
          || buildTime < outlet.revealOrder * REVEAL_WAVE_SECONDS + 0.5
        ) {
          this.tempScale.set(0, 0, 0)
          this.tempPosition.set(0, -10, 0)
          alphas[index] = 0
        } else {
          const progress = particle.age / particle.lifetime
          const windX =
            progress * 0.85 + Math.sin(time * 0.9 + outlet.phase) * 0.12
          const windZ = progress * 0.42 + particle.driftZ * progress
          this.tempPosition.set(
            outlet.x + windX + particle.driftX * progress,
            outlet.y + progress * 2.15,
            outlet.z + windZ,
          )
          const size = 0.65 + progress * 1.45
          this.tempScale.set(size, size * 0.82, size)
          alphas[index] = Math.sin(progress * Math.PI) * 0.4
        }
        this.tempMatrix.compose(
          this.tempPosition,
          this.tempQuaternion.setFromEuler(this.tempEuler),
          this.tempScale,
        )
        this.smokeMesh.setMatrixAt(index, this.tempMatrix)
      }
      this.smokeMesh.instanceMatrix.needsUpdate = true
      this.smokeAlphaAttribute.needsUpdate = true
    }
  }

  private updatePlanarReflection(): boolean {
    if (!this.reflectionRenderTarget) return false

    this.camera.updateMatrixWorld()
    this.reflectionCameraPosition.setFromMatrixPosition(this.camera.matrixWorld)
    this.reflectionView.subVectors(
      this.reflectionOrigin,
      this.reflectionCameraPosition,
    )
    if (this.reflectionView.dot(this.reflectionNormal) > 0) {
      return false
    }

    this.reflectionView.reflect(this.reflectionNormal).negate()
    this.reflectionView.add(this.reflectionOrigin)

    this.reflectionRotationMatrix.extractRotation(this.camera.matrixWorld)
    this.reflectionLookAt.set(0, 0, -1)
    this.reflectionLookAt.applyMatrix4(this.reflectionRotationMatrix)
    this.reflectionLookAt.add(this.reflectionCameraPosition)

    this.reflectionTarget.subVectors(
      this.reflectionOrigin,
      this.reflectionLookAt,
    )
    this.reflectionTarget.reflect(this.reflectionNormal).negate()
    this.reflectionTarget.add(this.reflectionOrigin)

    this.reflectionCamera.position.copy(this.reflectionView)
    this.reflectionCamera.up.set(0, 1, 0)
    this.reflectionCamera.up.applyMatrix4(this.reflectionRotationMatrix)
    this.reflectionCamera.up.reflect(this.reflectionNormal)
    this.reflectionCamera.lookAt(this.reflectionTarget)

    this.reflectionCamera.fov = this.camera.fov
    this.reflectionCamera.aspect = this.camera.aspect
    this.reflectionCamera.near = this.camera.near
    this.reflectionCamera.far = this.camera.far
    this.reflectionCamera.updateMatrixWorld()
    this.reflectionCamera.projectionMatrix.copy(this.camera.projectionMatrix)

    // Store texture projection matrix before oblique near-plane clipping
    this.reflectionTextureMatrix.copy(this.reflectionBiasMatrix)
    this.reflectionTextureMatrix.multiply(
      this.reflectionCamera.projectionMatrix,
    )
    this.reflectionTextureMatrix.multiply(
      this.reflectionCamera.matrixWorldInverse,
    )
    this.waterMaterial.uniforms.uReflectionMatrix.value.copy(
      this.reflectionTextureMatrix,
    )

    // Lengyel oblique near-plane clipping to discard submerged seawalls below y = 0
    this.reflectionPlane.setFromNormalAndCoplanarPoint(
      this.reflectionNormal,
      this.reflectionOrigin,
    )
    this.reflectionPlane.applyMatrix4(this.reflectionCamera.matrixWorldInverse)
    this.reflectionClipPlane.set(
      this.reflectionPlane.normal.x,
      this.reflectionPlane.normal.y,
      this.reflectionPlane.normal.z,
      this.reflectionPlane.constant,
    )
    const projection = this.reflectionCamera.projectionMatrix
    const q = this.reflectionClipQ
    q.x =
      (Math.sign(this.reflectionClipPlane.x) + projection.elements[8])
      / projection.elements[0]
    q.y =
      (Math.sign(this.reflectionClipPlane.y) + projection.elements[9])
      / projection.elements[5]
    q.z = -1.0
    q.w = (1.0 + projection.elements[10]) / projection.elements[14]
    this.reflectionClipPlane.multiplyScalar(
      2.0 / this.reflectionClipPlane.dot(q),
    )
    const clipBias = 0.008
    projection.elements[2] = this.reflectionClipPlane.x
    projection.elements[6] = this.reflectionClipPlane.y
    projection.elements[10] = this.reflectionClipPlane.z + 1.0 - clipBias
    projection.elements[14] = this.reflectionClipPlane.w

    const previousWaterVisible = this.waterMesh.visible
    const previousSeabedVisible = this.seabedMesh.visible
    const previousSubmergedBouldersVisible =
      this.submergedBouldersMesh?.visible ?? false
    const previousSubmergedFloraVisible =
      this.submergedFloraMesh?.visible ?? false
    const previousSkyVisible = this.skyDome.visible
    const previousRippleVisible = this.rippleMesh?.visible ?? false
    const previousPoofVisible = this.poofMesh?.visible ?? false
    const previousBackground = this.scene.background
    const previousFogDensity = this.fog.density
    const previousTarget = this.renderer.getRenderTarget()
    const previousClearAlpha = this.renderer.getClearAlpha()
    this.renderer.getClearColor(this.reflectionClearColor)
    const previousShadowAutoUpdate = this.renderer.shadowMap.autoUpdate

    this.waterMesh.visible = false
    this.seabedMesh.visible = false
    if (this.submergedBouldersMesh) this.submergedBouldersMesh.visible = false
    if (this.submergedFloraMesh) this.submergedFloraMesh.visible = false
    this.skyDome.visible = false
    if (this.rippleMesh) this.rippleMesh.visible = false
    if (this.poofMesh) this.poofMesh.visible = false
    this.scene.background = null
    this.fog.density = 0

    // Compute shadow map once on the reflection pass and reuse it for refraction & main passes
    this.renderer.shadowMap.autoUpdate = true
    this.renderer.setRenderTarget(this.reflectionRenderTarget)
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.state.buffers.depth.setMask(true)
    this.renderer.clear()
    this.renderer.render(this.scene, this.reflectionCamera)

    this.waterMesh.visible = previousWaterVisible
    this.seabedMesh.visible = previousSeabedVisible
    if (this.submergedBouldersMesh) {
      this.submergedBouldersMesh.visible = previousSubmergedBouldersVisible
    }
    if (this.submergedFloraMesh) {
      this.submergedFloraMesh.visible = previousSubmergedFloraVisible
    }
    this.skyDome.visible = previousSkyVisible
    if (this.rippleMesh) this.rippleMesh.visible = previousRippleVisible
    if (this.poofMesh) this.poofMesh.visible = previousPoofVisible
    this.scene.background = previousBackground
    this.fog.density = previousFogDensity
    this.renderer.setClearColor(this.reflectionClearColor, previousClearAlpha)
    this.renderer.setRenderTarget(previousTarget)
    this.renderer.shadowMap.autoUpdate = previousShadowAutoUpdate
    return true
  }

  private updateUnderwaterRefraction(shouldUpdateShadows: boolean): boolean {
    if (!this.refractionRenderTarget) return false

    const previousWaterVisible = this.waterMesh.visible
    const previousSeabedVisible = this.seabedMesh.visible
    const previousSubmergedBouldersVisible =
      this.submergedBouldersMesh?.visible ?? false
    const previousSubmergedFloraVisible =
      this.submergedFloraMesh?.visible ?? false
    const previousSkyVisible = this.skyDome.visible
    const previousRippleVisible = this.rippleMesh?.visible ?? false
    const previousPoofVisible = this.poofMesh?.visible ?? false
    const previousSmokeVisible = this.smokeMesh?.visible ?? false
    const previousGullVisibility = this.seagulls.map(
      (gull) => gull.group.visible,
    )
    const previousBackground = this.scene.background
    const previousFogDensity = this.fog.density
    const previousTarget = this.renderer.getRenderTarget()
    const previousClearAlpha = this.renderer.getClearAlpha()
    this.renderer.getClearColor(this.refractionClearColor)
    const previousShadowAutoUpdate = this.renderer.shadowMap.autoUpdate

    this.waterMesh.visible = false
    this.skyDome.visible = false
    if (this.rippleMesh) this.rippleMesh.visible = false
    if (this.poofMesh) this.poofMesh.visible = false
    if (this.smokeMesh) this.smokeMesh.visible = false
    for (const gull of this.seagulls) gull.group.visible = false
    this.seabedMesh.visible = true
    if (this.submergedBouldersMesh) this.submergedBouldersMesh.visible = true
    if (this.submergedFloraMesh) this.submergedFloraMesh.visible = true
    this.scene.background = null
    this.fog.density = 0

    this.renderer.shadowMap.autoUpdate = shouldUpdateShadows
    this.renderer.setRenderTarget(this.refractionRenderTarget)
    this.renderer.setClearColor(this.tempWaterDeep, 1.0)
    this.renderer.state.buffers.depth.setMask(true)
    this.renderer.clear(true, true, false)
    this.renderer.render(this.scene, this.camera)

    this.waterMesh.visible = previousWaterVisible
    this.seabedMesh.visible = previousSeabedVisible
    if (this.submergedBouldersMesh) {
      this.submergedBouldersMesh.visible = previousSubmergedBouldersVisible
    }
    if (this.submergedFloraMesh) {
      this.submergedFloraMesh.visible = previousSubmergedFloraVisible
    }
    this.skyDome.visible = previousSkyVisible
    if (this.rippleMesh) this.rippleMesh.visible = previousRippleVisible
    if (this.poofMesh) this.poofMesh.visible = previousPoofVisible
    if (this.smokeMesh) this.smokeMesh.visible = previousSmokeVisible
    for (let index = 0; index < this.seagulls.length; index++) {
      this.seagulls[index].group.visible = previousGullVisibility[index]
    }
    this.scene.background = previousBackground
    this.fog.density = previousFogDensity
    this.renderer.setClearColor(this.refractionClearColor, previousClearAlpha)
    this.renderer.setRenderTarget(previousTarget)
    this.renderer.shadowMap.autoUpdate = previousShadowAutoUpdate
    return true
  }

  private renderFrame() {
    this.waterMaterial.uniforms.uCameraNear.value = this.camera.near
    this.waterMaterial.uniforms.uCameraFar.value = this.camera.far

    const updatedReflection = this.updatePlanarReflection()
    const previousShadowAutoUpdate = this.renderer.shadowMap.autoUpdate
    if (updatedReflection) {
      this.renderer.shadowMap.autoUpdate = false
    }
    const updatedRefraction = this.updateUnderwaterRefraction(
      !updatedReflection,
    )
    this.waterMaterial.uniforms.uUseDepthRefraction.value = updatedRefraction
      ? 1.0
      : 0.0
    if (updatedRefraction && !updatedReflection) {
      this.renderer.shadowMap.autoUpdate = false
    }

    this.seabedMesh.visible = false
    if (this.submergedBouldersMesh) this.submergedBouldersMesh.visible = false
    if (this.submergedFloraMesh) this.submergedFloraMesh.visible = false

    if (
      this.useContactAo
      && this.sceneRenderTarget
      && this.aoScene
      && this.aoCamera
      && this.aoMaterial
    ) {
      this.aoMaterial.uniforms.uCameraNear.value = this.camera.near
      this.aoMaterial.uniforms.uCameraFar.value = this.camera.far
      this.renderer.setRenderTarget(this.sceneRenderTarget)
      this.renderer.clear()
      this.renderer.render(this.scene, this.camera)

      this.renderer.setRenderTarget(null)
      this.renderer.render(this.aoScene, this.aoCamera)
      this.renderer.shadowMap.autoUpdate = previousShadowAutoUpdate
      return
    }
    this.renderer.render(this.scene, this.camera)
    this.renderer.shadowMap.autoUpdate = previousShadowAutoUpdate
  }

  private tick = (timestamp: number) => {
    if (this.disposed) return
    const rawDeltaSeconds = Math.max(
      0.001,
      (timestamp - this.lastTimestamp) / 1000,
    )
    const deltaSeconds = Math.min(0.08, rawDeltaSeconds)
    const cycleDeltaSeconds = Math.min(2.0, rawDeltaSeconds)
    this.lastTimestamp = timestamp

    const motionScale = this.reducedMotion ? 0.2 : 1.0
    this.sharedUniforms.uTime.value += deltaSeconds * motionScale
    this.sharedUniforms.uBuildTime.value += deltaSeconds
    this.sharedUniforms.uBounceTime.value += deltaSeconds
    this.skyMaterial.uniforms.uTime.value = this.sharedUniforms.uTime.value
    this.waterMaterial.uniforms.uTime.value = this.sharedUniforms.uTime.value
    this.seabedMaterial.uniforms.uTime.value = this.sharedUniforms.uTime.value

    // Continuous automatic day-night cycle (or smooth blend when static/reduced motion)
    if (!this.staticTimeOfDay && !this.reducedMotion) {
      this.cycleProgress =
        (this.cycleProgress + cycleDeltaSeconds / TIME_CYCLE_DURATION_SECONDS)
        % 1
      this.sampleCyclePreset(this.cycleProgress, this.currentPreset)
    } else {
      const lockedPreset =
        LIGHTING_PRESETS[this.staticTimeOfDay ?? this.activeTimeOfDay]
      const blend = Math.min(1, deltaSeconds * 3.8)
      this.currentPreset.sunDirection
        .lerp(lockedPreset.sunDirection, blend)
        .normalize()
      this.currentPreset.sunColor.lerp(lockedPreset.sunColor, blend)
      this.currentPreset.sunIntensity +=
        (lockedPreset.sunIntensity - this.currentPreset.sunIntensity) * blend
      this.currentPreset.skyZenith.lerp(lockedPreset.skyZenith, blend)
      this.currentPreset.skyMid.lerp(lockedPreset.skyMid, blend)
      this.currentPreset.skyHorizon.lerp(lockedPreset.skyHorizon, blend)
      this.currentPreset.hemiSky.lerp(lockedPreset.hemiSky, blend)
      this.currentPreset.hemiGround.lerp(lockedPreset.hemiGround, blend)
      this.currentPreset.hemiIntensity +=
        (lockedPreset.hemiIntensity - this.currentPreset.hemiIntensity) * blend
      this.currentPreset.fillColor.lerp(lockedPreset.fillColor, blend)
      this.currentPreset.fillIntensity +=
        (lockedPreset.fillIntensity - this.currentPreset.fillIntensity) * blend
      this.currentPreset.waterShallow.lerp(lockedPreset.waterShallow, blend)
      this.currentPreset.waterDeep.lerp(lockedPreset.waterDeep, blend)
      this.currentPreset.foamColor.lerp(lockedPreset.foamColor, blend)
      this.currentPreset.sunDiscColor.lerp(lockedPreset.sunDiscColor, blend)
      this.currentPreset.fogDensity +=
        (lockedPreset.fogDensity - this.currentPreset.fogDensity) * blend
      this.currentPreset.twilightAmount +=
        (lockedPreset.twilightAmount - this.currentPreset.twilightAmount)
        * blend
      this.currentPreset.exposure +=
        (lockedPreset.exposure - this.currentPreset.exposure) * blend
    }
    this.applyLightingToScene()
    this.syncDarkThemeCallback()

    this.controls.update()
    this.updateAmbientEffects(deltaSeconds * motionScale)
    this.renderFrame()

    this.animationFrameId = requestAnimationFrame(this.tick)
  }

  private pickCellAtClientPoint(
    clientX: number,
    clientY: number,
  ): HoveredCellPayload | null {
    if (!this.pickingGrid || !this.currentModel) {
      return null
    }
    const rect = this.renderer.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null

    this.pointerNormalized.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.pointerNormalized.y = -((clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointerNormalized, this.camera)
    const cellIndex = pickCellFromSpatialGrid(
      this.pickingGrid,
      this.raycaster.ray.origin,
      this.raycaster.ray.direction,
    )
    if (cellIndex < 0) return null
    const cell = this.currentModel.cells[cellIndex]
    if (!cell || cell.kind === "water") return null

    return {
      cell,
      screenX: clientX - rect.left,
      screenY: clientY - rect.top,
    }
  }

  private handlePointerDown = (event: PointerEvent) => {
    this.pointerDownPoint = { x: event.clientX, y: event.clientY }
    this.isPointerDown = true
    this.isPointerDragging = false
  }

  private handlePointerMove = (event: PointerEvent) => {
    if (this.isPointerDown) {
      const moveDistance = Math.hypot(
        event.clientX - this.pointerDownPoint.x,
        event.clientY - this.pointerDownPoint.y,
      )
      if (moveDistance >= 4) {
        this.isPointerDragging = true
        return
      }
    }
    if (this.isPointerDragging) return

    const picked = this.pickCellAtClientPoint(event.clientX, event.clientY)
    const nextCellIndex = picked ? picked.cell.cellIndex : -1
    if (nextCellIndex === this.lastHoveredCellIndex) return
    this.lastHoveredCellIndex = nextCellIndex
    this.sharedUniforms.uHoverCellIndex.value = nextCellIndex
    this.renderer.domElement.style.cursor = picked ? "pointer" : "grab"
    this.onHoverCell?.(picked)
  }

  private handlePointerUp = (event: PointerEvent) => {
    const moveDistance = Math.hypot(
      event.clientX - this.pointerDownPoint.x,
      event.clientY - this.pointerDownPoint.y,
    )
    this.isPointerDown = false
    this.isPointerDragging = false
    if (moveDistance >= 5) return
    const picked = this.pickCellAtClientPoint(event.clientX, event.clientY)
    if (picked) {
      this.sharedUniforms.uBounceCellIndex.value = picked.cell.cellIndex
      this.sharedUniforms.uBounceTime.value = 0
      this.spawnRipple(
        picked.cell.quad.center.x,
        picked.cell.quad.center.z,
        1.45,
      )
      this.spawnPoofCluster(
        picked.cell.quad.center.x,
        0.55 + picked.cell.storyCount * 0.52,
        picked.cell.quad.center.z,
        0.65,
      )
      this.audio.playPlop(picked.cell.storyCount, 0.9)
      this.onSelectCell?.(picked)
    } else {
      this.onSelectCell?.(null)
    }
  }

  private handlePointerLeave = () => {
    this.isPointerDown = false
    this.isPointerDragging = false
    if (this.lastHoveredCellIndex === -1) return
    this.lastHoveredCellIndex = -1
    this.sharedUniforms.uHoverCellIndex.value = -1
    this.onHoverCell?.(null)
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault()
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
  }

  private handleContextRestored = () => {
    if (this.disposed) return
    this.handleResize()
    this.applyLightingToScene()
    if (this.animationFrameId === null) {
      this.lastTimestamp = performance.now()
      this.animationFrameId = requestAnimationFrame(this.tick)
    }
  }

  private handleResize = () => {
    if (this.disposed) return
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)

    const pixelRatio = this.renderer.getPixelRatio()
    if (this.reflectionRenderTarget) {
      const refWidth = Math.max(1, Math.floor(width * pixelRatio * 0.5))
      const refHeight = Math.max(1, Math.floor(height * pixelRatio * 0.5))
      this.reflectionRenderTarget.setSize(refWidth, refHeight)
    }

    if (this.refractionRenderTarget) {
      const refractWidth = Math.max(1, Math.floor(width * pixelRatio))
      const refractHeight = Math.max(1, Math.floor(height * pixelRatio))
      this.refractionRenderTarget.setSize(refractWidth, refractHeight)
    }

    if (this.sceneRenderTarget && this.aoMaterial) {
      const targetWidth = Math.max(1, Math.floor(width * pixelRatio))
      const targetHeight = Math.max(1, Math.floor(height * pixelRatio))
      this.sceneRenderTarget.setSize(targetWidth, targetHeight)
      this.aoMaterial.uniforms.uResolution.value.set(targetWidth, targetHeight)
    }
  }

  getActiveTimeOfDay(): TimeOfDayPreset {
    return this.activeTimeOfDay
  }

  exportPngDataUrl(): string {
    this.renderFrame()
    return this.renderer.domElement.toDataURL("image/png")
  }

  dispose() {
    this.disposed = true
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
    this.resizeObserver?.disconnect()
    this.renderer.domElement.removeEventListener(
      "pointerdown",
      this.handlePointerDown,
    )
    this.renderer.domElement.removeEventListener(
      "pointermove",
      this.handlePointerMove,
    )
    this.renderer.domElement.removeEventListener(
      "pointerup",
      this.handlePointerUp,
    )
    this.renderer.domElement.removeEventListener(
      "pointerleave",
      this.handlePointerLeave,
    )
    this.renderer.domElement.removeEventListener(
      "webglcontextlost",
      this.handleContextLost,
    )
    this.renderer.domElement.removeEventListener(
      "webglcontextrestored",
      this.handleContextRestored,
    )

    this.controls.dispose()
    this.audio.dispose()

    this.clearActiveTownMeshes()
    disposeInstancePrototypeRegistry(this.instancePrototypes)
    for (const texture of this.textures) {
      texture.dispose()
    }
    for (const material of Object.values(this.materials)) {
      material.dispose()
    }
    this.sharedDepthMaterial.dispose()
    this.skyMaterial.dispose()
    this.seabedMaterial.dispose()
    this.waterMaterial.dispose()
    this.rippleMaterial?.dispose()
    this.seabedMesh.geometry.dispose()
    this.waterMesh.geometry.dispose()
    this.placeholderSdfTexture.dispose()
    this.placeholderReflectionTexture.dispose()
    this.placeholderRefractionColorTexture.dispose()
    this.placeholderRefractionDepthTexture.dispose()
    this.reflectionRenderTarget?.dispose()
    this.refractionRenderTarget?.depthTexture?.dispose()
    this.refractionRenderTarget?.dispose()
    this.sceneRenderTarget?.dispose()
    this.aoMaterial?.dispose()
    this.renderer.dispose()
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement)
    }
  }
}
