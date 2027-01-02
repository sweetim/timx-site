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
