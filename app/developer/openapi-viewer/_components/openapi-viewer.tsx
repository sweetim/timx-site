"use client"

import clsx from "clsx"
import { AlertTriangle, PanelLeft, RefreshCw, Upload, X } from "lucide-react"
import {
  type FC,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { match } from "ts-pattern"
import { extractEndpoints, parseSpec } from "../_lib/parse-spec"
import { toRecentFilesWithLabels } from "../_lib/recent-files"
import { generateSuggestions } from "../_lib/suggestions"
import {
  loadFileFromHandle,
  loadPastedSpecContent,
  updateHandleMetadata,
  updatePastedSpecMetadata,
  useFileHandles,
} from "../_lib/use-file-handle"
import { EndpointDetail } from "./endpoint-detail"
import { EndpointSidebar } from "./endpoint-sidebar"
import type {
  EndpointGroup,
  OpenApiOperation,
  OpenApiSpec,
  ViewerState,
} from "./types"

import { UploadZone } from "./upload-zone"

const isFileSystemAccessSupported =
  typeof window !== "undefined" && "showOpenFilePicker" in window

const OpenApiViewer: FC<{
  landingHeader: ReactNode
  landingFeatures: ReactNode
}> = ({ landingHeader, landingFeatures }) => {
  const [state, setState] = useState<ViewerState>({ phase: "empty" })
  const [selectedEndpoint, setSelectedEndpoint] =
    useState<OpenApiOperation | null>(null)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const { recentFiles, addHandle, addPastedSpec, removeHandle, refreshFiles } =
    useFileHandles()
  const recentFilesWithLabels = useMemo(
    () => toRecentFilesWithLabels(recentFiles),
    [recentFiles],
  )
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [currentHandle, setCurrentHandle] = useState<FileSystemFileHandle | null>(null)

  const loadRawSpec = useCallback(
    (raw: string, name: string, handle?: FileSystemFileHandle, isPaste?: boolean) => {
      try {
        const spec = parseSpec(raw)
        const endpoints = extractEndpoints(spec)
        setState({ phase: "ready", spec, endpoints })
        setFileName(name)
        setSelectedEndpoint(null)
        setShowSuggestions(false)
        setExpandedGroups(new Set(endpoints.map((g) => g.tag)))
        if (handle) {
          addHandle(handle, spec.info.title, spec.info.version).catch(() => {})
        }
        if (isPaste) {
          addPastedSpec(name, spec.info.title, spec.info.version, raw).catch(
            () => {},
          )
        }
      } catch (error) {
        setState({
          phase: "error",
          message:
            error instanceof Error
              ? error.message
              : "Failed to parse OpenAPI spec",
        })
      }
    },
    [addHandle, addPastedSpec],
  )

  const handleFile = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = () => loadRawSpec(reader.result as string, file.name)
      reader.onerror = () =>
        setState({ phase: "error", message: "Failed to read file" })
      reader.readAsText(file)
    },
    [loadRawSpec],
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile],
  )

  const handleDragOver = useCallback(
    (e: React.DragEvent) => e.preventDefault(),
    [],
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile],
  )

  const handlePaste = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      const isJson = trimmed.startsWith("{") || trimmed.startsWith("[")
      const name = `pasted-spec.${isJson ? "json" : "yaml"}`
      loadRawSpec(text, name, undefined, true)
    },
    [loadRawSpec],
  )

  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text")
      if (text && state.phase === "empty") {
        e.preventDefault()
        handlePaste(text)
      }
    }
    document.addEventListener("paste", handler)
    return () => document.removeEventListener("paste", handler)
  }, [state.phase, handlePaste])

  const suggestions =
    state.phase === "ready" ? generateSuggestions(state.spec) : []

  const handleLoadRecent = useCallback(
    async (fileName: string, source: "file" | "paste") => {
      try {
        if (source === "paste") {
          const raw = await loadPastedSpecContent(fileName)
          if (!raw) {
            setState({
              phase: "error",
              message: `Stored spec "${fileName}" not found. It may have been cleared.`,
            })
            await refreshFiles()
            return
          }
          loadRawSpec(raw, fileName)
          const spec = parseSpec(raw)
          await updatePastedSpecMetadata(
            fileName,
            spec.info.title,
            spec.info.version,
          )
          await refreshFiles()
          return
        }
        const result = await loadFileFromHandle(fileName)
        if (!result) {
          setState({
            phase: "error",
            message: `Permission denied for "${fileName}". Allow file access to reopen recent files.`,
          })
          await refreshFiles()
          return
        }
        const text = await result.file.text()
        const spec = parseSpec(text)
        const endpoints = extractEndpoints(spec)
        setState({ phase: "ready", spec, endpoints })
        setFileName(fileName)
        setSelectedEndpoint(null)
        setShowSuggestions(false)
        setExpandedGroups(new Set(endpoints.map((g) => g.tag)))
        setCurrentHandle(result.handle)
        await updateHandleMetadata(fileName, spec.info.title, spec.info.version)
        await refreshFiles()
      } catch {
        setState({
          phase: "error",
          message: `Failed to re-read "${fileName}". The file may have been moved or permissions were denied.`,
        })
      }
    },
    [loadRawSpec, refreshFiles],
  )

  const handleRemoveRecent = useCallback(
    async (e: React.MouseEvent, fn: string) => {
      e.stopPropagation()
      await removeHandle(fn)
    },
    [removeHandle],
  )

  const openFilePicker = useCallback(async () => {
    if (isFileSystemAccessSupported) {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [
            {
              description: "OpenAPI specifications",
              accept: {
                "application/json": [".json"],
                "text/yaml": [".yaml", ".yml"],
              },
            },
          ],
        })
        const file = await handle.getFile()
        setCurrentHandle(handle)
        const reader = new FileReader()
        reader.onload = () =>
          loadRawSpec(reader.result as string, file.name, handle)
        reader.onerror = () =>
          setState({ phase: "error", message: "Failed to read file" })
        reader.readAsText(file)
      } catch {}
    } else {
      fileInputRef.current?.click()
    }
  }, [loadRawSpec])

  const handleToggleGroup = useCallback((tag: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(tag)) next.delete(tag)
      else next.add(tag)
      return next
    })
  }, [])

  const resetState = useCallback(() => {
    setState({ phase: "empty" })
    setSelectedEndpoint(null)
    setFileName(null)
    setShowSuggestions(false)
    setIsSidebarOpen(false)
    setCurrentHandle(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (history.state?.loaded) history.back()
  }, [])

  useEffect(() => {
    if (!isSidebarOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSidebarOpen(false)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isSidebarOpen])

  const handleSelectEndpoint = useCallback((endpoint: OpenApiOperation) => {
    setSelectedEndpoint(endpoint)
    setShowSuggestions(false)
    setIsSidebarOpen(false)
  }, [])

  const handleRefresh = useCallback(async () => {
    if (!currentHandle) return
    try {
      const file = await currentHandle.getFile()
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const raw = reader.result as string
          const spec = parseSpec(raw)
          const endpoints = extractEndpoints(spec)
          setState({ phase: "ready", spec, endpoints })
          setSelectedEndpoint(null)
          setShowSuggestions(false)
          setExpandedGroups(new Set(endpoints.map((g) => g.tag)))
        } catch (error) {
          setState({
            phase: "error",
            message:
              error instanceof Error
                ? error.message
                : "Failed to parse OpenAPI spec",
          })
        }
      }
      reader.onerror = () =>
        setState({ phase: "error", message: "Failed to read file" })
      reader.readAsText(file)
    } catch {
      setState({
        phase: "error",
        message: "Failed to refresh. The file may have been moved or permissions were denied.",
      })
    }
  }, [currentHandle])

  useEffect(() => {
    if (state.phase === "ready" && history.state?.loaded !== true) {
      history.pushState({ loaded: true }, "")
    }
  }, [state.phase])

  useEffect(() => {
    const handler = () => {
      if (!history.state?.loaded && state.phase === "ready") {
        setState({ phase: "empty" })
        setSelectedEndpoint(null)
        setFileName(null)
        setShowSuggestions(false)
      }
    }
    window.addEventListener("popstate", handler)
    return () => window.removeEventListener("popstate", handler)
  }, [state.phase])

  return (
    <div
      className={clsx(
        "flex flex-col bg-dev-canvas text-dev-text",
        state.phase === "ready" ? "h-full" : "min-h-full",
      )}
    >
      {match(state)
        .with({ phase: "empty" }, () => (
          <div className="flex-1 flex items-center justify-center px-4 py-6 sm:p-8">
            <div className="w-full max-w-2xl">
              {landingHeader}
              <div className="flex flex-col gap-6 sm:gap-8">
                <div className="order-1 sm:order-2">
                  <UploadZone
                    recentFiles={recentFilesWithLabels}
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onInputChange={handleInputChange}
                    onOpenFilePicker={openFilePicker}
                    onLoadRecent={handleLoadRecent}
                    onRemoveRecent={handleRemoveRecent}
                  />
                </div>
                <div className="order-2 sm:order-1">{landingFeatures}</div>
              </div>
            </div>
          </div>
        ))
        .with({ phase: "error" }, ({ message }) => (
          <div className="flex-1 flex items-center justify-center px-4 py-6 sm:p-8">
            <div className="max-w-md text-center">
              <div className="text-dev-accent-red bg-dev-accent-red/10 rounded-lg p-6 mb-4">
                <X className="size-8 mx-auto mb-3" />
                <p className="text-sm">{message}</p>
              </div>
              <button
                type="button"
                className="inline-flex min-h-10 sm:min-h-0 items-center gap-1.5 px-4 py-2 text-sm rounded bg-dev-button hover:bg-dev-button-hover transition-colors cursor-pointer text-dev-text"
                onClick={resetState}
              >
                Try Again
              </button>
            </div>
          </div>
        ))
        .with({ phase: "ready" }, ({ spec, endpoints }) => {
          const readyEndpoints = endpoints as EndpointGroup[]
          const readySpec = spec as OpenApiSpec
          return (
            <>
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-4 px-3 py-2 sm:px-4 border-b border-dev-border">
                <div className="flex items-center gap-2 min-w-0 md:flex-1">
                  <button
                    type="button"
                    onClick={() => setIsSidebarOpen(true)}
                    className="md:hidden inline-flex min-h-9 shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-xs rounded bg-dev-button hover:bg-dev-button-hover transition-colors cursor-pointer text-dev-text"
                  >
                    <PanelLeft size={14} />
                    <span>Endpoints</span>
                  </button>
                  <h1 className="text-sm font-medium text-dev-text md:text-dev-text-secondary truncate min-w-0">
                    <span className="md:hidden">{readySpec.info.title}</span>
                    <span className="hidden md:inline">
                      Upload an OpenAPI 3.x JSON or YAML file to visualize
                      endpoints, parameters, request/response schemas, and get
                      improvement suggestions.
                    </span>
                  </h1>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
                  {currentHandle && (
                    <button
                      type="button"
                      className="inline-flex min-h-9 sm:min-h-0 items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-1 text-xs sm:text-sm rounded bg-dev-button hover:bg-dev-button-hover transition-colors cursor-pointer text-dev-text"
                      onClick={handleRefresh}
                    >
                      <RefreshCw size={14} />
                      <span>Refresh</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={clsx(
                      "inline-flex min-h-9 sm:min-h-0 items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-1 text-xs sm:text-sm rounded transition-colors cursor-pointer",
                      showSuggestions
                        ? "bg-dev-accent-blue text-white"
                        : "bg-dev-button hover:bg-dev-button-hover text-dev-text",
                    )}
                    onClick={() => setShowSuggestions((value) => !value)}
                  >
                    <AlertTriangle size={14} />
                    <span>Suggestions</span>
                    {suggestions.length > 0 && (
                      <span className="text-xs bg-dev-inset px-1.5 rounded-full">
                        {suggestions.length}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-9 sm:min-h-0 items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-1 text-xs sm:text-sm rounded bg-dev-button hover:bg-dev-button-hover transition-colors cursor-pointer text-dev-text"
                    onClick={resetState}
                  >
                    <Upload size={14} />
                    <span>New File</span>
                  </button>
                </div>
              </div>
              <div className="flex flex-1 overflow-hidden">
                <div className="hidden md:flex">
                  <EndpointSidebar
                    specTitle={readySpec.info.title}
                    specVersion={readySpec.info.version}
                    specServers={readySpec.servers}
                    specSecurity={readySpec.security}
                    fileName={fileName}
                    endpoints={readyEndpoints}
                    selectedEndpoint={selectedEndpoint}
                    expandedGroups={expandedGroups}
                    onToggleGroup={handleToggleGroup}
                    onSelectEndpoint={handleSelectEndpoint}
                  />
                </div>
                {isSidebarOpen ? (
                  <div className="fixed inset-0 z-40 flex md:hidden">
                    <button
                      type="button"
                      aria-label="Close endpoints drawer"
                      onClick={() => setIsSidebarOpen(false)}
                      className="no-bounce absolute inset-0 bg-black/60 cursor-default"
                    />
                    <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-dev-canvas shadow-2xl overscroll-contain">
                      <EndpointSidebar
                        specTitle={readySpec.info.title}
                        specVersion={readySpec.info.version}
                        specServers={readySpec.servers}
                        specSecurity={readySpec.security}
                        fileName={fileName}
                        endpoints={readyEndpoints}
                        selectedEndpoint={selectedEndpoint}
                        expandedGroups={expandedGroups}
                        onToggleGroup={handleToggleGroup}
                        onSelectEndpoint={handleSelectEndpoint}
                        onClose={() => setIsSidebarOpen(false)}
                        className="w-full h-full border-r border-dev-border"
                      />
                    </div>
                  </div>
                ) : null}
                <div className="flex-1 min-w-0 overflow-auto">
                  <EndpointDetail
                    endpoint={selectedEndpoint}
                    spec={readySpec}
                    suggestions={suggestions}
                    showSuggestions={showSuggestions}
                    onOpenSidebar={() => setIsSidebarOpen(true)}
                  />
                </div>
              </div>
            </>
          )
        })
        .exhaustive()}
    </div>
  )
}

export default OpenApiViewer
