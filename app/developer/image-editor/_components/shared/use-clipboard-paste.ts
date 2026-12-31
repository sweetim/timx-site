import { useEffect } from "react"
import type { SourceImage } from "../image-editor"

type UseClipboardPasteOptions = {
  isActive: boolean
  onFile?: ((file: File) => void) | undefined
  onFiles?: ((files: File[]) => void) | undefined
  onAddSourceImages?: ((files: File[]) => Promise<SourceImage[]>) | undefined
}

function useClipboardPaste({
  isActive,
  onFile,
  onFiles,
  onAddSourceImages,
}: UseClipboardPasteOptions) {
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!isActive) return
      const directFiles = Array.from(e.clipboardData?.files ?? []).filter(
        (file) => file.type.startsWith("image/"),
      )
      const itemFiles =
        directFiles.length > 0
          ? directFiles
          : Array.from(e.clipboardData?.items ?? [])
              .filter(
                (item) =>
                  item.kind === "file" && item.type.startsWith("image/"),
              )
              .map((item) => item.getAsFile())
              .filter((file): file is File => file !== null)
      if (itemFiles.length === 0) return
      e.preventDefault()
      if (onFiles) onFiles(itemFiles)
      else onFile?.(itemFiles[0])
      if (onAddSourceImages) void onAddSourceImages(itemFiles)
    }
    document.addEventListener("paste", handlePaste)
    return () => document.removeEventListener("paste", handlePaste)
  }, [isActive, onFile, onFiles, onAddSourceImages])
}

export default useClipboardPaste
