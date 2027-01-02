"use client"

import clsx from "clsx"
import { Crop, Crosshair, Download, Maximize2, Trash2 } from "lucide-react"
import { memo, useCallback, useEffect, useRef, useState } from "react"
import { match } from "ts-pattern"
import StepperInput from "../../../_components/stepper-input"
import type { DownloadFormat } from "../download-format-selector"
import { downloadBlob } from "../download-format-selector"
import type { SourceImage } from "../image-editor"
import SidebarActions from "../shared/sidebar-actions"
import SourceImagePanel from "../shared/source-image-panel"
import ToolPanelLayout from "../shared/tool-panel-layout"
import type { EditorToolProps } from "../shared/types"

const EMPTY_SOURCE_IMAGES: SourceImage[] = []

import useClipboardPaste from "../shared/use-clipboard-paste"
import useDroppedFiles from "../shared/use-dropped-files"
import useSourceFileInput from "../shared/use-source-file-input"
import useWorkspaceReset from "../shared/use-workspace-reset"
import UploadZone from "../upload-zone"
import useImageCropper from "./_hooks/use-image-cropper"
import { clampCrop } from "./_lib/crop-math"
import { ASPECT_RATIOS, CROP_SHAPES } from "./constants"
import { CropOverlay } from "./crop-overlay"
import type { AspectRatioPreset, CropShape } from "./types"

function ImageCropper({
  variant = "page",
  isActive = true,
  workspaceResetKey = 0,
  activeSourceId: activeSourceIdProp,
  onActiveSourceChange,
  onClearWorkspace,
  onCopyToClipboard,
  droppedFiles,
  droppedFilesKey,
  canvasDropProps,
  sourceImages = EMPTY_SOURCE_IMAGES,
  onRemoveSourceImage,
  onAddSourceImages,
}: EditorToolProps) {
  const isPanel = variant === "panel"
  const droppedFileRef = useRef<File | null>(null)
  const loadedSourceIdRef = useRef<string | null>(null)
  const sourceImagesRef = useRef(sourceImages)
  useEffect(() => {
    sourceImagesRef.current = sourceImages
  }, [sourceImages])
  const activeSourceId = activeSourceIdProp ?? null
  const [downloadFormat, setDownloadFormat] = useState<DownloadFormat>("png")
  const { sourceFileInputRef, handleSourceFileInput } = useSourceFileInput({
    onAddSourceImages,
  })

  const {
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
    setCropShape,
    setIsDragOver,
    loadImage,
    handleAspectRatioChange,
    handleCustomNumeratorChange,
    handleCustomDenominatorChange,
    handleDimensionChange,
    handleDragStart,
    handleCrop,
    resetLocal,
  } = useImageCropper()

  const handleFiles = useCallback(
    async (files: File[]) => {
      const imageFiles = files.filter((file) => file.type.startsWith("image/"))
      if (imageFiles.length === 0) return

      if (!onAddSourceImages) {
        loadImage(imageFiles[0])
        return
      }

      const addedSources = await onAddSourceImages(imageFiles)
      const firstSource =
        addedSources.find((source) => source.blob === imageFiles[0])
        ?? addedSources[0]

      if (firstSource) {
        loadedSourceIdRef.current = firstSource.id
        onActiveSourceChange?.(firstSource.id)
        const file = new File([firstSource.blob], firstSource.name, {
          type: firstSource.blob.type || "image/png",
        })
        loadImage(file)
      }
    },
    [onAddSourceImages, loadImage, onActiveSourceChange],
  )

  useDroppedFiles({
    isActive,
    droppedFiles,
    droppedFilesKey,
    onLoad: (files) => {
      droppedFileRef.current = files[0]
      loadImage(files[0])
    },
  })

  useEffect(() => {
    const droppedFile = droppedFileRef.current
    if (!droppedFile || !isActive) return
    const matchedSource = sourceImages.find(
      (img) =>
        img.blob === droppedFile
        || (img.name === droppedFile.name
          && img.blob.size === droppedFile.size
          && img.blob.type === droppedFile.type),
    )
    if (matchedSource) {
      loadedSourceIdRef.current = matchedSource.id
      onActiveSourceChange?.(matchedSource.id)
      droppedFileRef.current = null
    }
  }, [isActive, sourceImages, onActiveSourceChange])

  useClipboardPaste({
    isActive,
    onFiles: (files) => {
      void handleFiles(files)
    },
  })

  useWorkspaceReset({
    workspaceResetKey,
    onReset: () => {
      droppedFileRef.current = null
      loadedSourceIdRef.current = null
      onActiveSourceChange?.(null)
      resetLocal()
    },
  })

  useEffect(() => {
    if (!isActive || !activeSourceId) return
    if (
      loadedSourceIdRef.current === activeSourceId
      && status.phase !== "idle"
    ) {
      return
    }
    const source = sourceImagesRef.current.find(
      (img) => img.id === activeSourceId,
    )
    if (!source) return
    const file = new File([source.blob], source.name, {
      type: source.blob.type || "image/png",
    })
    loadedSourceIdRef.current = source.id
    loadImage(file)
  }, [isActive, activeSourceId, status.phase, loadImage])

  useEffect(() => {
    if (!isPanel) return
    if (activeSourceId !== null) return
    if (droppedFileRef.current !== null) return
    if (loadedSourceIdRef.current === null) return
    loadedSourceIdRef.current = null
    resetLocal()
  }, [isPanel, activeSourceId, resetLocal])

  const handleSelectSource = (id: string) => {
    droppedFileRef.current = null
    onActiveSourceChange?.(id)
  }

  const handleClear = useCallback(() => {
    droppedFileRef.current = null
    loadedSourceIdRef.current = null
    onActiveSourceChange?.(null)
    resetLocal()
    onClearWorkspace?.()
  }, [resetLocal, onClearWorkspace, onActiveSourceChange])

  const handleDownload = useCallback(async () => {
    if (status.phase !== "cropped") return
    try {
      await downloadBlob(status.croppedUrl, "cropped-image", downloadFormat)
    } catch {}
  }, [status, downloadFormat])

  const handleAddToSource = useCallback(async () => {
    if (status.phase !== "cropped") return
    const blob = status.croppedBlob
    const file = new File([blob], "cropped-image.png", {
      type: blob.type || "image/png",
    })
    await onAddSourceImages?.([file])
  }, [status, onAddSourceImages])

  const handleSetCenter = useCallback(() => {
    setAnchorMode("center")
    setCrop((prev) => {
      const imageCx = displayDimensions.width / 2
      const imageCy = displayDimensions.height / 2
      const ratio =
        cropShape === "circle"
          ? 1
          : aspectPreset === "custom"
            ? customRatio
            : (ASPECT_RATIOS.find((ar) => ar.preset === aspectPreset)?.ratio
              ?? null)
      return clampCrop(
        {
          x: imageCx - prev.width / 2,
          y: imageCy - prev.height / 2,
          width: prev.width,
          height: prev.height,
        },
        displayDimensions.width,
        displayDimensions.height,
        ratio,
      )
    })
  }, [
    setAnchorMode,
    setCrop,
    displayDimensions,
    aspectPreset,
    customRatio,
    cropShape,
  ])

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [fileInputRef])

  const handleUploadDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(true)
    },
    [setIsDragOver],
  )

  const handleUploadDragLeave = useCallback(() => {
    setIsDragOver(false)
  }, [setIsDragOver])

  const handleUploadDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragOver(false)
      void handleFiles(Array.from(e.dataTransfer.files))
    },
    [setIsDragOver, handleFiles],
  )

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : []
      void handleFiles(files)
      e.target.value = ""
    },
    [handleFiles],
  )

  if (isPanel) {
    return (
      <ToolPanelLayout
        canvasDropProps={canvasDropProps}
        canvasContent={
          <div
            ref={wrapperRef}
            className="mx-auto flex min-h-full max-w-6xl flex-col items-center justify-center gap-4"
          >
            {match(status)
              .with({ phase: "idle" }, () => (
                <div className="flex min-h-full w-full items-center justify-center">
                  <div className="w-full max-w-xl rounded-xl border border-dev-border bg-dev-canvas/95 p-4 shadow-2xl shadow-black/30">
                    <UploadZone
                      isDragOver={isDragOver}
                      onClick={handleUploadClick}
                      onDrop={handleUploadDrop}
                      onDragOver={handleUploadDragOver}
                      onDragLeave={handleUploadDragLeave}
                    />
                  </div>
                </div>
              ))
              .with({ phase: "editing" }, ({ imageUrl }) => (
                <div className="rounded-lg border border-dev-border bg-dev-canvas/95 p-3 shadow-2xl shadow-black/30">
                  <div
                    className="relative overflow-hidden rounded bg-dev-inset select-none"
                    style={{
                      width: displayDimensions.width,
                      height: displayDimensions.height,
                    }}
                  >
                    {/* biome-ignore lint/performance/noImgElement: blob URL from URL.createObjectURL is incompatible with next/image */}
                    <img
                      src={imageUrl}
                      alt="Source"
                      className="block"
                      draggable={false}
                      style={{
                        width: displayDimensions.width,
                        height: displayDimensions.height,
                      }}
                    />
                    <CropOverlay
                      crop={crop}
                      anchorMode={anchorMode}
                      cropShape={cropShape}
                      onDragStart={handleDragStart}
                    />
                  </div>
                </div>
              ))
              .with({ phase: "cropped" }, ({ originalUrl, croppedUrl }) => (
                <>
                  <div className="rounded-lg border border-dev-border bg-dev-canvas/95 p-3 shadow-2xl shadow-black/30">
                    <div
                      className="relative overflow-hidden rounded bg-dev-inset select-none"
                      style={{
                        width: displayDimensions.width,
                        height: displayDimensions.height,
                      }}
                    >
                      {/* biome-ignore lint/performance/noImgElement: blob URL */}
                      <img
                        src={originalUrl}
                        alt="Source"
                        className="block"
                        draggable={false}
                        style={{
                          width: displayDimensions.width,
                          height: displayDimensions.height,
                        }}
                      />
                      <CropOverlay
                        crop={crop}
                        anchorMode={anchorMode}
                        cropShape={cropShape}
                        onDragStart={handleDragStart}
                      />
                    </div>
                  </div>
                  <div className="w-full rounded-lg border border-dev-border bg-dev-canvas/95 shadow-xl shadow-black/20">
                    <div className="flex items-center justify-between gap-3 border-b border-dev-border px-4 py-2">
                      <div>
                        <h2 className="text-sm font-semibold text-dev-text">
                          Export Preview
                        </h2>
                        <p className="text-xs text-dev-text-secondary">
                          Adjust the crop area and re-crop to update.
                        </p>
                      </div>
                    </div>
                    <div className="min-h-52 overflow-auto p-5">
                      {/* biome-ignore lint/performance/noImgElement: blob URL from canvas.toBlob is incompatible with next/image */}
                      <img
                        src={croppedUrl}
                        alt="Cropped result"
                        className="mx-auto block max-h-112 max-w-full rounded border border-dev-border"
                      />
                    </div>
                  </div>
                </>
              ))
              .exhaustive()}
          </div>
        }
        sidebarContent={
          <>
            <div>
              <h2 className="text-base font-semibold text-dev-text">Crop</h2>
              <p className="mt-1 text-xs leading-relaxed text-dev-text-secondary">
                Select an area from the canvas, then crop and export.
              </p>
            </div>

            <SourceImagePanel
              sourceImages={sourceImages}
              activeSourceId={activeSourceId}
              onSelectSource={handleSelectSource}
              onRemoveSourceImage={onRemoveSourceImage}
              onRemoveActiveSource={() => onActiveSourceChange?.(null)}
              onAddSourceImages={onAddSourceImages}
              sourceFileInputRef={sourceFileInputRef}
            />

            {status.phase === "editing" || status.phase === "cropped" ? (
              <>
                <CropShapeToolbar
                  cropShape={cropShape}
                  onChange={setCropShape}
                  variant="panel"
                />
                {cropShape !== "circle" && (
                  <AspectRatioToolbar
                    aspectPreset={aspectPreset}
                    numerator={customNumerator}
                    denominator={customDenominator}
                    onChange={handleAspectRatioChange}
                    onNumeratorChange={handleCustomNumeratorChange}
                    onDenominatorChange={handleCustomDenominatorChange}
                    variant="panel"
                  />
                )}
                <AnchorModeToolbar
                  anchorMode={anchorMode}
                  onChange={setAnchorMode}
                  onSetCenter={handleSetCenter}
                  variant="panel"
                />
                <OutputSizeInputs
                  crop={crop}
                  displayDimensions={displayDimensions}
                  onDimensionChange={handleDimensionChange}
                  variant="panel"
                />
              </>
            ) : null}

            <SidebarActions
              primaryAction={
                status.phase === "editing" || status.phase === "cropped"
                  ? {
                      label: "Crop Image",
                      icon: <Crop className="size-4" />,
                      onClick: handleCrop,
                    }
                  : undefined
              }
              download={
                status.phase === "cropped"
                  ? {
                      url: status.croppedUrl,
                      baseName: "cropped-image",
                      format: downloadFormat,
                      onFormatChange: setDownloadFormat,
                    }
                  : undefined
              }
              showAddToSource={status.phase === "cropped"}
              onAddToSource={handleAddToSource}
              showCopy={
                status.phase === "cropped" && Boolean(onCopyToClipboard)
              }
              onCopyToClipboard={() => {
                if (status.phase === "cropped") {
                  void onCopyToClipboard?.(status.croppedBlob)
                }
              }}
              showClear={status.phase !== "idle"}
              onClear={handleClear}
            />
          </>
        }
        hiddenInputs={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileInputChange}
            />
            <input
              ref={sourceFileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleSourceFileInput}
            />
          </>
        }
      />
    )
  }

  return (
    <div className="flex flex-col h-full bg-dev-canvas">
      <div className="flex-1 overflow-auto">
        <div
          className="max-w-4xl mx-auto px-6 py-8"
          ref={wrapperRef}
        >
          <h1 className="text-2xl font-semibold text-dev-text mb-1">
            Image Cropper
          </h1>
          <p className="text-sm text-dev-text-secondary mb-6">
            Upload an image, choose an aspect ratio and anchor mode, then crop
            and download. Everything runs locally in your browser.
          </p>

          {match(status)
            .with({ phase: "idle" }, () => (
              <UploadZone
                isDragOver={isDragOver}
                onClick={handleUploadClick}
                onDrop={handleUploadDrop}
                onDragOver={handleUploadDragOver}
                onDragLeave={handleUploadDragLeave}
              />
            ))
            .with({ phase: "editing" }, ({ imageUrl }) => (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-4 flex-wrap">
                  <CropShapeToolbar
                    cropShape={cropShape}
                    onChange={setCropShape}
                    variant="page"
                  />
                  {cropShape !== "circle" && (
                    <AspectRatioToolbar
                      aspectPreset={aspectPreset}
                      numerator={customNumerator}
                      denominator={customDenominator}
                      onChange={handleAspectRatioChange}
                      onNumeratorChange={handleCustomNumeratorChange}
                      onDenominatorChange={handleCustomDenominatorChange}
                      variant="page"
                    />
                  )}
                  <AnchorModeToolbar
                    anchorMode={anchorMode}
                    onChange={setAnchorMode}
                    onSetCenter={handleSetCenter}
                    variant="page"
                  />
                  <OutputSizeInputs
                    crop={crop}
                    displayDimensions={displayDimensions}
                    onDimensionChange={handleDimensionChange}
                    variant="page"
                  />
                </div>
                <div
                  className="relative bg-dev-inset rounded-md overflow-hidden select-none"
                  style={{
                    width: displayDimensions.width,
                    height: displayDimensions.height,
                  }}
                >
                  {/* biome-ignore lint/performance/noImgElement: blob URL from URL.createObjectURL is incompatible with next/image */}
                  <img
                    src={imageUrl}
                    alt="Source"
                    className="block"
                    draggable={false}
                    style={{
                      width: displayDimensions.width,
                      height: displayDimensions.height,
                    }}
                  />
                  <CropOverlay
                    crop={crop}
                    anchorMode={anchorMode}
                    cropShape={cropShape}
                    onDragStart={handleDragStart}
                  />
                </div>
                <CropActionBar
                  onCrop={handleCrop}
                  onClear={handleClear}
                  isCropped={false}
                />
              </div>
            ))
            .with({ phase: "cropped" }, ({ originalUrl, croppedUrl }) => (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-4 flex-wrap">
                  <CropShapeToolbar
                    cropShape={cropShape}
                    onChange={setCropShape}
                    variant="page"
                  />
                  {cropShape !== "circle" && (
                    <AspectRatioToolbar
                      aspectPreset={aspectPreset}
                      numerator={customNumerator}
                      denominator={customDenominator}
                      onChange={handleAspectRatioChange}
                      onNumeratorChange={handleCustomNumeratorChange}
                      onDenominatorChange={handleCustomDenominatorChange}
                      variant="page"
                    />
                  )}
                  <AnchorModeToolbar
                    anchorMode={anchorMode}
                    onChange={setAnchorMode}
                    onSetCenter={handleSetCenter}
                    variant="page"
                  />
                  <OutputSizeInputs
                    crop={crop}
                    displayDimensions={displayDimensions}
                    onDimensionChange={handleDimensionChange}
                    variant="page"
                  />
                </div>
                <div
                  className="relative bg-dev-inset rounded-md overflow-hidden select-none"
                  style={{
                    width: displayDimensions.width,
                    height: displayDimensions.height,
                  }}
                >
                  {/* biome-ignore lint/performance/noImgElement: blob URL */}
                  <img
                    src={originalUrl}
                    alt="Source"
                    className="block"
                    draggable={false}
                    style={{
                      width: displayDimensions.width,
                      height: displayDimensions.height,
                    }}
                  />
                  <CropOverlay
                    crop={crop}
                    anchorMode={anchorMode}
                    cropShape={cropShape}
                    onDragStart={handleDragStart}
                  />
                </div>
                <CropActionBar
                  onCrop={handleCrop}
                  onClear={handleClear}
                  isCropped={true}
                />
                <div>
                  <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
                    <h3 className="text-sm font-medium text-dev-text">
                      Export Preview
                    </h3>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium bg-dev-accent-green text-white hover:bg-dev-accent-green/90 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  </div>
                  <div className="bg-dev-inset rounded-md p-4 overflow-auto border border-dev-border">
                    {/* biome-ignore lint/performance/noImgElement: blob URL from canvas.toBlob is incompatible with next/image */}
                    <img
                      src={croppedUrl}
                      alt="Cropped result"
                      className="block max-w-full rounded"
                    />
                  </div>
                </div>
              </div>
            ))
            .exhaustive()}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileInputChange}
      />
    </div>
  )
}

type CropShapeToolbarProps = {
  cropShape: CropShape
  onChange: (shape: CropShape) => void
  variant: "panel" | "page"
}

function CropShapeToolbar({
  cropShape,
  onChange,
  variant,
}: CropShapeToolbarProps) {
  if (variant === "page") {
    return (
      <div className="flex items-center gap-1 border-l border-dev-border pl-4">
        {CROP_SHAPES.map(({ label, shape, icon: Icon }) => (
          <button
            key={shape}
            type="button"
            title={label}
            onClick={() => onChange(shape)}
            className={clsx(
              "p-1.5 rounded transition-colors cursor-pointer",
              cropShape === shape
                ? "bg-dev-accent-blue text-white"
                : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
            )}
          >
            <Icon className="w-4 h-4" />
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="mt-3 rounded-md border border-dev-border bg-dev-surface p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-dev-text-secondary">
        Crop Shape
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {CROP_SHAPES.map(({ label, shape, icon: Icon }) => (
          <button
            key={shape}
            type="button"
            onClick={() => onChange(shape)}
            className={clsx(
              "flex items-center justify-center gap-1.5 rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
              cropShape === shape
                ? "bg-dev-accent-blue text-white"
                : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

type AspectRatioToolbarProps = {
  aspectPreset: AspectRatioPreset
  numerator: string
  denominator: string
  onChange: (preset: AspectRatioPreset) => void
  onNumeratorChange: (value: string) => void
  onDenominatorChange: (value: string) => void
  variant: "panel" | "page"
}

function AspectRatioToolbar({
  aspectPreset,
  numerator,
  denominator,
  onChange,
  onNumeratorChange,
  onDenominatorChange,
  variant,
}: AspectRatioToolbarProps) {
  if (variant === "page") {
    return (
      <div className="flex items-center gap-1">
        {ASPECT_RATIOS.map(({ label, preset }) => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            className={clsx(
              "px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer",
              aspectPreset === preset
                ? preset === "custom"
                  ? "bg-amber-500 text-white"
                  : "bg-dev-accent-blue text-white"
                : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
            )}
          >
            {label}
          </button>
        ))}
        {aspectPreset === "custom" && (
          <div className="flex items-center gap-1 ml-1">
            <input
              type="number"
              min="1"
              value={numerator}
              onChange={(e) => onNumeratorChange(e.target.value)}
              className="w-16 sm:w-14 rounded border border-dev-border bg-dev-inset px-1.5 py-1 text-base sm:text-xs text-dev-text text-center"
            />
            <span className="text-xs text-dev-text-secondary">:</span>
            <input
              type="number"
              min="1"
              value={denominator}
              onChange={(e) => onDenominatorChange(e.target.value)}
              className="w-16 sm:w-14 rounded border border-dev-border bg-dev-inset px-1.5 py-1 text-base sm:text-xs text-dev-text text-center"
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mt-3 rounded-md border border-dev-border bg-dev-surface p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-dev-text-secondary">
        Aspect Ratio
      </p>
      <div className="mt-3 grid grid-cols-3 gap-1">
        {ASPECT_RATIOS.map(({ label, preset }) => (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            className={clsx(
              "rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              aspectPreset === preset
                ? preset === "custom"
                  ? "bg-amber-500 text-white"
                  : "bg-dev-accent-blue text-white"
                : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {aspectPreset === "custom" && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            min="1"
            value={numerator}
            onChange={(e) => onNumeratorChange(e.target.value)}
            className="w-full rounded border border-dev-border bg-dev-inset px-2 py-1.5 text-base sm:text-xs text-dev-text text-center"
          />
          <span className="text-xs text-dev-text-secondary">:</span>
          <input
            type="number"
            min="1"
            value={denominator}
            onChange={(e) => onDenominatorChange(e.target.value)}
            className="w-full rounded border border-dev-border bg-dev-inset px-2 py-1.5 text-base sm:text-xs text-dev-text text-center"
          />
        </div>
      )}
    </div>
  )
}

type AnchorModeToolbarProps = {
  anchorMode: "center" | "edge"
  onChange: (mode: "center" | "edge") => void
  onSetCenter: () => void
  variant: "panel" | "page"
}

function AnchorModeToolbar({
  anchorMode,
  onChange,
  onSetCenter,
  variant,
}: AnchorModeToolbarProps) {
  if (variant === "page") {
    return (
      <div className="flex items-center gap-1 border-l border-dev-border pl-4">
        <button
          type="button"
          onClick={onSetCenter}
          title="Expand from center"
          className={clsx(
            "p-1.5 rounded transition-colors cursor-pointer",
            anchorMode === "center"
              ? "bg-dev-accent-blue text-white"
              : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
          )}
        >
          <Crosshair className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onChange("edge")}
          title="Fixed opposite edge"
          className={clsx(
            "p-1.5 rounded transition-colors cursor-pointer",
            anchorMode === "edge"
              ? "bg-dev-accent-blue text-white"
              : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
          )}
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="mt-3 rounded-md border border-dev-border bg-dev-surface p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-dev-text-secondary">
        Resize Anchor
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onSetCenter}
          className={clsx(
            "flex items-center justify-center gap-1.5 rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
            anchorMode === "center"
              ? "bg-dev-accent-blue text-white"
              : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
          )}
        >
          <Crosshair className="size-4" />
          Center
        </button>
        <button
          type="button"
          onClick={() => onChange("edge")}
          className={clsx(
            "flex items-center justify-center gap-1.5 rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
            anchorMode === "edge"
              ? "bg-dev-accent-blue text-white"
              : "bg-dev-button text-dev-text hover:bg-dev-button-hover",
          )}
        >
          <Maximize2 className="size-4" />
          Edge
        </button>
      </div>
    </div>
  )
}

type OutputSizeInputsProps = {
  crop: { width: number; height: number }
  displayDimensions: { scale: number }
  onDimensionChange: (dimension: "width" | "height", value: string) => void
  variant: "panel" | "page"
}

function OutputSizeInputs({
  crop,
  displayDimensions,
  onDimensionChange,
  variant,
}: OutputSizeInputsProps) {
  const width = Math.round(crop.width / displayDimensions.scale)
  const height = Math.round(crop.height / displayDimensions.scale)

  const [draftWidth, setDraftWidth] = useState<string | null>(null)
  const [draftHeight, setDraftHeight] = useState<string | null>(null)

  const displayWidth = draftWidth ?? String(width)
  const displayHeight = draftHeight ?? String(height)

  const commitWidth = useCallback(() => {
    if (draftWidth !== null) {
      onDimensionChange("width", draftWidth)
      setDraftWidth(null)
    }
  }, [draftWidth, onDimensionChange])

  const commitHeight = useCallback(() => {
    if (draftHeight !== null) {
      onDimensionChange("height", draftHeight)
      setDraftHeight(null)
    }
  }, [draftHeight, onDimensionChange])

  if (variant === "page") {
    return (
      <div className="flex items-center gap-1 border-l border-dev-border pl-4">
        <StepperInput
          value={displayWidth}
          onChange={(e) => setDraftWidth(e.target.value)}
          onBlur={commitWidth}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              commitWidth()
              event.currentTarget.blur()
            }
          }}
          onIncrement={() => {
            setDraftWidth(null)
            onDimensionChange("width", String(width + 1))
          }}
          onDecrement={() => {
            setDraftWidth(null)
            onDimensionChange("width", String(Math.max(1, width - 1)))
          }}
          min={1}
          className="w-24"
        />
        <span className="text-xs text-dev-text-secondary">×</span>
        <StepperInput
          value={displayHeight}
          onChange={(e) => setDraftHeight(e.target.value)}
          onBlur={commitHeight}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              commitHeight()
              event.currentTarget.blur()
            }
          }}
          onIncrement={() => {
            setDraftHeight(null)
            onDimensionChange("height", String(height + 1))
          }}
          onDecrement={() => {
            setDraftHeight(null)
            onDimensionChange("height", String(Math.max(1, height - 1)))
          }}
          min={1}
          className="w-24"
        />
        <span className="text-xs text-dev-text-secondary">px</span>
      </div>
    )
  }

  return (
    <div className="mt-3 rounded-md border border-dev-border bg-dev-surface p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-dev-text-secondary">
        Output Size
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="crop-output-width"
            className="text-xs text-dev-text-secondary"
          >
            Width
          </label>
          <StepperInput
            id="crop-output-width"
            value={displayWidth}
            onChange={(e) => setDraftWidth(e.target.value)}
            onBlur={commitWidth}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                commitWidth()
                event.currentTarget.blur()
              }
            }}
            onIncrement={() => {
              setDraftWidth(null)
              onDimensionChange("width", String(width + 1))
            }}
            onDecrement={() => {
              setDraftWidth(null)
              onDimensionChange("width", String(Math.max(1, width - 1)))
            }}
            min={1}
            className="mt-1 w-full"
          />
        </div>
        <div>
          <label
            htmlFor="crop-output-height"
            className="text-xs text-dev-text-secondary"
          >
            Height
          </label>
          <StepperInput
            id="crop-output-height"
            value={displayHeight}
            onChange={(e) => setDraftHeight(e.target.value)}
            onBlur={commitHeight}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                commitHeight()
                event.currentTarget.blur()
              }
            }}
            onIncrement={() => {
              setDraftHeight(null)
              onDimensionChange("height", String(height + 1))
            }}
            onDecrement={() => {
              setDraftHeight(null)
              onDimensionChange("height", String(Math.max(1, height - 1)))
            }}
            min={1}
            className="mt-1 w-full"
          />
        </div>
      </div>
    </div>
  )
}

type CropActionBarProps = {
  onCrop: () => void
  onClear: () => void
  isCropped: boolean
}

function CropActionBar({ onCrop, onClear, isCropped }: CropActionBarProps) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={onCrop}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium bg-dev-accent-blue text-white hover:bg-dev-accent-blue/90 transition-colors cursor-pointer"
      >
        <Crop className="w-4 h-4" />
        {isCropped ? "Re-crop" : "Crop"}
      </button>
      <button
        type="button"
        onClick={onClear}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium bg-dev-button text-dev-text hover:bg-dev-button-hover transition-colors cursor-pointer"
      >
        <Trash2 className="w-4 h-4" />
        Clear
      </button>
    </div>
  )
}

export default memo(ImageCropper)
