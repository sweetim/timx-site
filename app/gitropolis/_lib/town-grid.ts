import type { Point2D, QuadCell, TownGrid } from "./town-types"

const HEX_RING_COUNT = 6
const HEX_SPACING = 2.02
const TARGET_QUAD_EDGE_LENGTH = 1.48
const RELAXATION_ITERATIONS = 24
const RELAXATION_BLEND = 0.36
const RIM_RELAXATION_BLEND = 0.14

export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

function edgeKey(firstVertex: number, secondVertex: number): string {
  return firstVertex < secondVertex
    ? `${firstVertex}_${secondVertex}`
    : `${secondVertex}_${firstVertex}`
}

function computePolygonSignedArea(
  vertices: Point2D[],
  indices: number[],
): number {
  let areaSum = 0
  for (let index = 0; index < indices.length; index++) {
    const current = vertices[indices[index]]
    const next = vertices[indices[(index + 1) % indices.length]]
    areaSum += current.x * next.z - next.x * current.z
  }
  return areaSum * 0.5
}

/**
 * Ensures visually counter-clockwise winding when viewed from +Y onto XZ
 * (in Three.js right-handed space, signedArea < 0 produces +Y face normals
 * and cross(edgeTangent, up) outward side normals).
 */
function ensureUpwardWinding(vertices: Point2D[], indices: number[]): number[] {
  if (computePolygonSignedArea(vertices, indices) > 0) {
    return [...indices].reverse()
  }
  return indices
}

function computeCentroid(vertices: Point2D[], indices: number[]): Point2D {
  let sumX = 0
  let sumZ = 0
  for (const vertexIndex of indices) {
    sumX += vertices[vertexIndex].x
    sumZ += vertices[vertexIndex].z
  }
  const divisor = Math.max(1, indices.length)
  return { x: sumX / divisor, z: sumZ / divisor }
}

export function computeHexRingCountForCells(
  targetCellCount: number,
  minimumRings = 4,
  maximumRings = 26,
): number {
  const requiredGridCells = Math.ceil(targetCellCount * 1.24)
  const estimatedRings = Math.ceil(Math.sqrt(requiredGridCells / 12.2))
  return Math.min(maximumRings, Math.max(minimumRings, estimatedRings))
}

/**
 * Generates an organic irregular relaxed quad mesh inspired by Townscaper:
 * 1. Hexagonal equilateral triangle disc
 * 2. Random greedy triangle-to-quad pairing
 * 3. Midpoint + centroid subdivision (every face becomes strictly convex quad)
 * 4. Squarifying Laplacian relaxation so quads stay plump and gracefully curved
 */
export function generateTownGrid(
  seed: number,
  hexRingCount = HEX_RING_COUNT,
): TownGrid {
  const random = createSeededRandom(seed)
  const vertices: Point2D[] = []
  const vertexByAxialKey = new Map<string, number>()

  const getOrCreateHexVertex = (axialQ: number, axialR: number): number => {
    const key = `${axialQ}_${axialR}`
    const existing = vertexByAxialKey.get(key)
    if (existing !== undefined) return existing

    const ringDistance = Math.max(
      Math.abs(axialQ),
      Math.abs(axialR),
      Math.abs(axialQ + axialR),
    )
    let x = HEX_SPACING * (axialQ + axialR * 0.5)
    let z = HEX_SPACING * (axialR * (Math.sqrt(3) * 0.5))

    if (ringDistance > 0 && ringDistance < hexRingCount) {
      x += (random() - 0.5) * HEX_SPACING * 0.14
      z += (random() - 0.5) * HEX_SPACING * 0.14
    } else if (ringDistance === hexRingCount) {
      const radialLength = Math.hypot(x, z)
      if (radialLength > 0.001) {
        const radialScale = 1 + (random() - 0.5) * 0.12
        x *= radialScale
        z *= radialScale
      }
    }

    const vertexIndex = vertices.length
    vertices.push({ x, z })
    vertexByAxialKey.set(key, vertexIndex)
    return vertexIndex
  }

  for (let axialQ = -hexRingCount; axialQ <= hexRingCount; axialQ++) {
    const minR = Math.max(-hexRingCount, -axialQ - hexRingCount)
    const maxR = Math.min(hexRingCount, -axialQ + hexRingCount)
    for (let axialR = minR; axialR <= maxR; axialR++) {
      getOrCreateHexVertex(axialQ, axialR)
    }
  }

  const triangles: [number, number, number][] = []
  const tryAddTriangle = (
    firstKey: string,
    secondKey: string,
    thirdKey: string,
  ) => {
    const first = vertexByAxialKey.get(firstKey)
    const second = vertexByAxialKey.get(secondKey)
    const third = vertexByAxialKey.get(thirdKey)
    if (first === undefined || second === undefined || third === undefined) {
      return
    }
    const oriented = ensureUpwardWinding(vertices, [first, second, third])
    triangles.push([oriented[0], oriented[1], oriented[2]])
  }

  for (let axialQ = -hexRingCount; axialQ <= hexRingCount; axialQ++) {
    for (let axialR = -hexRingCount; axialR <= hexRingCount; axialR++) {
      tryAddTriangle(
        `${axialQ}_${axialR}`,
        `${axialQ + 1}_${axialR}`,
        `${axialQ}_${axialR + 1}`,
      )
      tryAddTriangle(
        `${axialQ + 1}_${axialR}`,
        `${axialQ + 1}_${axialR - 1}`,
        `${axialQ}_${axialR}`,
      )
    }
  }

  const edgeToTriangles = new Map<string, number[]>()
  for (
    let triangleIndex = 0;
    triangleIndex < triangles.length;
    triangleIndex++
  ) {
    const triangle = triangles[triangleIndex]
    for (let localEdge = 0; localEdge < 3; localEdge++) {
      const key = edgeKey(triangle[localEdge], triangle[(localEdge + 1) % 3])
      const list = edgeToTriangles.get(key)
      if (list) {
        list.push(triangleIndex)
      } else {
        edgeToTriangles.set(key, [triangleIndex])
      }
    }
  }

  const pairedTriangleFlags = new Uint8Array(triangles.length)
  const interiorEdges = Array.from(edgeToTriangles.entries()).filter(
    ([, ownerList]) => ownerList.length === 2,
  )

  for (let index = interiorEdges.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1))
    const temporary = interiorEdges[index]
    interiorEdges[index] = interiorEdges[swapIndex]
    interiorEdges[swapIndex] = temporary
  }

  const polygons: number[][] = []
  for (const [key, ownerList] of interiorEdges) {
    const [firstTriangleIndex, secondTriangleIndex] = ownerList
    if (
      pairedTriangleFlags[firstTriangleIndex]
      || pairedTriangleFlags[secondTriangleIndex]
    ) {
      continue
    }
    const [startText, endText] = key.split("_")
    const sharedStart = Number(startText)
    const sharedEnd = Number(endText)

    const firstTriangle = triangles[firstTriangleIndex]
    const secondTriangle = triangles[secondTriangleIndex]
    const firstOpposite = firstTriangle.find(
      (vertexIndex) => vertexIndex !== sharedStart && vertexIndex !== sharedEnd,
    )
    const secondOpposite = secondTriangle.find(
      (vertexIndex) => vertexIndex !== sharedStart && vertexIndex !== sharedEnd,
    )
    if (firstOpposite === undefined || secondOpposite === undefined) continue

    const candidateQuad = ensureUpwardWinding(vertices, [
      sharedStart,
      firstOpposite,
      sharedEnd,
      secondOpposite,
    ])
    pairedTriangleFlags[firstTriangleIndex] = 1
    pairedTriangleFlags[secondTriangleIndex] = 1
    polygons.push(candidateQuad)
  }

  for (
    let triangleIndex = 0;
    triangleIndex < triangles.length;
    triangleIndex++
  ) {
    if (!pairedTriangleFlags[triangleIndex]) {
      polygons.push([...triangles[triangleIndex]])
    }
  }

  // Subdivide every triangle/quad into strictly convex quads via edge midpoints + centroid
  const midpointByEdge = new Map<string, number>()
  const getOrCreateMidpoint = (
    firstVertex: number,
    secondVertex: number,
  ): number => {
    const key = edgeKey(firstVertex, secondVertex)
    const existing = midpointByEdge.get(key)
    if (existing !== undefined) return existing
    const startPoint = vertices[firstVertex]
    const endPoint = vertices[secondVertex]
    const midpointIndex = vertices.length
    vertices.push({
      x: (startPoint.x + endPoint.x) * 0.5,
      z: (startPoint.z + endPoint.z) * 0.5,
    })
    midpointByEdge.set(key, midpointIndex)
    return midpointIndex
  }

  const quadCornerLists: [number, number, number, number][] = []
  for (const polygon of polygons) {
    const centroid = computeCentroid(vertices, polygon)
    const centroidIndex = vertices.length
    vertices.push(centroid)
    const sideCount = polygon.length
    const midpoints: number[] = []
    for (let sideIndex = 0; sideIndex < sideCount; sideIndex++) {
      midpoints.push(
        getOrCreateMidpoint(
          polygon[sideIndex],
          polygon[(sideIndex + 1) % sideCount],
        ),
      )
    }
    for (let sideIndex = 0; sideIndex < sideCount; sideIndex++) {
      const corner = polygon[sideIndex]
      const nextMidpoint = midpoints[sideIndex]
      const previousMidpoint =
        midpoints[(sideIndex + sideCount - 1) % sideCount]
      const oriented = ensureUpwardWinding(vertices, [
        corner,
        nextMidpoint,
        centroidIndex,
        previousMidpoint,
      ])
      quadCornerLists.push([oriented[0], oriented[1], oriented[2], oriented[3]])
    }
  }

  // Identify boundary vertices so the rim relaxes more gently
  const edgeUseCount = new Map<string, number>()
  for (const quad of quadCornerLists) {
    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      const key = edgeKey(quad[edgeIndex], quad[(edgeIndex + 1) % 4])
      edgeUseCount.set(key, (edgeUseCount.get(key) ?? 0) + 1)
    }
  }
  const isRimVertex = new Uint8Array(vertices.length)
  for (const [key, count] of edgeUseCount.entries()) {
    if (count === 1) {
      const [startText, endText] = key.split("_")
      isRimVertex[Number(startText)] = 1
      isRimVertex[Number(endText)] = 1
    }
  }

  // Squarifying Laplacian relaxation (keeps irregular organic curves while removing sharp skew)
  const accumulateX = new Float64Array(vertices.length)
  const accumulateZ = new Float64Array(vertices.length)
  const accumulateCount = new Uint16Array(vertices.length)
  const idealRadius = TARGET_QUAD_EDGE_LENGTH * Math.SQRT1_2

  const relaxationIterations =
    hexRingCount > 14 ? 14 : RELAXATION_ITERATIONS
  for (let iteration = 0; iteration < relaxationIterations; iteration++) {
    accumulateX.fill(0)
    accumulateZ.fill(0)
    accumulateCount.fill(0)

    for (const quad of quadCornerLists) {
      const center = computeCentroid(vertices, quad)

      // Fit best rotation angle for an ideal square matching this quad's winding (negative signed area)
      let cosineSum = 0
      let sineSum = 0
      for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
        const point = vertices[quad[cornerIndex]]
        const deltaX = point.x - center.x
        const deltaZ = point.z - center.z
        // Ideal corner k sits at angle baseAngle - k * (PI / 2) for negative signed area
        const idealOffsetAngle = -cornerIndex * (Math.PI * 0.5)
        const cosOffset = Math.cos(idealOffsetAngle)
        const sinOffset = Math.sin(idealOffsetAngle)
        cosineSum += deltaX * cosOffset + deltaZ * sinOffset
        sineSum += deltaZ * cosOffset - deltaX * sinOffset
      }
      const bestAngle = Math.atan2(sineSum, cosineSum)

      for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
        const vertexIndex = quad[cornerIndex]
        const targetAngle = bestAngle - cornerIndex * (Math.PI * 0.5)
        accumulateX[vertexIndex] +=
          center.x + Math.cos(targetAngle) * idealRadius
        accumulateZ[vertexIndex] +=
          center.z + Math.sin(targetAngle) * idealRadius
        accumulateCount[vertexIndex] += 1
      }
    }

    for (let vertexIndex = 0; vertexIndex < vertices.length; vertexIndex++) {
      const count = accumulateCount[vertexIndex]
      if (count === 0) continue
      const targetX = accumulateX[vertexIndex] / count
      const targetZ = accumulateZ[vertexIndex] / count
      const blend = isRimVertex[vertexIndex]
        ? RIM_RELAXATION_BLEND
        : RELAXATION_BLEND
      vertices[vertexIndex].x += (targetX - vertices[vertexIndex].x) * blend
      vertices[vertexIndex].z += (targetZ - vertices[vertexIndex].z) * blend
    }
  }

  // Build exact neighbor lookups via shared undirected edges
  const edgeToCells = new Map<string, number[]>()
  for (let cellIndex = 0; cellIndex < quadCornerLists.length; cellIndex++) {
    const quad = quadCornerLists[cellIndex]
    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      const key = edgeKey(quad[edgeIndex], quad[(edgeIndex + 1) % 4])
      const owners = edgeToCells.get(key)
      if (owners) {
        owners.push(cellIndex)
      } else {
        edgeToCells.set(key, [cellIndex])
      }
    }
  }

  let boundsRadius = 1
  const cells: QuadCell[] = quadCornerLists.map((quad, cellIndex) => {
    const corners: [Point2D, Point2D, Point2D, Point2D] = [
      vertices[quad[0]],
      vertices[quad[1]],
      vertices[quad[2]],
      vertices[quad[3]],
    ]
    const center = computeCentroid(vertices, quad)
    const radiusFromCenter = Math.hypot(center.x, center.z)
    const angleFromCenter = Math.atan2(center.z, center.x)

    for (const corner of corners) {
      const cornerRadius = Math.hypot(corner.x, corner.z)
      if (cornerRadius > boundsRadius) boundsRadius = cornerRadius
    }

    const neighborCellIndices: [
      number | null,
      number | null,
      number | null,
      number | null,
    ] = [null, null, null, null]

    for (let edgeIndex = 0; edgeIndex < 4; edgeIndex++) {
      const key = edgeKey(quad[edgeIndex], quad[(edgeIndex + 1) % 4])
      const owners = edgeToCells.get(key) ?? []
      const otherCell = owners.find((owner) => owner !== cellIndex)
      neighborCellIndices[edgeIndex] = otherCell ?? null
    }

    return {
      cellIndex,
      cornerIndices: quad,
      corners,
      center,
      neighborCellIndices,
      radiusFromCenter,
      angleFromCenter,
    }
  })

  return { vertices, cells, boundsRadius }
}

/**
 * Selects the inner island cells matching `dayCount` with an organic multi-lobe
 * coastal silhouette (natural headlands & coves rather than a circle), then
 * orders them in alternating-direction radial rings so consecutive days cluster
 * into cohesive coastal districts.
 */
export function selectChronologicalIslandCells(
  grid: TownGrid,
  dayCount: number,
  options?: { bandWidth?: number; lobePhaseOffset?: number },
): QuadCell[] {
  const bandWidth = options?.bandWidth ?? 1.65
  const lobePhaseOffset = options?.lobePhaseOffset ?? 0
  const scored = grid.cells.map((cell) => {
    const coastalFactor =
      1
      + 0.14 * Math.sin(3 * cell.angleFromCenter + 0.6 + lobePhaseOffset)
      + 0.08 * Math.cos(5 * cell.angleFromCenter - 0.4 - lobePhaseOffset * 0.7)
    return {
      cell,
      coastalRadius: cell.radiusFromCenter * coastalFactor,
    }
  })

  scored.sort((first, second) => first.coastalRadius - second.coastalRadius)
  const selected = scored
    .slice(0, Math.min(dayCount, scored.length))
    .map((entry) => entry.cell)

  const banded = selected.map((cell) => {
    const bandIndex = Math.floor(cell.radiusFromCenter / bandWidth)
    return { cell, bandIndex }
  })

  banded.sort((first, second) => {
    if (first.bandIndex !== second.bandIndex) {
      return first.bandIndex - second.bandIndex
    }
    const direction = first.bandIndex % 2 === 0 ? 1 : -1
    return (
      (first.cell.angleFromCenter - second.cell.angleFromCenter) * direction
    )
  })

  return banded.map((entry) => entry.cell)
}
