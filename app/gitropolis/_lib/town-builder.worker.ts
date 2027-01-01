import type {
  AllYearsCombineMode,
  YearContributions,
  YearSelection,
} from "../_components/types"
import { buildPackedTownData } from "./town-mesh"
import type { PackedTownBuildResult } from "./town-packed-types"
import type { TownBuildingStyle } from "./town-types"

export type TownBuilderWorkerRequest = {
  requestId: number
  years: YearContributions[]
  selection: YearSelection
  combineMode: AllYearsCombineMode
  buildingStyle: TownBuildingStyle
}

export type TownBuilderWorkerResponse =
  | {
      requestId: number
      status: "ok"
      result: PackedTownBuildResult
    }
  | {
      requestId: number
      status: "error"
      message: string
    }

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<TownBuilderWorkerRequest>) => void) | null
  postMessage: (
    message: TownBuilderWorkerResponse,
    transfer?: Transferable[],
  ) => void
}

function collectTransferableBuffers(
  result: PackedTownBuildResult,
): Transferable[] {
  const uniqueBuffers = new Set<ArrayBuffer>()

  for (const bucket of Object.values(result.buckets)) {
    uniqueBuffers.add(bucket.positions.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.normals.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.uvs.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.colors.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.cellIndices.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.revealDelays.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.pivots.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.windowSeeds.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.lampFlags.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.swayWeights.buffer as ArrayBuffer)
    uniqueBuffers.add(bucket.indices.buffer as ArrayBuffer)
  }

  for (const batch of result.instanceBatches) {
    uniqueBuffers.add(batch.matrices.buffer as ArrayBuffer)
    if (batch.colors) {
      uniqueBuffers.add(batch.colors.buffer as ArrayBuffer)
    }
    uniqueBuffers.add(batch.cellIndices.buffer as ArrayBuffer)
    uniqueBuffers.add(batch.revealDelays.buffer as ArrayBuffer)
    uniqueBuffers.add(batch.pivots.buffer as ArrayBuffer)
    uniqueBuffers.add(batch.windowSeeds.buffer as ArrayBuffer)
  }

  uniqueBuffers.add(result.coastlineSignedDistanceField.rgba.buffer as ArrayBuffer)

  return Array.from(uniqueBuffers)
}

workerScope.onmessage = (event: MessageEvent<TownBuilderWorkerRequest>) => {
  const { requestId, years, selection, combineMode, buildingStyle } = event.data
  try {
    const result = buildPackedTownData(
      years,
      selection,
      combineMode,
      buildingStyle,
    )
    const transferList = collectTransferableBuffers(result)
    workerScope.postMessage({ requestId, status: "ok", result }, transferList)
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to build Gitropolis geometry."
    workerScope.postMessage({ requestId, status: "error", message })
  }
}
