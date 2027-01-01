"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { match } from "ts-pattern"
import {
  clampCrop,
  clampCropKeepCenter,
  clampEdgeCrop,
  computeCenterResize,
  computeEdgeResize,
  getImageDisplayDimensions,
  getInitialCrop,
} from "../_lib/crop-math"
import {
  ASPECT_RATIOS,
  DEFAULT_ASPECT_RATIO,
  DEFAULT_CROP_SHAPE,
  MAX_DISPLAY_HEIGHT,
  MAX_DISPLAY_WIDTH,
  MIN_CROP,
} from "../constants"
import type {
  AnchorMode,
  AspectRatioPreset,
  CropShape,
  DragState,
  Status,
} from "../types"

function resolveRatio(
  preset: AspectRatioPreset,
  customRatio: number,
): number | null {
  if (preset === "custom") return customRatio
  return ASPECT_RATIOS.find((r) => r.preset === preset)?.ratio ?? null
}

function useImageCropper() {
  const [status, setStatus] = useState<Status>({ phase: "idle" })
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 0, height: 0 })
  const [displayDimensions, setDisplayDimensions] = useState({
    width: 0,
    height: 0,
    scale: 1,
  })
  const [anchorMode, setAnchorMode] = useState<AnchorMode>("center")
  const [aspectPreset, setAspectPreset] =
    useState<AspectRatioPreset>(DEFAULT_ASPECT_RATIO)
  const [customRatio, setCustomRatio] = useState(1)
  const [customNumerator, setCustomNumerator] = useState("1")
  const [customDenominator, setCustomDenominator] = useState("1")
  const [cropShape, setCropShapeState] = useState<CropShape>(DEFAULT_CROP_SHAPE)
  const [isDragOver, setIsDragOver] = useState(false)

  const wrapperRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const anchorModeRef = useRef(anchorMode)
  const cropShapeRef = useRef(cropShape)
  const displayDimensionsRef = useRef(displayDimensions)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const statusRef = useRef<Status>(status)
  const dragCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    anchorModeRef.current = anchorMode
  }, [anchorMode])
  useEffect(() => {
    cropShapeRef.current = cropShape
  }, [cropShape])
  useEffect(() => {
    displayDimensionsRef.current = displayDimensions
  }, [displayDimensions])
  useEffect(() => {
    statusRef.current = status
  }, [status])
  useEffect(() => {
    return () => {
      dragCleanupRef.current?.()
      dragCleanupRef.current = null
      const currentStatus = statusRef.current
      if (currentStatus.phase === "editing") {
        URL.revokeObjectURL(currentStatus.imageUrl)
      } else if (currentStatus.phase === "cropped") {
        URL.revokeObjectURL(currentStatus.originalUrl)
        URL.revokeObjectURL(currentStatus.croppedUrl)
      }
    }
  }, [])

  const loadImage = useCallback((file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const wrapper = wrapperRef.current
      if (!wrapper) {
        URL.revokeObjectURL(url)
        return
      }
      const prev = statusRef.current
      if (prev.phase === "editing") URL.revokeObjectURL(prev.imageUrl)
      else if (prev.phase === "cropped") {
        URL.revokeObjectURL(prev.originalUrl)
        URL.revokeObjectURL(prev.croppedUrl)
      }
      imageRef.current = img
      const containerWidth = Math.min(wrapper.clientWidth, MAX_DISPLAY_WIDTH)
      const containerHeight =
        wrapper.clientWidth < 640
          ? Math.min(Math.max(wrapper.clientHeight, 240), 340)
          : Math.min(Math.max(wrapper.clientHeight, 400), MAX_DISPLAY_HEIGHT)
      const { displayWidth, displayHeight, scale } = getImageDisplayDimensions(
        img.naturalWidth,
        img.naturalHeight,
        containerWidth,
        containerHeight,
      )
      const ratio =
        cropShapeRef.current === "circle"
          ? 1
          : resolveRatio(DEFAULT_ASPECT_RATIO, 1)
      setDisplayDimensions({
        width: displayWidth,
        height: displayHeight,
        scale,
      })
      setCrop(getInitialCrop(displayWidth, displayHeight, ratio))
      setAspectPreset(DEFAULT_ASPECT_RATIO)
      setStatus({
        phase: "editing",
        imageUrl: url,
        imageWidth: img.naturalWidth,
        imageHeight: img.naturalHeight,
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const handleAspectRatioChange = useCallback(
    (preset: AspectRatioPreset) => {
      setAspectPreset(preset)
      const ratio = resolveRatio(preset, customRatio)
      setCrop((prev) => {
        if (ratio === null) {
          return clampCrop(
            prev,
            displayDimensions.width,
            displayDimensions.height,
            null,
          )
        }
        const cx = prev.x + prev.width / 2
        const cy = prev.y + prev.height / 2
        const maxW = displayDimensions.width
        const maxH = displayDimensions.height
        let width: number
        let height: number
        if (maxW / maxH > ratio) {
          height = maxH
          width = height * ratio
        } else {
          width = maxW
          height = width / ratio
        }
        return clampCropKeepCenter(
          { x: cx - width / 2, y: cy - height / 2, width, height },
          cx,
          cy,
          maxW,
          maxH,
          ratio,
        )
      })
    },
    [displayDimensions, customRatio],
  )

  const handleCustomRatioChange = useCallback(
    (ratio: number) => {
      if (ratio <= 0 || !Number.isFinite(ratio)) return
      setCustomRatio(ratio)
      if (aspectPreset !== "custom") return
      setCrop((prev) => {
        const cx = prev.x + prev.width / 2
        const cy = prev.y + prev.height / 2
        const maxW = displayDimensions.width
        const maxH = displayDimensions.height
        let width: number
        let height: number
        if (maxW / maxH > ratio) {
          height = maxH
          width = height * ratio
        } else {
          width = maxW
          height = width / ratio
        }
        return clampCropKeepCenter(
          { x: cx - width / 2, y: cy - height / 2, width, height },
          cx,
          cy,
          maxW,
          maxH,
          ratio,
        )
      })
    },
    [displayDimensions, aspectPreset],
  )

  const handleCustomNumeratorChange = useCallback(
    (value: string) => {
      setCustomNumerator(value)
      const numerator = parseFloat(value)
      const denominator = parseFloat(customDenominator)
      if (
        Number.isFinite(numerator)
        && Number.isFinite(denominator)
        && numerator > 0
        && denominator > 0
      ) {
        handleCustomRatioChange(numerator / denominator)
      }
    },
    [customDenominator, handleCustomRatioChange],
  )

  const handleCustomDenominatorChange = useCallback(
    (value: string) => {
      setCustomDenominator(value)
      const numerator = parseFloat(customNumerator)
      const denominator = parseFloat(value)
      if (
        Number.isFinite(numerator)
        && Number.isFinite(denominator)
        && numerator > 0
        && denominator > 0
      ) {
        handleCustomRatioChange(numerator / denominator)
      }
    },
    [customNumerator, handleCustomRatioChange],
  )

  const handleDimensionChange = useCallback(
    (dimension: "width" | "height", value: string) => {
      const parsed = parseInt(value, 10)
      if (Number.isNaN(parsed) || parsed <= 0) return
      const ratio =
        cropShape === "circle" ? 1 : resolveRatio(aspectPreset, customRatio)
      const { scale } = displayDimensions
      const maxX = displayDimensions.width
      const maxY = displayDimensions.height
      const effectiveMinWidth = Math.min(MIN_CROP, maxX)
      const effectiveMinHeight = Math.min(MIN_CROP, maxY)
      let newDisplayW: number
      let newDisplayH: number
      if (dimension === "width") {
        newDisplayW = parsed * scale
        newDisplayH = ratio !== null ? newDisplayW / ratio : crop.height
      } else {
        newDisplayH = parsed * scale
        newDisplayW = ratio !== null ? newDisplayH * ratio : crop.width
      }
      newDisplayW = Math.max(effectiveMinWidth, Math.min(newDisplayW, maxX))
      newDisplayH = Math.max(effectiveMinHeight, Math.min(newDisplayH, maxY))
      const cx = crop.x + crop.width / 2
      const cy = crop.y + crop.height / 2
      const newCrop =
        anchorMode === "center"
          ? {
              x: cx - newDisplayW / 2,
              y: cy - newDisplayH / 2,
              width: newDisplayW,
              height: newDisplayH,
            }
          : { x: crop.x, y: crop.y, width: newDisplayW, height: newDisplayH }
      setCrop(clampCrop(newCrop, maxX, maxY, ratio))
    },
    [aspectPreset, customRatio, displayDimensions, crop, anchorMode, cropShape],
  )

  const handleDragStart = useCallback(
    (newDrag: DragState) => {
      const ratio =
        cropShape === "circle" ? 1 : resolveRatio(aspectPreset, customRatio)
      const handleMove = (e: PointerEvent) => {
        const zoom = newDrag.canvasZoom
        const dx = (e.clientX - newDrag.startX) / zoom
        const dy = (e.clientY - newDrag.startY) / zoom
        const sc = newDrag.startCrop
        const maxX = displayDimensions.width
        const maxY = displayDimensions.height

        const next = match(newDrag.type)
          .with("move", () => ({
            x: sc.x + dx,
            y: sc.y + dy,
            width: sc.width,
            height: sc.height,
          }))
          .otherwise(() =>
            match(anchorMode)
              .with("edge", () =>
                computeEdgeResize(newDrag.type, dx, dy, sc, ratio),
              )
              .with("center", () =>
                computeCenterResize(newDrag.type, dx, dy, sc, ratio),
              )
              .exhaustive(),
          )

        if (anchorMode === "center" && newDrag.type !== "move") {
          const cx = sc.x + sc.width / 2
          const cy = sc.y + sc.height / 2
          setCrop(clampCropKeepCenter(next, cx, cy, maxX, maxY, ratio))
        } else if (anchorMode === "edge" && newDrag.type !== "move") {
          setCrop(clampEdgeCrop(next, newDrag.type, maxX, maxY, ratio))
        } else {
          setCrop(clampCrop(next, maxX, maxY, ratio))
        }
      }
      const handleUp = () => {
        window.removeEventListener("pointermove", handleMove)
        window.removeEventListener("pointerup", handleUp)
        window.removeEventListener("pointercancel", handleUp)
        dragCleanupRef.current = null
        if (anchorModeRef.current === "center" && newDrag.type !== "move") {
          const dims = displayDimensionsRef.current
          const r =
            cropShape === "circle" ? 1 : resolveRatio(aspectPreset, customRatio)
          const centerX = newDrag.startCrop.x + newDrag.startCrop.width / 2
          const centerY = newDrag.startCrop.y + newDrag.startCrop.height / 2
          setCrop((prev) =>
            clampCropKeepCenter(
              prev,
              centerX,
              centerY,
              dims.width,
              dims.height,
              r,
            ),
          )
        }
      }
      window.addEventListener("pointermove", handleMove)
      window.addEventListener("pointerup", handleUp)
      window.addEventListener("pointercancel", handleUp)
      dragCleanupRef.current = () => {
        window.removeEventListener("pointermove", handleMove)
        window.removeEventListener("pointerup", handleUp)
        window.removeEventListener("pointercancel", handleUp)
      }
    },
    [displayDimensions, anchorMode, aspectPreset, customRatio, cropShape],
  )

  const handleCrop = useCallback(() => {
    if (status.phase !== "editing" && status.phase !== "cropped") return
    const img = imageRef.current
    if (!img) return
    const originalUrl =
      status.phase === "cropped" ? status.originalUrl : status.imageUrl
    const { scale } = displayDimensions
    const sourceX = crop.x / scale
    const sourceY = crop.y / scale
    const sourceWidth = crop.width / scale
    const sourceHeight = crop.height / scale
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(sourceWidth)
    canvas.height = Math.round(sourceHeight)
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (cropShape === "circle") {
      const radius = Math.min(canvas.width, canvas.height) / 2
      ctx.save()
      ctx.beginPath()
      ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()
    }
    ctx.drawImage(
      img,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    if (cropShape === "circle") ctx.restore()
    canvas.toBlob((blob) => {
      if (!blob) return
      if (status.phase === "cropped") URL.revokeObjectURL(status.croppedUrl)
      const croppedUrl = URL.createObjectURL(blob)
      setStatus({
        phase: "cropped",
        originalUrl,
        croppedUrl,
        croppedBlob: blob,
      })
    }, "image/png")
  }, [status, crop, displayDimensions, cropShape])

  const resetLocal = useCallback(() => {
    const currentStatus = statusRef.current
    match(currentStatus)
      .with({ phase: "idle" }, () => {})
      .with({ phase: "editing" }, ({ imageUrl }) =>
        URL.revokeObjectURL(imageUrl),
      )
      .with({ phase: "cropped" }, ({ originalUrl, croppedUrl }) => {
        URL.revokeObjectURL(originalUrl)
        URL.revokeObjectURL(croppedUrl)
      })
      .exhaustive()
    setStatus({ phase: "idle" })
    setCrop({ x: 0, y: 0, width: 0, height: 0 })
    imageRef.current = null
  }, [])

  const handleCropShapeChange = useCallback(
    (shape: CropShape) => {
      setCropShapeState(shape)
      if (shape === "circle") {
        setCrop((prev) => {
          const cx = prev.x + prev.width / 2
          const cy = prev.y + prev.height / 2
          const side = Math.min(prev.width, prev.height)
          return clampCrop(
            {
              x: cx - side / 2,
              y: cy - side / 2,
              width: side,
              height: side,
            },
            displayDimensions.width,
            displayDimensions.height,
            1,
          )
        })
        return
      }

      const ratio = resolveRatio(aspectPreset, customRatio)
      if (ratio === null) return
      setCrop((prev) => {
        const cx = prev.x + prev.width / 2
        const cy = prev.y + prev.height / 2
        const maxWidth = displayDimensions.width
        const maxHeight = displayDimensions.height
        const targetWidth =
          prev.width / prev.height > ratio ? prev.height * ratio : prev.width
        const targetHeight = targetWidth / ratio
        return clampCropKeepCenter(
          {
            x: cx - targetWidth / 2,
            y: cy - targetHeight / 2,
            width: targetWidth,
            height: targetHeight,
          },
          cx,
          cy,
          maxWidth,
          maxHeight,
          ratio,
        )
      })
    },
    [displayDimensions, aspectPreset, customRatio],
  )

  return {
    status,
    crop,
    displayDimensions,
    anchorMode,
    aspectPreset,
    customRatio,
    customNumerator,
    customDenominator,
    cropShape,
    isDragOver,
    wrapperRef,
    fileInputRef,
    setCrop,
    setAnchorMode,
    setAspectPreset,
    setCropShape: handleCropShapeChange,
    setIsDragOver,
    loadImage,
    handleAspectRatioChange,
    handleCustomNumeratorChange,
    handleCustomDenominatorChange,
    handleDimensionChange,
    handleDragStart,
    handleCrop,
    resetLocal,
  }
}

export default useImageCropper
