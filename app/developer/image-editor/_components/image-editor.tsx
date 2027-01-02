"use client"

import clsx from "clsx"
import type { LucideIcon } from "lucide-react"
import {
  Crop,
  Eraser,
  FileOutput,
  Images,
  Info,
  Layers,
  Scaling,
  X,
} from "lucide-react"
import dynamic from "next/dynamic"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

const BackgroundRemover = dynamic(() => import("./background-remover"), {
  ssr: false,
})
const ImageCropper = dynamic(() => import("./image-cropper/"), { ssr: false })
const ScreenshotStitcher = dynamic(() => import("./image-stitch/"), {
  ssr: false,
})
const ImageScaler = dynamic(() => import("./image-scaler/"), { ssr: false })
const ImageExporter = dynamic(() => import("./image-exporter/"), { ssr: false })

export type EditorTool = "background" | "crop" | "stitch" | "scale" | "export"

export type SourceImage = {
  id: string
  blob: Blob
  url: string
  name: string
  naturalWidth: number
  naturalHeight: number
}

export type BackgroundRemovalResult = {
  blob: Blob
  url: string
}

type ToolItem = {
  id: EditorTool
  name: string
  shortName: string
  description: string
  icon: LucideIcon
}

export type CanvasDropProps = {
  isDragOver: boolean
  overlayLabel: string
  onDragOver: (e: React.DragEvent) => void
  onDragEnter: (e: React.DragEvent) => void
  onDragLeave: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
}

const TOOLS: ToolItem[] = [
  {
    id: "background",
    name: "Background Remover",
    shortName: "Remove",
    description: "Remove an image background with local AI processing.",
    icon: Eraser,
  },
  {
    id: "crop",
    name: "Crop",
    shortName: "Crop",
    description: "Crop one image with presets and center or edge handles.",
    icon: Crop,
  },
  {
    id: "stitch",
    name: "Screenshot Stitcher",
    shortName: "Stitch",
    description: "Stack mobile screenshots in equal frames for landing pages.",
    icon: Images,
  },
  {
    id: "scale",
    name: "Scale",
    shortName: "Scale",
    description: "Resize an image by percentage or explicit dimensions.",
    icon: Scaling,
  },
  {
    id: "export",
    name: "Export",
    shortName: "Export",
    description:
      "Convert an image to PNG, JPEG, WebP, or ICO with quality control.",
    icon: FileOutput,
  },
]

export type ImageEditorProps = {
  infoContent: React.ReactNode
}

function convertBlobToPng(blob: Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const context = canvas.getContext("2d")
      if (!context) {
        reject(new Error("Canvas context unavailable"))
        return
      }
      context.drawImage(img, 0, 0)
      canvas.toBlob((pngBlob) => {
        if (pngBlob) resolve(pngBlob)
        else reject(new Error("PNG conversion failed"))
      }, "image/png")
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error("Failed to load image"))
    }
    img.src = objectUrl
  })
}

function ImageEditor({ infoContent }: ImageEditorProps) {
  const [activeTool, setActiveTool] = useState<EditorTool>("background")
  const [showInfo, setShowInfo] = useState(false)
  const [sourceImages, setSourceImages] = useState<SourceImage[]>([])
  const [backgroundRemovalResults, setBackgroundRemovalResults] = useState<
    Record<string, BackgroundRemovalResult>
  >({})
  const [activeSourceId, setActiveSourceId] = useState<string | null>(null)
  const [workspaceResetKey, setWorkspaceResetKey] = useState(0)
  const [isCanvasDragOver, setIsCanvasDragOver] = useState(false)
  const [droppedFiles, setDroppedFiles] = useState<File[]>([])
  const [droppedFilesKey, setDroppedFilesKey] = useState(0)
  const sourceImagesRef = useRef<SourceImage[]>([])
  const backgroundRemovalResultsRef = useRef<
    Record<string, BackgroundRemovalResult>
  >({})

  useEffect(() => {
    sourceImagesRef.current = sourceImages
  }, [sourceImages])

  useEffect(() => {
    return () => {
      for (const img of sourceImagesRef.current) URL.revokeObjectURL(img.url)
      for (const result of Object.values(backgroundRemovalResultsRef.current)) {
        URL.revokeObjectURL(result.url)
      }
    }
  }, [])

  const addFilesToSourceImages = useCallback(async (files: File[]) => {
    const imageFiles = files.filter((f) => f.type.startsWith("image/"))
    if (imageFiles.length === 0) return []

    const loaded = await Promise.all(
      imageFiles.map(
        (file) =>
          new Promise<SourceImage | null>((resolve) => {
            const url = URL.createObjectURL(file)
            const img = new Image()
            img.onload = () => {
              resolve({
                id: `${file.name}-${file.lastModified}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                blob: file,
                url,
                name: file.name,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
              })
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              resolve(null)
            }
            img.src = url
          }),
      ),
    )

    const valid = loaded.filter((item): item is SourceImage => item !== null)
    if (valid.length === 0) return []

    const nextSourceImages = [...sourceImagesRef.current]
    const added: SourceImage[] = []
    let didAddSource = false

    for (const item of valid) {
      const existing = nextSourceImages.find(
        (img) =>
          img.blob === item.blob
          || (img.name === item.name
            && img.blob.size === item.blob.size
            && img.blob.type === item.blob.type),
      )
      if (existing) {
        URL.revokeObjectURL(item.url)
        added.push(existing)
        continue
      }

      nextSourceImages.push(item)
      added.push(item)
      didAddSource = true
    }

    if (didAddSource) {
      sourceImagesRef.current = nextSourceImages
      setSourceImages(nextSourceImages)
    }

    return added
  }, [])

  const removeSourceImage = useCallback((id: string) => {
    const item = sourceImagesRef.current.find((img) => img.id === id)
    if (item) URL.revokeObjectURL(item.url)

    const nextSourceImages = sourceImagesRef.current.filter(
      (img) => img.id !== id,
    )
    sourceImagesRef.current = nextSourceImages
    setSourceImages(nextSourceImages)

    if (nextSourceImages.length === 0) {
      setBackgroundRemovalResults((previousResults) => {
        for (const result of Object.values(previousResults)) {
          URL.revokeObjectURL(result.url)
        }
        backgroundRemovalResultsRef.current = {}
        return {}
      })
      setActiveSourceId(null)
      setWorkspaceResetKey((key) => key + 1)
      return
    }

    setActiveSourceId((prev) => (prev === id ? null : prev))

    setBackgroundRemovalResults((previousResults) => {
      const previousResult = previousResults[id]
      if (!previousResult) return previousResults

      URL.revokeObjectURL(previousResult.url)
      const nextResults = { ...previousResults }
      delete nextResults[id]
      backgroundRemovalResultsRef.current = nextResults
      return nextResults
    })
  }, [])

  const rememberBackgroundRemovalResult = useCallback(
    (sourceId: string, blob: Blob) => {
      if (!sourceImagesRef.current.some((image) => image.id === sourceId)) {
        return
      }
      const nextResult = {
        blob,
        url: URL.createObjectURL(blob),
      }

      setBackgroundRemovalResults((previousResults) => {
        const previousResult = previousResults[sourceId]
        if (previousResult) URL.revokeObjectURL(previousResult.url)

        const nextResults = {
          ...previousResults,
          [sourceId]: nextResult,
        }
        backgroundRemovalResultsRef.current = nextResults
        return nextResults
      })
    },
    [],
  )

  const clearBackgroundRemovalResult = useCallback((sourceId: string) => {
    setBackgroundRemovalResults((previousResults) => {
      const previousResult = previousResults[sourceId]
      if (!previousResult) return previousResults

      URL.revokeObjectURL(previousResult.url)
      const nextResults = { ...previousResults }
      delete nextResults[sourceId]
      backgroundRemovalResultsRef.current = nextResults
      return nextResults
    })
  }, [])

  const handleClearWorkspace = useCallback(() => {
    setSourceImages((prev) => {
      for (const img of prev) URL.revokeObjectURL(img.url)
      sourceImagesRef.current = []
      return []
    })
    setBackgroundRemovalResults((previousResults) => {
      for (const result of Object.values(previousResults)) {
        URL.revokeObjectURL(result.url)
      }
      backgroundRemovalResultsRef.current = {}
      return {}
    })
    setActiveSourceId(null)
    setWorkspaceResetKey((key) => key + 1)
  }, [])

  const handleCopyToClipboard = useCallback(async (blob: Blob) => {
    try {
      const pngBlob =
        blob.type === "image/png" ? blob : await convertBlobToPng(blob)
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": pngBlob }),
      ])
    } catch {}
  }, [])

  const handleToolSwitch = useCallback((id: EditorTool) => {
    setDroppedFiles([])
    setActiveTool(id)
  }, [])

  const handleCanvasDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsCanvasDragOver(true)
  }, [])
  const handleCanvasDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setIsCanvasDragOver(false)
  }, [])
  const handleCanvasDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsCanvasDragOver(false)
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/"),
      )
      if (files.length === 0) return
      setDroppedFilesKey((key) => key + 1)
      setDroppedFiles(files)
      void addFilesToSourceImages(files)
    },
    [addFilesToSourceImages],
  )

  const canvasDropProps: CanvasDropProps = useMemo(
    () => ({
      isDragOver: isCanvasDragOver,
      overlayLabel:
        activeTool === "stitch"
          ? "Drop images to add to canvas"
          : "Drop an image to get started",
      onDragOver: handleCanvasDragOver,
      onDragEnter: handleCanvasDragOver,
      onDragLeave: handleCanvasDragLeave,
      onDrop: handleCanvasDrop,
    }),
    [
      isCanvasDragOver,
      activeTool,
      handleCanvasDragOver,
      handleCanvasDragLeave,
      handleCanvasDrop,
    ],
  )

  const activeToolMeta =
    TOOLS.find((toolItem) => toolItem.id === activeTool) ?? TOOLS[0]

  return (
    <div className="flex flex-col bg-dev-canvas text-dev-text">
      <div className="flex items-center justify-between gap-4 border-b border-dev-border px-4 py-2">
        <div className="min-w-0">
          <h1 className="text-sm font-medium leading-relaxed text-dev-text truncate">
            Image Editor
          </h1>
          <p className="hidden sm:block text-xs leading-relaxed text-dev-text-secondary truncate">
            {activeToolMeta.name} — {activeToolMeta.description}
          </p>
        </div>
      </div>
      <div className="min-h-[calc(100dvh-6rem)] lg:h-[calc(100dvh-6rem)] bg-dev-canvas text-dev-text flex flex-col lg:grid lg:grid-cols-[4.5rem_minmax(0,1fr)]">
      <aside className="flex lg:flex-col items-center gap-2 border-b lg:border-b-0 lg:border-r border-dev-border bg-dev-inset px-3 py-2 lg:px-2 lg:py-4">
        <div className="hidden lg:flex size-9 items-center justify-center rounded-md border border-dev-border bg-dev-surface text-dev-text-secondary">
          <Layers className="size-4" />
        </div>
        <div className="flex min-w-0 flex-1 lg:flex-none lg:flex-col gap-1 overflow-x-auto no-scrollbar lg:overflow-visible">
          {TOOLS.map((item) => {
            const Icon = item.icon
            const isActive = item.id === activeTool

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleToolSwitch(item.id)}
                className={clsx(
                  "flex shrink-0 min-h-10 lg:min-h-0 lg:flex-col items-center justify-center gap-1 rounded-md px-3 py-2 lg:size-14 lg:px-0 text-xs font-medium transition-colors cursor-pointer",
                  isActive
                    ? "bg-dev-accent-blue text-white"
                    : "text-dev-text-secondary hover:bg-dev-surface hover:text-dev-text",
                )}
                title={item.name}
              >
                <Icon className="size-4" />
                <span className="lg:text-[10px]">{item.shortName}</span>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          onClick={() => setShowInfo(true)}
          aria-label="About Image Editor"
          className="ml-auto shrink-0 lg:ml-0 lg:mt-auto flex items-center justify-center size-10 lg:size-14 rounded-md text-dev-text-secondary hover:bg-dev-surface hover:text-dev-text transition-colors cursor-pointer"
          title="About Image Editor"
        >
          <Info className="size-4" />
        </button>
      </aside>

      <div className="min-h-0 flex-1 bg-dev-canvas lg:flex lg:flex-col relative">
        {showInfo ? (
          <div className="fixed inset-0 z-50 lg:absolute flex flex-col bg-dev-canvas">
            <div className="flex justify-end p-4 shrink-0">
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                aria-label="Close info panel"
                className="flex items-center justify-center size-10 lg:size-8 rounded-md text-dev-text-secondary hover:bg-dev-surface hover:text-dev-text transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{infoContent}</div>
          </div>
        ) : null}
        <div className="flex-1 lg:min-h-0 overflow-visible lg:overflow-hidden">
          <div className={activeTool === "background" ? "h-full" : "hidden"}>
            <BackgroundRemover
              variant="panel"
              isActive={activeTool === "background"}
              activeSourceId={activeSourceId}
              onActiveSourceChange={setActiveSourceId}
              workspaceResetKey={workspaceResetKey}
              onClearWorkspace={handleClearWorkspace}
              onCopyToClipboard={handleCopyToClipboard}
              droppedFiles={droppedFiles}
              droppedFilesKey={droppedFilesKey}
              canvasDropProps={canvasDropProps}
              sourceImages={sourceImages}
              onRemoveSourceImage={removeSourceImage}
              onAddSourceImages={addFilesToSourceImages}
              backgroundRemovalResults={backgroundRemovalResults}
              onBackgroundRemovalResult={rememberBackgroundRemovalResult}
              onClearBackgroundRemovalResult={clearBackgroundRemovalResult}
            />
          </div>
          <div className={activeTool === "crop" ? "h-full" : "hidden"}>
            <ImageCropper
              variant="panel"
              isActive={activeTool === "crop"}
              activeSourceId={activeSourceId}
              onActiveSourceChange={setActiveSourceId}
              workspaceResetKey={workspaceResetKey}
              onClearWorkspace={handleClearWorkspace}
              onCopyToClipboard={handleCopyToClipboard}
              droppedFiles={droppedFiles}
              droppedFilesKey={droppedFilesKey}
              canvasDropProps={canvasDropProps}
              sourceImages={sourceImages}
              onRemoveSourceImage={removeSourceImage}
              onAddSourceImages={addFilesToSourceImages}
            />
          </div>
          <div className={activeTool === "stitch" ? "h-full" : "hidden"}>
            <ScreenshotStitcher
              variant="panel"
              isActive={activeTool === "stitch"}
              workspaceResetKey={workspaceResetKey}
              onClearWorkspace={handleClearWorkspace}
              onCopyToClipboard={handleCopyToClipboard}
              droppedFiles={droppedFiles}
              droppedFilesKey={droppedFilesKey}
              canvasDropProps={canvasDropProps}
              sourceImages={sourceImages}
              onRemoveSourceImage={removeSourceImage}
              onAddSourceImages={addFilesToSourceImages}
            />
          </div>
          <div className={activeTool === "scale" ? "h-full" : "hidden"}>
            <ImageScaler
              variant="panel"
              isActive={activeTool === "scale"}
              activeSourceId={activeSourceId}
              onActiveSourceChange={setActiveSourceId}
              workspaceResetKey={workspaceResetKey}
              onClearWorkspace={handleClearWorkspace}
              onCopyToClipboard={handleCopyToClipboard}
              droppedFiles={droppedFiles}
              droppedFilesKey={droppedFilesKey}
              canvasDropProps={canvasDropProps}
              sourceImages={sourceImages}
              onRemoveSourceImage={removeSourceImage}
              onAddSourceImages={addFilesToSourceImages}
            />
          </div>
          <div className={activeTool === "export" ? "h-full" : "hidden"}>
            <ImageExporter
              variant="panel"
              isActive={activeTool === "export"}
              activeSourceId={activeSourceId}
              onActiveSourceChange={setActiveSourceId}
              workspaceResetKey={workspaceResetKey}
              onClearWorkspace={handleClearWorkspace}
              onCopyToClipboard={handleCopyToClipboard}
              droppedFiles={droppedFiles}
              droppedFilesKey={droppedFilesKey}
              canvasDropProps={canvasDropProps}
              sourceImages={sourceImages}
              onRemoveSourceImage={removeSourceImage}
              onAddSourceImages={addFilesToSourceImages}
            />
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}

export default ImageEditor
