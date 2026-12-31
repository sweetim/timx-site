import type {
  BackgroundRemovalResult,
  CanvasDropProps,
  SourceImage,
} from "../image-editor"

export type EditorToolProps = {
  variant?: "page" | "panel"
  isActive?: boolean
  activeSourceId?: string | null
  onActiveSourceChange?: (id: string | null) => void
  workspaceResetKey?: number
  onClearWorkspace?: () => void
  onCopyToClipboard?: (blob: Blob) => void | Promise<void>
  droppedFiles?: File[]
  droppedFilesKey?: number
  canvasDropProps?: CanvasDropProps
  sourceImages?: SourceImage[]
  onRemoveSourceImage?: (id: string) => void
  onAddSourceImages?: (files: File[]) => Promise<SourceImage[]>
  backgroundRemovalResults?: Record<string, BackgroundRemovalResult>
  onBackgroundRemovalResult?: (sourceId: string, blob: Blob) => void
  onClearBackgroundRemovalResult?: (sourceId: string) => void
}
