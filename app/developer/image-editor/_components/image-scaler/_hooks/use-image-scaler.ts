"use client"

import { useCallback, useEffect, useRef, useState } from "react"

const MAX_CANVAS_DIMENSION = 16384

type Status =
  | { phase: "idle" }
  | {
      phase: "editing"
      imageUrl: string
      imageWidth: number
      imageHeight: number
    }
  | {
      phase: "scaled"
      originalUrl: string
      scaledUrl: string
      scaledBlob: Blob
      width: number
      height: number
      percentage: number
    }

function useImageScaler() {
  const [status, setStatus] = useState<Status>({ phase: "idle" })
  const [percentage, setPercentage] = useState(100)
  const [targetWidth, setTargetWidth] = useState(0)
  const [targetHeight, setTargetHeight] = useState(0)
  const [lockAspectRatio, setLockAspectRatio] = useState(true)
  const [isDragOver, setIsDragOver] = useState(false)
  const [scaleError, setScaleError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const statusRef = useRef<Status>(status)
  const naturalDimensionsRef = useRef({ width: 0, height: 0 })

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    return () => {
      const currentStatus = statusRef.current
      if (currentStatus.phase === "editing") {
        URL.revokeObjectURL(currentStatus.imageUrl)
      } else if (currentStatus.phase === "scaled") {
        URL.revokeObjectURL(currentStatus.originalUrl)
        URL.revokeObjectURL(currentStatus.scaledUrl)
      }
    }
  }, [])

  const loadImage = useCallback((file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const prev = statusRef.current
      if (prev.phase === "editing") URL.revokeObjectURL(prev.imageUrl)
      else if (prev.phase === "scaled") {
        URL.revokeObjectURL(prev.originalUrl)
        URL.revokeObjectURL(prev.scaledUrl)
      }
      imageRef.current = img
      naturalDimensionsRef.current = {
        width: img.naturalWidth,
        height: img.naturalHeight,
      }
      setPercentage(100)
      setTargetWidth(img.naturalWidth)
      setTargetHeight(img.naturalHeight)
      setScaleError(null)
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

  const handlePercentageChange = useCallback((value: number) => {
    const clamped = Math.max(1, Math.min(500, value))
    setPercentage(clamped)
    setScaleError(null)
    const { width, height } = naturalDimensionsRef.current
    if (width > 0 && height > 0) {
      setTargetWidth(Math.max(1, Math.round((width * clamped) / 100)))
      setTargetHeight(Math.max(1, Math.round((height * clamped) / 100)))
    }
  }, [])

  const handleWidthChange = useCallback(
    (value: number) => {
      const clamped = Math.max(1, Math.min(MAX_CANVAS_DIMENSION, value))
      setTargetWidth(clamped)
      setScaleError(null)
      const { width, height } = naturalDimensionsRef.current
      if (lockAspectRatio && width > 0) {
        setTargetHeight(Math.max(1, Math.round((clamped * height) / width)))
        setPercentage(Math.round((clamped / width) * 100))
      }
    },
    [lockAspectRatio],
  )

  const handleHeightChange = useCallback(
    (value: number) => {
      const clamped = Math.max(1, Math.min(MAX_CANVAS_DIMENSION, value))
      setTargetHeight(clamped)
      setScaleError(null)
      const { width, height } = naturalDimensionsRef.current
      if (lockAspectRatio && height > 0) {
        setTargetWidth(Math.max(1, Math.round((clamped * width) / height)))
        setPercentage(Math.round((clamped / height) * 100))
      }
    },
    [lockAspectRatio],
  )

  const handleScale = useCallback(() => {
    if (
      statusRef.current.phase !== "editing"
      && statusRef.current.phase !== "scaled"
    ) {
      return
    }
    const img = imageRef.current
    if (!img) return

    if (targetWidth < 1 || targetHeight < 1) {
      setScaleError("Target dimensions must be at least 1×1px.")
      return
    }

    if (
      targetWidth > MAX_CANVAS_DIMENSION
      || targetHeight > MAX_CANVAS_DIMENSION
    ) {
      setScaleError(
        `The output would be ${targetWidth}×${targetHeight}px, which exceeds the ${MAX_CANVAS_DIMENSION}px canvas limit.`,
      )
      return
    }

    const prev = statusRef.current
    const originalUrl =
      prev.phase === "scaled" ? prev.originalUrl : prev.imageUrl

    const canvas = document.createElement("canvas")
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      setScaleError("Canvas context unavailable.")
      return
    }
    setScaleError(null)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
    canvas.toBlob((blob) => {
      if (!blob) {
        setScaleError(
          "Failed to generate the scaled image. Try a smaller size.",
        )
        return
      }
      if (prev.phase === "scaled") URL.revokeObjectURL(prev.scaledUrl)
      const scaledUrl = URL.createObjectURL(blob)
      setStatus({
        phase: "scaled",
        originalUrl,
        scaledUrl,
        scaledBlob: blob,
        width: targetWidth,
        height: targetHeight,
        percentage,
      })
    }, "image/png")
  }, [targetWidth, targetHeight, percentage])

  const resetLocal = useCallback(() => {
    const prev = statusRef.current
    if (prev.phase === "editing") URL.revokeObjectURL(prev.imageUrl)
    else if (prev.phase === "scaled") {
      URL.revokeObjectURL(prev.originalUrl)
      URL.revokeObjectURL(prev.scaledUrl)
    }
    setStatus({ phase: "idle" })
    setPercentage(100)
    setTargetWidth(0)
    setTargetHeight(0)
    setScaleError(null)
    imageRef.current = null
    naturalDimensionsRef.current = { width: 0, height: 0 }
  }, [])

  return {
    status,
    percentage,
    targetWidth,
    targetHeight,
    lockAspectRatio,
    isDragOver,
    scaleError,
    fileInputRef,
    setLockAspectRatio,
    setIsDragOver,
    loadImage,
    handlePercentageChange,
    handleWidthChange,
    handleHeightChange,
    handleScale,
    resetLocal,
  }
}

export default useImageScaler
export type { Status }
export { MAX_CANVAS_DIMENSION }
