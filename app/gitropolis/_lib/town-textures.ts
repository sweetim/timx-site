import * as THREE from "three"
import { createSeededRandom } from "./town-grid"
import type { PackedCoastlineSignedDistanceField } from "./town-packed-types"
import type { Point2D, TownModel } from "./town-types"

const SIGNED_DISTANCE_MAX_WORLD = 9.0
const SIGNED_DISTANCE_FINE_MIN_WORLD = -1.5
const SIGNED_DISTANCE_FINE_MAX_WORLD = 3.0

export type CoastlineSignedDistanceField = {
  texture: THREE.DataTexture
  worldHalfExtent: number
  maxDistanceWorld: number
  fineMinWorld: number
  fineMaxWorld: number
  resolution: number
}

function hash2D(x: number, y: number, seed: number): number {
  let value =
    Math.imul(x, 374761393)
    + Math.imul(y, 668265263)
    + Math.imul(seed, 1442695041)
  value = (value ^ (value >>> 13)) >>> 0
  value = Math.imul(value, 1274126177) >>> 0
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296
}

export function createStuccoBumpTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Could not create stucco bump canvas context")
  }

  const imageData = context.createImageData(size, size)
  const pixels = imageData.data
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const coarse = hash2D(Math.floor(x / 8), Math.floor(y / 8), 11)
      const medium = hash2D(Math.floor(x / 3), Math.floor(y / 3), 29)
      const fine = hash2D(x, y, 71)
      const wave =
        0.5 + 0.5 * Math.sin(x * 0.11 + y * 0.07) * Math.cos(y * 0.09)
      const height = coarse * 0.34 + medium * 0.28 + fine * 0.2 + wave * 0.18
      const byteValue = Math.max(0, Math.min(255, Math.round(height * 255)))
      const offset = (y * size + x) * 4
      pixels[offset] = byteValue
      pixels[offset + 1] = byteValue
      pixels[offset + 2] = byteValue
      pixels[offset + 3] = 255
    }
  }
  context.putImageData(imageData, 0, 0)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.5, 1.5)
  texture.needsUpdate = true
  return texture
}

export function createRoofTileBumpTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Could not create roof tile bump canvas context")
  }

  context.fillStyle = "#484848"
  context.fillRect(0, 0, size, size)

  const random = createSeededRandom(31337)
  const rowCount = 12
  const columnCount = 12
  const rowHeight = size / rowCount
  const columnWidth = size / columnCount

  for (let row = 0; row < rowCount; row++) {
    const offsetX = row % 2 === 0 ? 0 : columnWidth * 0.5
    for (let column = -1; column <= columnCount; column++) {
      const centerX = column * columnWidth + offsetX
      const centerY = row * rowHeight
      const shade = 155 + Math.floor((random() - 0.5) * 42)
      const gradient = context.createLinearGradient(
        centerX,
        centerY,
        centerX,
        centerY + rowHeight,
      )
      gradient.addColorStop(
        0,
        `rgb(${shade - 55}, ${shade - 55}, ${shade - 55})`,
      )
      gradient.addColorStop(
        0.7,
        `rgb(${shade + 24}, ${shade + 24}, ${shade + 24})`,
      )
      gradient.addColorStop(
        1,
        `rgb(${shade - 70}, ${shade - 70}, ${shade - 70})`,
      )
      context.fillStyle = gradient
      context.beginPath()
      context.roundRect(
        centerX + 1,
        centerY + 1,
        columnWidth - 2,
        rowHeight - 1.5,
        [2, 2, 6, 6],
      )
      context.fill()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.3, 1.3)
  texture.needsUpdate = true
  return texture
}

export function createLimestoneBumpTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Could not create limestone bump canvas context")
  }

  context.fillStyle = "#525252"
  context.fillRect(0, 0, size, size)

  const random = createSeededRandom(8201)
  const rowCount = 8
  const rowHeight = size / rowCount

  for (let row = 0; row < rowCount; row++) {
    let cursorX = row % 2 === 0 ? 0 : -20
    while (cursorX < size + 24) {
      const blockWidth = 34 + random() * 28
      const tone = 165 + Math.floor((random() - 0.5) * 48)
      context.fillStyle = `rgb(${tone}, ${tone}, ${tone})`
      context.beginPath()
      context.roundRect(
        cursorX + 2,
        row * rowHeight + 2,
        blockWidth - 4,
        rowHeight - 4,
        3,
      )
      context.fill()
      cursorX += blockWidth
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.4, 1.4)
  texture.needsUpdate = true
  return texture
}

export function createArchitecturalPanelBumpTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Could not create architectural panel bump canvas context")
  }

  // Deep recessed metallic panel seams
  context.fillStyle = "#343434"
  context.fillRect(0, 0, size, size)

  const random = createSeededRandom(55903)
  const rowCount = 4
  const columnCount = 4
  const rowHeight = size / rowCount
  const columnWidth = size / columnCount

  for (let row = 0; row < rowCount; row++) {
    for (let column = 0; column < columnCount; column++) {
      const x = column * columnWidth
      const y = row * rowHeight
      const tone = 158 + Math.floor((random() - 0.5) * 34)
      context.fillStyle = `rgb(${tone}, ${tone}, ${tone})`
      context.fillRect(x + 2, y + 2, columnWidth - 4, rowHeight - 4)

      // Subtle beveled top edge catchlight
      context.fillStyle = `rgb(${Math.min(255, tone + 28)}, ${Math.min(255, tone + 28)}, ${Math.min(255, tone + 28)})`
      context.fillRect(x + 3, y + 3, columnWidth - 6, 3)

      // Fine ribbed architectural ventilation / seam striations
      context.fillStyle = `rgb(${Math.max(40, tone - 24)}, ${Math.max(40, tone - 24)}, ${Math.max(40, tone - 24)})`
      if ((row + column) % 3 === 0) {
        for (
          let ventOffset = 14;
          ventOffset < rowHeight - 10;
          ventOffset += 8
        ) {
          context.fillRect(x + 8, y + ventOffset, columnWidth - 16, 2)
        }
      } else {
        context.fillRect(x + 4, y + rowHeight * 0.5, columnWidth - 8, 2)
      }

      // Corner fastener rivets
      context.fillStyle = `rgb(${Math.min(255, tone + 40)}, ${Math.min(255, tone + 40)}, ${Math.min(255, tone + 40)})`
      context.fillRect(x + 6, y + 6, 3, 3)
      context.fillRect(x + columnWidth - 9, y + 6, 3, 3)
      context.fillRect(x + 6, y + rowHeight - 9, 3, 3)
      context.fillRect(x + columnWidth - 9, y + rowHeight - 9, 3, 3)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.5, 1.5)
  texture.needsUpdate = true
  return texture
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function smoothstepUnit(edge0: number, edge1: number, value: number): number {
  const t = clampUnit((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function wrapCell(value: number, cellCount: number): number {
  const remainder = value % cellCount
  return remainder < 0 ? remainder + cellCount : remainder
}

function sampleToroidalValueNoise(
  u: number,
  v: number,
  cellCount: number,
  seed: number,
): number {
  const scaledX = u * cellCount
  const scaledY = v * cellCount
  const cellX = Math.floor(scaledX)
  const cellY = Math.floor(scaledY)
  const localX = scaledX - cellX
  const localY = scaledY - cellY
  const smoothX = localX * localX * (3 - 2 * localX)
  const smoothY = localY * localY * (3 - 2 * localY)

  const x0 = wrapCell(cellX, cellCount)
  const x1 = wrapCell(cellX + 1, cellCount)
  const y0 = wrapCell(cellY, cellCount)
  const y1 = wrapCell(cellY + 1, cellCount)

  const a = hash2D(x0, y0, seed)
  const b = hash2D(x1, y0, seed)
  const c = hash2D(x0, y1, seed)
  const d = hash2D(x1, y1, seed)
  const top = a + (b - a) * smoothX
  const bottom = c + (d - c) * smoothX
  return top + (bottom - top) * smoothY
}

function sampleToroidalVoronoi(
  u: number,
  v: number,
  cellCount: number,
  seed: number,
): { f1: number; f2: number; edge: number; cellHash: number } {
  const scaledX = u * cellCount
  const scaledY = v * cellCount
  const baseCellX = Math.floor(scaledX)
  const baseCellY = Math.floor(scaledY)
  const localX = scaledX - baseCellX
  const localY = scaledY - baseCellY

  let f1 = 10
  let f2 = 10
  let closestHash = 0

  for (let offsetY = -1; offsetY <= 1; offsetY++) {
    for (let offsetX = -1; offsetX <= 1; offsetX++) {
      const wrappedX = wrapCell(baseCellX + offsetX, cellCount)
      const wrappedY = wrapCell(baseCellY + offsetY, cellCount)
      const featureX = offsetX + 0.14 + hash2D(wrappedX, wrappedY, seed) * 0.72
      const featureY =
        offsetY + 0.14 + hash2D(wrappedX, wrappedY, seed + 19) * 0.72
      const deltaX = featureX - localX
      const deltaY = featureY - localY
      const distance = Math.hypot(deltaX, deltaY)

      if (distance < f1) {
        f2 = f1
        f1 = distance
        closestHash = hash2D(wrappedX, wrappedY, seed + 47)
      } else if (distance < f2) {
        f2 = distance
      }
    }
  }

  return { f1, f2, edge: f2 - f1, cellHash: closestHash }
}

/**
 * Generates a seamless toroidal 4-channel water detail texture:
 * - R: multi-scale Voronoi cellular sea-foam lace & frothy bubble clusters
 * - G: sharp Voronoi caustic filament network
 * - B: crisp micro-bubble spray & foam speckle dots
 * - A: sunlit seabed sand ripples, submerged reef pebbles & organic patches
 */
export function createWaterDetailTexture(size = 256): THREE.DataTexture {
  const pixels = new Uint8Array(size * size * 4)

  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size

      // R: bubbly cellular sea-foam lace & clustered froth
      const coarseCells = sampleToroidalVoronoi(u, v, 14, 17)
      const fineCells = sampleToroidalVoronoi(u, v, 34, 53)
      const patch =
        sampleToroidalValueNoise(u, v, 7, 91) * 0.62
        + sampleToroidalValueNoise(u, v, 15, 137) * 0.38
      const coarseWeb = smoothstepUnit(0.24, 0.0, coarseCells.edge)
      const fineWeb = smoothstepUnit(0.28, 0.0, fineCells.edge)
      const bubblePuffs =
        smoothstepUnit(0.46, 0.12, fineCells.f1)
        * (0.55 + 0.45 * fineCells.cellHash)
      const foamLace = clampUnit(
        coarseWeb * 0.46
          + fineWeb * 0.38
          + bubblePuffs * 0.34
          + (patch - 0.5) * 0.34,
      )

      // G: sharp Voronoi caustic filament network
      const causticPrimary = sampleToroidalVoronoi(u, v, 11, 211)
      const causticSecondary = sampleToroidalVoronoi(u, v, 19, 277)
      const netPrimary = Math.pow(clampUnit(1 - causticPrimary.edge * 3.0), 2.6)
      const netSecondary = Math.pow(
        clampUnit(1 - causticSecondary.edge * 3.4),
        2.8,
      )
      const caustics = clampUnit(netPrimary * 0.72 + netSecondary * 0.55)

      // B: crisp fine white micro-bubbles & surf spray dots
      const microPrimary = sampleToroidalVoronoi(u, v, 64, 353)
      const microSecondary = sampleToroidalVoronoi(u, v, 96, 419)
      const dotPrimary =
        smoothstepUnit(0.42, 0.10, microPrimary.f1)
        * (0.45 + 0.55 * microPrimary.cellHash)
      const dotSecondary =
        smoothstepUnit(0.36, 0.08, microSecondary.f1)
        * (0.35 + 0.65 * microSecondary.cellHash)
      const bubbleSpeckle = clampUnit(Math.max(dotPrimary, dotSecondary * 0.85))

      // A: sunlit seabed sand ripples, submerged reef pebbles & organic patches
      const broadSand = sampleToroidalValueNoise(u, v, 6, 509)
      const rippleWarp = sampleToroidalValueNoise(u, v, 10, 563) * 0.9
      const sandRipples =
        0.5 + 0.5 * Math.sin((u * 10 + v * 6 + rippleWarp) * Math.PI * 2)
      const pebbles = sampleToroidalVoronoi(u, v, 24, 617)
      const pebbleMask =
        smoothstepUnit(0.28, 0.11, pebbles.f1)
        * (pebbles.cellHash > 0.62 ? 1.0 : 0.0)
      const reefPatch = smoothstepUnit(
        0.56,
        0.80,
        sampleToroidalValueNoise(u, v, 8, 701),
      )
      const seabedDetail = clampUnit(
        0.58
          + (broadSand - 0.5) * 0.24
          + (sandRipples - 0.5) * 0.14
          - pebbleMask * 0.34
          - reefPatch * 0.24,
      )

      const offset = (y * size + x) * 4
      pixels[offset] = Math.round(foamLace * 255)
      pixels[offset + 1] = Math.round(caustics * 255)
      pixels[offset + 2] = Math.round(bubbleSpeckle * 255)
      pixels[offset + 3] = Math.round(seabedDetail * 255)
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.colorSpace = THREE.NoColorSpace
  texture.needsUpdate = true
  return texture
}

function isPointInsideQuad(
  pointX: number,
  pointZ: number,
  corners: [Point2D, Point2D, Point2D, Point2D],
): boolean {
  let hasPositive = false
  let hasNegative = false
  for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
    const start = corners[edgeIndex]
    const end = corners[(edgeIndex + 1) % 4]
    const cross =
      (end.x - start.x) * (pointZ - start.z)
      - (end.z - start.z) * (pointX - start.x)
    if (cross > 0) hasPositive = true
    if (cross < 0) hasNegative = true
    if (hasPositive && hasNegative) return false
  }
  return true
}

/**
 * Exact 1D squared Euclidean distance transform (Felzenszwalb-Huttenlocher)
 * used in two passes for an exact O(N^2) 2D signed distance field.
 */
function transformDistance1D(
  input: Float32Array,
  length: number,
  output: Float32Array,
  parabolaIndices: Int32Array,
  boundaries: Float32Array,
  nearestIndices: Int32Array | null = null,
) {
  let parabolaCount = 0
  parabolaIndices[0] = 0
  boundaries[0] = -1e20
  boundaries[1] = 1e20

  for (let index = 1; index < length; index++) {
    let intersection = 0
    while (true) {
      const top = parabolaIndices[parabolaCount]
      intersection =
        (input[index] + index * index - (input[top] + top * top))
        / (2 * index - 2 * top)
      if (intersection > boundaries[parabolaCount] || parabolaCount === 0) {
        break
      }
      parabolaCount -= 1
    }
    parabolaCount += 1
    parabolaIndices[parabolaCount] = index
    boundaries[parabolaCount] = intersection
    boundaries[parabolaCount + 1] = 1e20
  }

  let cursor = 0
  for (let index = 0; index < length; index++) {
    while (boundaries[cursor + 1] < index) {
      cursor += 1
    }
    const nearestParabolaIndex = parabolaIndices[cursor]
    const delta = index - nearestParabolaIndex
    output[index] = delta * delta + input[nearestParabolaIndex]
    if (nearestIndices) {
      nearestIndices[index] = nearestParabolaIndex
    }
  }
}

function computeOutsideDistanceAndRevealField2D(
  landMask: Uint8Array,
  landRevealOrder: Float32Array,
  resolution: number,
): { distances: Float32Array; nearestRevealOrder: Float32Array } {
  const infinite = 1e12
  const total = resolution * resolution
  const field = new Float32Array(total)
  const columnRevealOrder = new Float32Array(total)
  const nearestRevealOrder = new Float32Array(total)

  for (let index = 0; index < total; index++) {
    field[index] = landMask[index] === 1 ? 0 : infinite
  }

  const lineInput = new Float32Array(resolution)
  const lineOutput = new Float32Array(resolution)
  const parabolaIndices = new Int32Array(resolution)
  const boundaries = new Float32Array(resolution + 1)
  const nearestIndices = new Int32Array(resolution)

  for (let columnIndex = 0; columnIndex < resolution; columnIndex++) {
    for (let rowIndex = 0; rowIndex < resolution; rowIndex++) {
      lineInput[rowIndex] = field[rowIndex * resolution + columnIndex]
    }
    transformDistance1D(
      lineInput,
      resolution,
      lineOutput,
      parabolaIndices,
      boundaries,
      nearestIndices,
    )
    for (let rowIndex = 0; rowIndex < resolution; rowIndex++) {
      const pixelIndex = rowIndex * resolution + columnIndex
      field[pixelIndex] = lineOutput[rowIndex]
      columnRevealOrder[pixelIndex] =
        landRevealOrder[nearestIndices[rowIndex] * resolution + columnIndex]
    }
  }

  for (let rowIndex = 0; rowIndex < resolution; rowIndex++) {
    const rowOffset = rowIndex * resolution
    for (let columnIndex = 0; columnIndex < resolution; columnIndex++) {
      lineInput[columnIndex] = field[rowOffset + columnIndex]
    }
    transformDistance1D(
      lineInput,
      resolution,
      lineOutput,
      parabolaIndices,
      boundaries,
      nearestIndices,
    )
    for (let columnIndex = 0; columnIndex < resolution; columnIndex++) {
      const pixelIndex = rowOffset + columnIndex
      field[pixelIndex] = Math.sqrt(lineOutput[columnIndex])
      nearestRevealOrder[pixelIndex] =
        columnRevealOrder[rowOffset + nearestIndices[columnIndex]]
    }
  }

  return { distances: field, nearestRevealOrder }
}

function blurScalarField2D(
  source: Float32Array,
  resolution: number,
  radiusPixels: number,
  passes: number,
): Float32Array {
  if (radiusPixels <= 0 || passes <= 0) {
    return source.slice()
  }

  const current = source.slice()
  const scratch = new Float32Array(source.length)
  const windowSize = radiusPixels * 2 + 1
  const lastIndex = resolution - 1

  for (let passIndex = 0; passIndex < passes; passIndex++) {
    for (let rowIndex = 0; rowIndex < resolution; rowIndex++) {
      const rowOffset = rowIndex * resolution
      let windowSum = 0
      for (let offset = -radiusPixels; offset <= radiusPixels; offset++) {
        const clampedColumn = Math.max(0, Math.min(lastIndex, offset))
        windowSum += current[rowOffset + clampedColumn]
      }
      for (let columnIndex = 0; columnIndex < resolution; columnIndex++) {
        scratch[rowOffset + columnIndex] = windowSum / windowSize
        const outgoingColumn = Math.max(0, columnIndex - radiusPixels)
        const incomingColumn = Math.min(
          lastIndex,
          columnIndex + radiusPixels + 1,
        )
        windowSum +=
          current[rowOffset + incomingColumn]
          - current[rowOffset + outgoingColumn]
      }
    }

    for (let columnIndex = 0; columnIndex < resolution; columnIndex++) {
      let windowSum = 0
      for (let offset = -radiusPixels; offset <= radiusPixels; offset++) {
        const clampedRow = Math.max(0, Math.min(lastIndex, offset))
        windowSum += scratch[clampedRow * resolution + columnIndex]
      }
      for (let rowIndex = 0; rowIndex < resolution; rowIndex++) {
        current[rowIndex * resolution + columnIndex] = windowSum / windowSize
        const outgoingRow = Math.max(0, rowIndex - radiusPixels)
        const incomingRow = Math.min(lastIndex, rowIndex + radiusPixels + 1)
        windowSum +=
          scratch[incomingRow * resolution + columnIndex]
          - scratch[outgoingRow * resolution + columnIndex]
      }
    }
  }

  return current
}

function computeDistanceField2D(
  gridMask: Uint8Array,
  targetValue: number,
  resolution: number,
): Float32Array {
  const infinite = 1e12
  const total = resolution * resolution
  const field = new Float32Array(total)
  for (let index = 0; index < total; index++) {
    field[index] = gridMask[index] === targetValue ? 0 : infinite
  }

  const lineInput = new Float32Array(resolution)
  const lineOutput = new Float32Array(resolution)
  const parabolaIndices = new Int32Array(resolution)
  const boundaries = new Float32Array(resolution + 1)

  for (let x = 0; x < resolution; x++) {
    for (let y = 0; y < resolution; y++) {
      lineInput[y] = field[y * resolution + x]
    }
    transformDistance1D(
      lineInput,
      resolution,
      lineOutput,
      parabolaIndices,
      boundaries,
    )
    for (let y = 0; y < resolution; y++) {
      field[y * resolution + x] = lineOutput[y]
    }
  }

  for (let y = 0; y < resolution; y++) {
    const rowOffset = y * resolution
    for (let x = 0; x < resolution; x++) {
      lineInput[x] = field[rowOffset + x]
    }
    transformDistance1D(
      lineInput,
      resolution,
      lineOutput,
      parabolaIndices,
      boundaries,
    )
    for (let x = 0; x < resolution; x++) {
      field[rowOffset + x] = Math.sqrt(lineOutput[x])
    }
  }

  return field
}

export function computeCoastlineSignedDistanceFieldData(
  model: TownModel,
  resolution = 384,
): PackedCoastlineSignedDistanceField {
  const worldHalfExtent = Math.ceil(model.boundsRadius + 6.5)
  const worldSpan = worldHalfExtent * 2
  const cellWorldSize = worldSpan / resolution
  const landMask = new Uint8Array(resolution * resolution)
  const landRevealOrder = new Float32Array(resolution * resolution)
  landRevealOrder.fill(1)

  for (const cell of model.cells) {
    if (cell.kind === "water") continue
    let minX = Infinity
    let maxX = -Infinity
    let minZ = Infinity
    let maxZ = -Infinity
    for (const corner of cell.quad.corners) {
      if (corner.x < minX) minX = corner.x
      if (corner.x > maxX) maxX = corner.x
      if (corner.z < minZ) minZ = corner.z
      if (corner.z > maxZ) maxZ = corner.z
    }

    const startPixelX = Math.max(
      0,
      Math.floor(((minX + worldHalfExtent) / worldSpan) * resolution) - 1,
    )
    const endPixelX = Math.min(
      resolution - 1,
      Math.ceil(((maxX + worldHalfExtent) / worldSpan) * resolution) + 1,
    )
    const startPixelZ = Math.max(
      0,
      Math.floor(((minZ + worldHalfExtent) / worldSpan) * resolution) - 1,
    )
    const endPixelZ = Math.min(
      resolution - 1,
      Math.ceil(((maxZ + worldHalfExtent) / worldSpan) * resolution) + 1,
    )

    for (let pixelZ = startPixelZ; pixelZ <= endPixelZ; pixelZ++) {
      const worldZ = ((pixelZ + 0.5) / resolution) * worldSpan - worldHalfExtent
      const rowOffset = pixelZ * resolution
      for (let pixelX = startPixelX; pixelX <= endPixelX; pixelX++) {
        const pixelIndex = rowOffset + pixelX
        if (
          landMask[pixelIndex] === 1
          && landRevealOrder[pixelIndex] <= cell.revealOrder
        ) {
          continue
        }
        const worldX =
          ((pixelX + 0.5) / resolution) * worldSpan - worldHalfExtent
        if (isPointInsideQuad(worldX, worldZ, cell.quad.corners)) {
          landMask[pixelIndex] = 1
          if (cell.revealOrder < landRevealOrder[pixelIndex]) {
            landRevealOrder[pixelIndex] = cell.revealOrder
          }
        }
      }
    }
  }

  const { distances: outsideDistancePixels, nearestRevealOrder } =
    computeOutsideDistanceAndRevealField2D(
      landMask,
      landRevealOrder,
      resolution,
    )
  const insideDistancePixels = computeDistanceField2D(landMask, 0, resolution)
  const blurRadiusPixels = Math.max(
    2,
    Math.min(8, Math.round(0.45 / cellWorldSize)),
  )
  const softRevealOrder = blurScalarField2D(
    nearestRevealOrder,
    resolution,
    blurRadiusPixels,
    2,
  )

  const rgba = new Uint8Array(resolution * resolution * 4)
  const fineSpan =
    SIGNED_DISTANCE_FINE_MAX_WORLD - SIGNED_DISTANCE_FINE_MIN_WORLD
  for (let index = 0; index < resolution * resolution; index++) {
    const signedWorld =
      landMask[index] === 1
        ? -Math.max(0, insideDistancePixels[index] - 0.5) * cellWorldSize
        : Math.max(0, outsideDistancePixels[index] - 0.5) * cellWorldSize
    const normalizedFine = Math.max(
      0,
      Math.min(1, (signedWorld - SIGNED_DISTANCE_FINE_MIN_WORLD) / fineSpan),
    )
    const normalizedWide = Math.max(
      0,
      Math.min(1, 0.5 + signedWorld / (2 * SIGNED_DISTANCE_MAX_WORLD)),
    )
    const exactRevealOrder = Math.max(0, Math.min(1, nearestRevealOrder[index]))
    const offshoreBlend = Math.max(0, Math.min(1, (signedWorld - 0.2) / 0.55))
    const offshoreRevealOrder = Math.max(
      0,
      Math.min(
        1,
        exactRevealOrder
          + (softRevealOrder[index] - exactRevealOrder) * offshoreBlend,
      ),
    )
    const fineByte = Math.round(normalizedFine * 255)
    const wideByte = Math.round(normalizedWide * 255)
    const exactRevealByte = Math.min(255, Math.ceil(exactRevealOrder * 255))
    const offshoreRevealByte = Math.min(
      255,
      Math.ceil(offshoreRevealOrder * 255),
    )
    const pixelOffset = index * 4
    rgba[pixelOffset] = fineByte
    rgba[pixelOffset + 1] = wideByte
    rgba[pixelOffset + 2] = exactRevealByte
    rgba[pixelOffset + 3] = offshoreRevealByte
  }

  return {
    rgba,
    worldHalfExtent,
    maxDistanceWorld: SIGNED_DISTANCE_MAX_WORLD,
    fineMinWorld: SIGNED_DISTANCE_FINE_MIN_WORLD,
    fineMaxWorld: SIGNED_DISTANCE_FINE_MAX_WORLD,
    resolution,
  }
}

export function createCoastlineSignedDistanceFieldTexture(
  data: PackedCoastlineSignedDistanceField,
): CoastlineSignedDistanceField {
  const texture = new THREE.DataTexture(
    data.rgba,
    data.resolution,
    data.resolution,
    THREE.RGBAFormat,
  )
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.flipY = false
  texture.premultiplyAlpha = false
  texture.needsUpdate = true

  return {
    texture,
    worldHalfExtent: data.worldHalfExtent,
    maxDistanceWorld: data.maxDistanceWorld,
    fineMinWorld: data.fineMinWorld,
    fineMaxWorld: data.fineMaxWorld,
    resolution: data.resolution,
  }
}

export function buildCoastlineSignedDistanceField(
  model: TownModel,
  resolution = 384,
): CoastlineSignedDistanceField {
  return createCoastlineSignedDistanceFieldTexture(
    computeCoastlineSignedDistanceFieldData(model, resolution),
  )
}
