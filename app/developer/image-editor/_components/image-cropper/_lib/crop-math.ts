import { match } from "ts-pattern"
import { MIN_CROP } from "../constants"
import type { CropRect, DragState } from "../types"

export function getImageDisplayDimensions(
  imageWidth: number,
  imageHeight: number,
  containerWidth: number,
  containerHeight: number,
) {
  const scale = Math.min(
    containerWidth / imageWidth,
    containerHeight / imageHeight,
    1,
  )
  return {
    displayWidth: Math.floor(imageWidth * scale),
    displayHeight: Math.floor(imageHeight * scale),
    scale,
  }
}

export function getInitialCrop(
  displayWidth: number,
  displayHeight: number,
  aspectRatio: number | null,
): CropRect {
  const maxW = displayWidth * 0.6
  const maxH = displayHeight * 0.6

  let width: number
  let height: number

  if (aspectRatio === null) {
    width = maxW
    height = maxH
  } else {
    if (maxW / maxH > aspectRatio) {
      height = maxH
      width = height * aspectRatio
    } else {
      width = maxW
      height = width / aspectRatio
    }
  }

  return {
    x: (displayWidth - width) / 2,
    y: (displayHeight - height) / 2,
    width,
    height,
  }
}

export function clampCrop(
  crop: CropRect,
  maxX: number,
  maxY: number,
  ratio: number | null,
): CropRect {
  let { x, y, width, height } = crop
  const effectiveMinWidth = Math.min(MIN_CROP, maxX)
  const effectiveMinHeight = Math.min(MIN_CROP, maxY)

  if (ratio !== null) {
    const maxWidth = Math.min(maxX, maxY * ratio)
    const minWidth = Math.min(
      maxWidth,
      Math.max(effectiveMinWidth, effectiveMinHeight * ratio),
    )
    width = Math.max(minWidth, Math.min(width, maxWidth))
    height = width / ratio
  } else {
    width = Math.max(effectiveMinWidth, Math.min(width, maxX))
    height = Math.max(effectiveMinHeight, Math.min(height, maxY))
  }

  x = Math.max(0, Math.min(x, Math.max(0, maxX - width)))
  y = Math.max(0, Math.min(y, Math.max(0, maxY - height)))
  return { x, y, width, height }
}

export function clampCropKeepCenter(
  crop: CropRect,
  centerX: number,
  centerY: number,
  maxX: number,
  maxY: number,
  ratio: number | null,
): CropRect {
  let { width, height } = crop

  const maxWidth = Math.max(0, Math.min(centerX, maxX - centerX) * 2)
  const maxHeight = Math.max(0, Math.min(centerY, maxY - centerY) * 2)
  const effectiveMinWidth = Math.min(MIN_CROP, maxWidth)
  const effectiveMinHeight = Math.min(MIN_CROP, maxHeight)

  if (ratio === null) {
    width = Math.max(effectiveMinWidth, Math.min(width, maxWidth))
    height = Math.max(effectiveMinHeight, Math.min(height, maxHeight))
  } else {
    const maxRatioWidth = Math.min(maxWidth, maxHeight * ratio)
    const minRatioWidth = Math.min(
      maxRatioWidth,
      Math.max(effectiveMinWidth, effectiveMinHeight * ratio),
    )
    const targetWidth = width / ratio > height ? height * ratio : width

    width = Math.min(Math.max(minRatioWidth, targetWidth), maxRatioWidth)
    height = width / ratio
  }

  return {
    x: centerX - width / 2,
    y: centerY - height / 2,
    width,
    height,
  }
}

export function applyAspectRatio(
  crop: CropRect,
  ratio: number | null,
): CropRect {
  if (ratio === null) return crop
  const cx = crop.x + crop.width / 2
  const cy = crop.y + crop.height / 2
  const currentRatio = crop.width / crop.height
  if (currentRatio > ratio) {
    const newWidth = crop.height * ratio
    return {
      x: cx - newWidth / 2,
      y: crop.y,
      width: newWidth,
      height: crop.height,
    }
  }
  const newHeight = crop.width / ratio
  return {
    x: crop.x,
    y: cy - newHeight / 2,
    width: crop.width,
    height: newHeight,
  }
}

export function computeEdgeResize(
  dragType: DragState["type"],
  dx: number,
  dy: number,
  sc: CropRect,
  ratio: number | null,
): CropRect {
  if (ratio !== null) {
    return match(dragType)
      .with("e", () => {
        const width = sc.width + dx
        return { x: sc.x, y: sc.y, width, height: width / ratio }
      })
      .with("w", () => {
        const width = sc.width - dx
        return {
          x: sc.x + sc.width - width,
          y: sc.y,
          width,
          height: width / ratio,
        }
      })
      .with("s", () => {
        const height = sc.height + dy
        return { x: sc.x, y: sc.y, width: height * ratio, height }
      })
      .with("n", () => {
        const height = sc.height - dy
        return {
          x: sc.x,
          y: sc.y + sc.height - height,
          width: height * ratio,
          height,
        }
      })
      .with("se", "sw", "ne", "nw", (corner) => {
        const isLeft = corner === "nw" || corner === "sw"
        const isTop = corner === "nw" || corner === "ne"
        const expandX = isLeft ? -dx : dx
        const expandY = isTop ? -dy : dy
        const width =
          Math.abs(expandX) >= Math.abs(expandY * ratio)
            ? sc.width + expandX
            : (sc.height + expandY) * ratio
        const height = width / ratio
        return {
          x: isLeft ? sc.x + sc.width - width : sc.x,
          y: isTop ? sc.y + sc.height - height : sc.y,
          width,
          height,
        }
      })
      .with("move", () => ({ ...sc }))
      .exhaustive()
  }

  let { x, y, width, height } = sc

  match(dragType)
    .with("se", () => {
      width += dx
      height += dy
    })
    .with("sw", () => {
      x += dx
      width -= dx
      height += dy
    })
    .with("ne", () => {
      width += dx
      y += dy
      height -= dy
    })
    .with("nw", () => {
      x += dx
      y += dy
      width -= dx
      height -= dy
    })
    .with("e", () => {
      width += dx
    })
    .with("w", () => {
      x += dx
      width -= dx
    })
    .with("s", () => {
      height += dy
    })
    .with("n", () => {
      y += dy
      height -= dy
    })
    .with("move", () => {})
    .exhaustive()

  return { x, y, width, height }
}

export function computeCenterResize(
  dragType: DragState["type"],
  dx: number,
  dy: number,
  sc: CropRect,
  ratio: number | null,
): CropRect {
  const cx = sc.x + sc.width / 2
  const cy = sc.y + sc.height / 2

  const isLeft = dragType === "nw" || dragType === "w" || dragType === "sw"
  const isTop = dragType === "nw" || dragType === "n" || dragType === "ne"
  const affectsX = dragType !== "n" && dragType !== "s" && dragType !== "move"
  const affectsY = dragType !== "e" && dragType !== "w" && dragType !== "move"

  const expandX = affectsX ? (isLeft ? -dx : dx) : 0
  const expandY = affectsY ? (isTop ? -dy : dy) : 0

  if (ratio === null) {
    const newW = affectsX
      ? Math.max(MIN_CROP, sc.width + expandX * 2)
      : sc.width
    const newH = affectsY
      ? Math.max(MIN_CROP, sc.height + expandY * 2)
      : sc.height
    return { x: cx - newW / 2, y: cy - newH / 2, width: newW, height: newH }
  }

  const signedDist = !affectsY
    ? expandX
    : !affectsX
      ? expandY * ratio
      : Math.abs(expandX) >= Math.abs(expandY * ratio)
        ? expandX
        : expandY * ratio
  const newW = Math.max(MIN_CROP, sc.width + signedDist * 2)
  const newH = newW / ratio
  return { x: cx - newW / 2, y: cy - newH / 2, width: newW, height: newH }
}

export function clampEdgeCrop(
  crop: CropRect,
  dragType: DragState["type"],
  maxX: number,
  maxY: number,
  ratio: number | null,
): CropRect {
  if (dragType === "move") return clampCrop(crop, maxX, maxY, ratio)

  const isLeftFixed = dragType !== "nw" && dragType !== "w" && dragType !== "sw"
  const isTopFixed = dragType !== "nw" && dragType !== "n" && dragType !== "ne"

  const fixedLeft = Math.max(0, Math.min(crop.x, maxX))
  const fixedRight = Math.max(0, Math.min(crop.x + crop.width, maxX))
  const fixedTop = Math.max(0, Math.min(crop.y, maxY))
  const fixedBottom = Math.max(0, Math.min(crop.y + crop.height, maxY))

  const maxWidth = isLeftFixed ? maxX - fixedLeft : fixedRight
  const maxHeight = isTopFixed ? maxY - fixedTop : fixedBottom
  const effectiveMinWidth = Math.min(MIN_CROP, maxWidth)
  const effectiveMinHeight = Math.min(MIN_CROP, maxHeight)

  let width: number
  let height: number

  if (ratio === null) {
    width = Math.max(effectiveMinWidth, Math.min(crop.width, maxWidth))
    height = Math.max(effectiveMinHeight, Math.min(crop.height, maxHeight))
  } else {
    const maxRatioWidth = Math.min(maxWidth, maxHeight * ratio)
    const minRatioWidth = Math.min(
      maxRatioWidth,
      Math.max(effectiveMinWidth, effectiveMinHeight * ratio),
    )
    width = Math.max(minRatioWidth, Math.min(crop.width, maxRatioWidth))
    height = width / ratio
  }

  return {
    x: isLeftFixed ? fixedLeft : fixedRight - width,
    y: isTopFixed ? fixedTop : fixedBottom - height,
    width,
    height,
  }
}

export function getCursorForHandle(type: DragState["type"]) {
  return match(type)
    .with("move", () => "move" as const)
    .with("nw", () => "nw-resize" as const)
    .with("ne", () => "ne-resize" as const)
    .with("sw", () => "sw-resize" as const)
    .with("se", () => "se-resize" as const)
    .with("n", () => "n-resize" as const)
    .with("s", () => "s-resize" as const)
    .with("e", () => "e-resize" as const)
    .with("w", () => "w-resize" as const)
    .exhaustive()
}
