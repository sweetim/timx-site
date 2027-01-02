"use client"

import clsx from "clsx"
import { format } from "date-fns/format"
import { parseISO } from "date-fns/parseISO"
import {
  CalendarDays,
  Check,
  Download,
  Loader2,
  LogOut,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { match } from "ts-pattern"
import {
  buildGitropolisShareUrl,
  formatBuildingStyleLabel,
  formatCombineModeLabel,
} from "../_lib/share"
import type {
  TownBuilderWorkerRequest,
  TownBuilderWorkerResponse,
} from "../_lib/town-builder.worker"
import { buildPackedTownData } from "../_lib/town-mesh"
import type { PackedTownBuildResult } from "../_lib/town-packed-types"
import type { TimeOfDayPreset, TownBuildingStyle } from "../_lib/town-types"
import {
  BUILDING_STYLE_OPTIONS,
  COMBINE_MODE_OPTIONS,
  MobileTownControls,
} from "./mobile-town-controls"
import { type HoveredCellPayload, TownSceneController } from "./town-scene"
import type {
  AllYearsCombineMode,
  GithubUser,
  YearContributions,
  YearSelection,
} from "./types"

type ContributionTownProps = {
  yearContributions?: YearContributions
  yearsContributions?: YearContributions[]
  availableYears?: number[]
  selectedYear?: YearSelection
  onSelectYear?: (selection: YearSelection) => void
  combineMode?: AllYearsCombineMode
  onSelectCombineMode?: (mode: AllYearsCombineMode) => void
  buildingStyle?: TownBuildingStyle
  onSelectBuildingStyle?: (style: TownBuildingStyle) => void
  initialTimeOfDay?: TimeOfDayPreset
  staticTimeOfDay?: TimeOfDayPreset
  disableInitialPopIn?: boolean
  isDemoMode?: boolean
  shareUsername?: string
  user?: GithubUser
  onSwitchToHeatmap?: () => void
  onSignOut?: () => void
  headerRightSlot?: ReactNode
  hideChrome?: boolean
  headingAsH1?: boolean
}

let cachedWebGlSupport: boolean | null = null

function detectWebGlSupport(): boolean {
  if (typeof window === "undefined") return true
  if (cachedWebGlSupport !== null) return cachedWebGlSupport
  try {
    const canvas = document.createElement("canvas")
    cachedWebGlSupport = Boolean(
      (window.WebGL2RenderingContext && canvas.getContext("webgl2"))
        || canvas.getContext("webgl"),
    )
  } catch {
    cachedWebGlSupport = false
  }
  return cachedWebGlSupport
}

function subscribeNever() {
  return () => undefined
}

const MAX_CACHED_TOWN_BUILDS = 3
const BUILD_INDICATOR_DELAY_MS = 120

export function ContributionTown({
  yearContributions,
  yearsContributions,
  availableYears,
  selectedYear,
  onSelectYear,
  combineMode = "archipelago",
  onSelectCombineMode,
  buildingStyle = "coastal",
  onSelectBuildingStyle,
  initialTimeOfDay = "morning",
  staticTimeOfDay,
  disableInitialPopIn = false,
  isDemoMode = false,
  shareUsername,
  user,
  onSwitchToHeatmap,
  onSignOut,
  headerRightSlot,
  hideChrome = false,
  headingAsH1 = false,
}: ContributionTownProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<TownSceneController | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const workerFailedRef = useRef(false)
  const latestBuildRequestIdRef = useRef(0)
  const pendingRequestMetaRef = useRef(
    new Map<number, { selectionKey: string; layoutKey: string }>(),
  )
  const buildCacheRef = useRef(new Map<string, PackedTownBuildResult>())
  const cachedYearsRef = useRef<YearContributions[] | null>(null)
  const appliedResultRef = useRef<{
    selectionKey: string
    layoutKey: string
    result: PackedTownBuildResult
  } | null>(null)
  const spinnerTimeoutRef = useRef<number | null>(null)
  const shareResetTimeoutRef = useRef<number | null>(null)
  const webGlSupported = useSyncExternalStore(
    subscribeNever,
    detectWebGlSupport,
    () => true,
  )

  const resolvedYears = useMemo(() => {
    if (yearsContributions && yearsContributions.length > 0) {
      return yearsContributions
    }
    return yearContributions ? [yearContributions] : []
  }, [yearContributions, yearsContributions])

  const defaultSelection: YearSelection =
    resolvedYears.length > 1
      ? "all"
      : (resolvedYears[0]?.year ?? new Date().getUTCFullYear())

  const resolvedSelection: YearSelection = selectedYear ?? defaultSelection
  const datasetKey = useMemo(
    () =>
      resolvedYears
        .map((entry) => `${entry.year}:${entry.totalContributions}`)
        .join(","),
    [resolvedYears],
  )
  const layoutKey = `${resolvedSelection}-${combineMode}-${datasetKey}`
  const selectionKey = `${layoutKey}-${buildingStyle}`
  const activeSelectionKeyRef = useRef(selectionKey)
  const previousLayoutKeyRef = useRef<string | null>(null)

  const [isDarkHud, setIsDarkHud] = useState(
    (staticTimeOfDay ?? initialTimeOfDay) === "twilight",
  )
  const [muted, setMuted] = useState(true)
  const [shareCopied, setShareCopied] = useState(false)
  const [isBuildingTown, setIsBuildingTown] = useState(false)
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false)
  const [hoveredState, setHoveredState] = useState<{
    selectionKey: string
    payload: HoveredCellPayload | null
  }>({ selectionKey, payload: null })
  const [selectedState, setSelectedState] = useState<{
    selectionKey: string
    payload: HoveredCellPayload | null
  }>({ selectionKey, payload: null })

  const townSummary = useMemo(() => {
    const sortedAscending = [...resolvedYears].sort(
      (first, second) => first.year - second.year,
    )
    if (resolvedSelection === "all") {
      const years = sortedAscending.map((entry) => entry.year)
      const totalContributions = sortedAscending.reduce(
        (sum, entry) => sum + entry.totalContributions,
        0,
      )
      return {
        yearSelection: "all" as const,
        combineMode,
        years,
        totalContributions,
      }
    }
    const matchedYear =
      sortedAscending.find((entry) => entry.year === resolvedSelection)
      ?? sortedAscending[sortedAscending.length - 1]
    return {
      yearSelection: matchedYear?.year ?? resolvedSelection,
      combineMode: null as AllYearsCombineMode | null,
      years: matchedYear ? [matchedYear.year] : [],
      totalContributions: matchedYear?.totalContributions ?? 0,
    }
  }, [resolvedYears, resolvedSelection, combineMode])

  const clearSpinnerTimer = useCallback(() => {
    if (spinnerTimeoutRef.current !== null) {
      window.clearTimeout(spinnerTimeoutRef.current)
      spinnerTimeoutRef.current = null
    }
  }, [])

  const applyPackedResult = useCallback(
    (
      result: PackedTownBuildResult,
      nextSelectionKey: string,
      nextLayoutKey: string,
    ) => {
      appliedResultRef.current = {
        selectionKey: nextSelectionKey,
        layoutKey: nextLayoutKey,
        result,
      }
      const controller = controllerRef.current
      if (!controller) return
      const preserveCamera = previousLayoutKeyRef.current === nextLayoutKey
      previousLayoutKeyRef.current = nextLayoutKey
      controller.setPackedTownData(result, { preserveCamera })
    },
    [],
  )

  const runSynchronousFallback = useCallback(
    (
      years: YearContributions[],
      selection: YearSelection,
      mode: AllYearsCombineMode,
      style: TownBuildingStyle,
      targetSelectionKey: string,
      targetLayoutKey: string,
      requestId: number,
    ) => {
      const result = buildPackedTownData(years, selection, mode, style)
      if (requestId !== latestBuildRequestIdRef.current) return
      const cache = buildCacheRef.current
      cache.delete(targetSelectionKey)
      cache.set(targetSelectionKey, result)
      while (cache.size > MAX_CACHED_TOWN_BUILDS) {
        const oldestKey = cache.keys().next().value
        if (oldestKey === undefined) break
        cache.delete(oldestKey)
      }
      clearSpinnerTimer()
      setIsBuildingTown(false)
      applyPackedResult(result, targetSelectionKey, targetLayoutKey)
    },
    [applyPackedResult, clearSpinnerTimer],
  )

  useEffect(() => {
    activeSelectionKeyRef.current = selectionKey
  }, [selectionKey])

  useEffect(() => {
    if (!webGlSupported) return
    const container = containerRef.current
    if (!container) return

    const controller = new TownSceneController({
      container,
      initialTimeOfDay,
      staticTimeOfDay,
      disableInitialPopIn,
      onHoverCell: (payload) =>
        setHoveredState({
          selectionKey: activeSelectionKeyRef.current,
          payload,
        }),
      onSelectCell: (payload) =>
        setSelectedState({
          selectionKey: activeSelectionKeyRef.current,
          payload,
        }),
      onDarkThemeChange: (isDark) => setIsDarkHud(isDark),
    })
    controllerRef.current = controller
    previousLayoutKeyRef.current = null

    if (
      appliedResultRef.current
      && appliedResultRef.current.selectionKey === activeSelectionKeyRef.current
    ) {
      previousLayoutKeyRef.current = appliedResultRef.current.layoutKey
      controller.setPackedTownData(appliedResultRef.current.result, {
        preserveCamera: false,
      })
    }

    return () => {
      controller.dispose()
      controllerRef.current = null
      previousLayoutKeyRef.current = null
    }
  }, [disableInitialPopIn, initialTimeOfDay, staticTimeOfDay, webGlSupported])

  useEffect(() => {
    if (!webGlSupported) return
    if (typeof Worker === "undefined") {
      workerFailedRef.current = true
      return
    }

    let worker: Worker
    try {
      worker = new Worker(
        new URL("../_lib/town-builder.worker.ts", import.meta.url),
      )
    } catch {
      workerFailedRef.current = true
      return
    }

    const pendingMeta = pendingRequestMetaRef.current
    worker.onmessage = (event: MessageEvent<TownBuilderWorkerResponse>) => {
      const message = event.data
      const meta = pendingMeta.get(message.requestId)
      pendingMeta.delete(message.requestId)
      if (!meta || message.requestId !== latestBuildRequestIdRef.current) {
        return
      }
      clearSpinnerTimer()
      setIsBuildingTown(false)
      if (message.status === "ok") {
        const cache = buildCacheRef.current
        cache.delete(meta.selectionKey)
        cache.set(meta.selectionKey, message.result)
        while (cache.size > MAX_CACHED_TOWN_BUILDS) {
          const oldestKey = cache.keys().next().value
          if (oldestKey === undefined) break
          cache.delete(oldestKey)
        }
        applyPackedResult(message.result, meta.selectionKey, meta.layoutKey)
      }
    }

    worker.onerror = () => {
      workerFailedRef.current = true
      clearSpinnerTimer()
      setIsBuildingTown(false)
    }

    workerRef.current = worker

    return () => {
      worker.terminate()
      workerRef.current = null
      pendingMeta.clear()
      clearSpinnerTimer()
    }
  }, [applyPackedResult, clearSpinnerTimer, webGlSupported])

  useEffect(() => {
    if (!webGlSupported) return
    if (cachedYearsRef.current !== resolvedYears) {
      buildCacheRef.current.clear()
      cachedYearsRef.current = resolvedYears
    }

    const requestId = ++latestBuildRequestIdRef.current
    clearSpinnerTimer()

    const cached = buildCacheRef.current.get(selectionKey)
    if (cached) {
      // Refresh LRU insertion order
      buildCacheRef.current.delete(selectionKey)
      buildCacheRef.current.set(selectionKey, cached)
      setIsBuildingTown(false)
      applyPackedResult(cached, selectionKey, layoutKey)
      return
    }

    spinnerTimeoutRef.current = window.setTimeout(() => {
      if (requestId === latestBuildRequestIdRef.current) {
        setIsBuildingTown(true)
      }
    }, BUILD_INDICATOR_DELAY_MS)

    const worker = workerRef.current
    if (worker && !workerFailedRef.current) {
      pendingRequestMetaRef.current.set(requestId, { selectionKey, layoutKey })
      const request: TownBuilderWorkerRequest = {
        requestId,
        years: resolvedYears,
        selection: resolvedSelection,
        combineMode,
        buildingStyle,
      }
      try {
        worker.postMessage(request)
        return
      } catch {
        pendingRequestMetaRef.current.delete(requestId)
        workerFailedRef.current = true
      }
    }

    const fallbackFrameId = window.requestAnimationFrame(() => {
      runSynchronousFallback(
        resolvedYears,
        resolvedSelection,
        combineMode,
        buildingStyle,
        selectionKey,
        layoutKey,
        requestId,
      )
    })

    return () => {
      window.cancelAnimationFrame(fallbackFrameId)
      clearSpinnerTimer()
    }
  }, [
    applyPackedResult,
    buildingStyle,
    clearSpinnerTimer,
    combineMode,
    layoutKey,
    resolvedSelection,
    resolvedYears,
    runSynchronousFallback,
    selectionKey,
    webGlSupported,
  ])

  useEffect(() => {
    controllerRef.current?.setStaticTimeOfDay(staticTimeOfDay)
  }, [staticTimeOfDay])

  useEffect(() => {
    controllerRef.current?.setMuted(muted)
  }, [muted])

  useEffect(() => {
    return () => {
      if (shareResetTimeoutRef.current !== null) {
        window.clearTimeout(shareResetTimeoutRef.current)
      }
    }
  }, [])

  const hovered =
    hoveredState.selectionKey === selectionKey ? hoveredState.payload : null
  const selected =
    selectedState.selectionKey === selectionKey ? selectedState.payload : null
  const activeInspection = hovered ?? selected

  const glassSurfaceClass = isDarkHud
    ? "border-white/15 bg-slate-950/60 text-slate-100"
    : "border-[#122033]/12 bg-[#fffaf2]/78 text-[#122033]"

  const mutedTextClass = isDarkHud ? "text-slate-300" : "text-[#425a75]"

  const yearRangeLabel =
    townSummary.years.length > 1
      ? `${townSummary.years[0]}–${townSummary.years[townSummary.years.length - 1]}`
      : String(townSummary.years[0] ?? "")

  const handleExportPng = () => {
    const controller = controllerRef.current
    if (!controller) return
    const dataUrl = controller.exportPngDataUrl()
    const link = document.createElement("a")
    link.href = dataUrl
    const styleSuffix = buildingStyle === "coastal" ? "" : `-${buildingStyle}`
    link.download = match(townSummary.yearSelection)
      .with(
        "all",
        () => `gitropolis-all-years-${combineMode}${styleSuffix}.png`,
      )
      .otherwise((year) => `gitropolis-${year}${styleSuffix}.png`)
    link.click()
  }

  const handleReplay = () => {
    controllerRef.current?.replayBuildAnimation()
  }

  const handleShare = async () => {
    const shareUrl = buildGitropolisShareUrl({
      origin: window.location.origin,
      username: shareUsername ?? user?.login,
      year: resolvedSelection,
      combineMode,
      buildingStyle,
    })

    let copied = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        copied = true
      }
    } catch {
      copied = false
    }

    if (!copied) {
      try {
        const temporaryInput = document.createElement("textarea")
        temporaryInput.value = shareUrl
        temporaryInput.setAttribute("readonly", "true")
        temporaryInput.style.position = "fixed"
        temporaryInput.style.opacity = "0"
        document.body.appendChild(temporaryInput)
        temporaryInput.select()
        copied = document.execCommand("copy")
        document.body.removeChild(temporaryInput)
      } catch {
        copied = false
      }
    }

    if (copied) {
      setShareCopied(true)
      if (shareResetTimeoutRef.current !== null) {
        window.clearTimeout(shareResetTimeoutRef.current)
      }
      shareResetTimeoutRef.current = window.setTimeout(() => {
        setShareCopied(false)
        shareResetTimeoutRef.current = null
      }, 2000)
    }
  }

  const formatTooltipDate = (isoDate: string): string => {
    try {
      return format(parseISO(isoDate), "MMM d, yyyy")
    } catch {
      return isoDate
    }
  }

  const formatCalendarMonthDay = (monthDay: string): string => {
    try {
      return format(parseISO(`2024-${monthDay}`), "MMM d")
    } catch {
      return monthDay
    }
  }

  const showCombineModeBar =
    resolvedSelection === "all"
    && resolvedYears.length > 1
    && Boolean(onSelectCombineMode)

  const styleDescriptor =
    buildingStyle === "coastal"
      ? "coastal"
      : `${formatBuildingStyleLabel(buildingStyle)}-style`

  const ariaSummary = match(townSummary.yearSelection)
    .with("all", () =>
      match(combineMode)
        .with(
          "archipelago",
          () =>
            `Interactive 3D ${styleDescriptor} archipelago representing ${townSummary.totalContributions.toLocaleString()} contributions across ${townSummary.years.length} years (${yearRangeLabel})`,
        )
        .with(
          "rings",
          () =>
            `Interactive 3D ${styleDescriptor} rings island representing ${townSummary.totalContributions.toLocaleString()} contributions across ${townSummary.years.length} years (${yearRangeLabel})`,
        )
        .with(
          "almanac",
          () =>
            `Interactive 3D ${styleDescriptor} almanac island combining ${townSummary.totalContributions.toLocaleString()} contributions across ${townSummary.years.length} years (${yearRangeLabel})`,
        )
        .with(
          "metropolis",
          () =>
            `Interactive 3D ${styleDescriptor} metropolis representing ${townSummary.totalContributions.toLocaleString()} contributions across ${townSummary.years.length} years (${yearRangeLabel})`,
        )
        .exhaustive(),
    )
    .otherwise(
      (year) =>
        `Interactive 3D ${styleDescriptor} town representing ${townSummary.totalContributions.toLocaleString()} contributions in ${year}`,
    )

  if (!webGlSupported) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#cbe4f5] p-6 text-center text-[#122033]">
        <div className="max-w-sm rounded-2xl border border-[#122033]/15 bg-[#fffaf2]/90 p-6 shadow-lg backdrop-blur-md">
          <h2 className="font-display text-xl font-bold">WebGL unavailable</h2>
          <p className="mt-2 text-sm text-[#3d546e]">
            Your browser could not start a 3D context for Gitropolis. You can
            still view the contribution calendar heatmap.
          </p>
          {onSwitchToHeatmap ? (
            <button
              type="button"
              onClick={onSwitchToHeatmap}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#122033] px-4 py-2 text-sm font-semibold text-[#fffaf2]"
            >
              <CalendarDays className="size-4" />
              Open Heatmap
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div
        ref={containerRef}
        role="img"
        className="h-full w-full"
        aria-label={ariaSummary}
      />

      {!hideChrome && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:flex-wrap lg:p-4">
            <div
              className={clsx(
                "pointer-events-auto flex min-h-11 min-w-0 items-center gap-2 rounded-full border px-3 py-1.5 shadow-sm backdrop-blur-md transition-colors duration-700 lg:flex-wrap lg:gap-2.5 lg:rounded-2xl",
                glassSurfaceClass,
              )}
            >
              <Link
                href="/"
                className="font-display shrink-0 text-sm font-extrabold tracking-tight hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
              >
                timx
              </Link>
              <span
                className={clsx(
                  "h-4 w-px shrink-0 transition-colors duration-700",
                  isDarkHud ? "bg-white/20" : "bg-[#122033]/15",
                )}
                aria-hidden="true"
              />
              {headingAsH1 ? (
                <h1 className="font-display shrink-0 text-sm font-bold">
                  {user ? `@${user.login}'s Gitropolis` : "Gitropolis"}
                </h1>
              ) : (
                <span className="font-display shrink-0 text-sm font-bold">
                  Gitropolis
                </span>
              )}

              {user ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Image
                    src={user.avatarUrl}
                    alt={user.login}
                    width={22}
                    height={22}
                    className="size-5.5 rounded-full"
                  />
                  <span
                    className={clsx(
                      "hidden text-xs font-medium transition-colors duration-700 lg:inline",
                      mutedTextClass,
                    )}
                  >
                    @{user.login}
                  </span>
                </div>
              ) : isDemoMode ? (
                <span
                  className={clsx(
                    "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors duration-700",
                    isDarkHud
                      ? "bg-amber-400/20 text-amber-200"
                      : "bg-[#d94b2b]/12 text-[#a8351c]",
                  )}
                >
                  Demo Island
                </span>
              ) : null}

              {availableYears && availableYears.length > 1 && onSelectYear ? (
                <select
                  aria-label="Select contribution year"
                  value={String(resolvedSelection)}
                  onChange={(event) =>
                    onSelectYear(
                      event.target.value === "all"
                        ? "all"
                        : Number(event.target.value),
                    )
                  }
                  className={clsx(
                    "hidden h-7.5 cursor-pointer rounded-lg border px-2 text-xs font-semibold outline-none transition-colors duration-700 focus-visible:ring-2 focus-visible:ring-[#d94b2b] lg:block",
                    isDarkHud
                      ? "border-white/20 bg-slate-900/80 text-slate-100"
                      : "border-[#122033]/15 bg-white/80 text-[#122033]",
                  )}
                >
                  <option value="all">All years</option>
                  {availableYears.map((year) => (
                    <option
                      key={year}
                      value={year}
                    >
                      {year}
                    </option>
                  ))}
                </select>
              ) : (
                <span
                  className={clsx(
                    "hidden tabular-nums text-xs font-semibold transition-colors duration-700 lg:inline",
                    mutedTextClass,
                  )}
                >
                  {match(townSummary.yearSelection)
                    .with("all", () => `All years (${yearRangeLabel})`)
                    .otherwise((year) => String(year))}
                </span>
              )}

              <span
                className={clsx(
                  "hidden tabular-nums text-xs font-medium transition-colors duration-700 xl:inline",
                  mutedTextClass,
                )}
              >
                {townSummary.totalContributions.toLocaleString()} contribution
                {townSummary.totalContributions === 1 ? "" : "s"}
              </span>
            </div>

            <div className="pointer-events-auto flex shrink-0 items-center justify-end gap-2 lg:flex-wrap">
              <div className="hidden items-center justify-end gap-2 lg:flex lg:flex-wrap">
              {onSelectBuildingStyle ? (
                <fieldset
                  aria-label="Building style"
                  className={clsx(
                    "flex h-11 items-center gap-0.5 rounded-full border p-1.5 shadow-sm backdrop-blur-md transition-colors duration-700",
                    glassSurfaceClass,
                  )}
                >
                  {BUILDING_STYLE_OPTIONS.map((option) => {
                    const isActive = buildingStyle === option.style
                    return (
                      <button
                        key={option.style}
                        type="button"
                        onClick={() => onSelectBuildingStyle(option.style)}
                        aria-pressed={isActive}
                        title={option.description}
                        className={clsx(
                          "inline-flex h-7.5 cursor-pointer items-center rounded-full px-2.5 text-xs font-semibold transition-colors duration-700",
                          isActive
                            ? isDarkHud
                              ? "bg-amber-300 text-slate-950"
                              : "bg-[#122033] text-[#fffaf2]"
                            : isDarkHud
                              ? "text-slate-200 hover:bg-white/10"
                              : "text-[#2c445f] hover:bg-[#122033]/8",
                        )}
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              {showCombineModeBar && onSelectCombineMode ? (
                <fieldset
                  aria-label="Combine all years mode"
                  className={clsx(
                    "flex h-11 items-center gap-0.5 rounded-full border p-1.5 shadow-sm backdrop-blur-md transition-colors duration-700",
                    glassSurfaceClass,
                  )}
                >
                  {COMBINE_MODE_OPTIONS.map((option) => {
                    const isActive = combineMode === option.mode
                    return (
                      <button
                        key={option.mode}
                        type="button"
                        onClick={() => onSelectCombineMode(option.mode)}
                        aria-pressed={isActive}
                        title={option.description}
                        className={clsx(
                          "inline-flex h-7.5 cursor-pointer items-center rounded-full px-2.5 text-xs font-semibold transition-colors duration-700",
                          isActive
                            ? isDarkHud
                              ? "bg-amber-300 text-slate-950"
                              : "bg-[#122033] text-[#fffaf2]"
                            : isDarkHud
                              ? "text-slate-200 hover:bg-white/10"
                              : "text-[#2c445f] hover:bg-[#122033]/8",
                        )}
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              <div
                className={clsx(
                  "flex h-11 items-center gap-1 rounded-full border p-1.5 shadow-sm backdrop-blur-md transition-colors duration-700",
                  glassSurfaceClass,
                )}
              >
                {onSwitchToHeatmap ? (
                  <button
                    type="button"
                    onClick={onSwitchToHeatmap}
                    aria-label="Switch to heatmap view"
                    title="View heatmap"
                    className={clsx(
                      "flex h-7.5 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors",
                      isDarkHud ? "hover:bg-white/10" : "hover:bg-[#122033]/8",
                    )}
                  >
                    <CalendarDays
                      className="size-3.5"
                      aria-hidden="true"
                    />
                    <span className="hidden md:inline">Heatmap</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => setMuted((previous) => !previous)}
                  aria-label={
                    muted ? "Unmute sound effects" : "Mute sound effects"
                  }
                  title={muted ? "Enable cozy plop sound" : "Mute sound"}
                  className={clsx(
                    "flex size-7.5 cursor-pointer items-center justify-center rounded-full transition-colors",
                    isDarkHud ? "hover:bg-white/10" : "hover:bg-[#122033]/8",
                  )}
                >
                  {muted ? (
                    <VolumeX
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Volume2
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label="Replay town build animation"
                  title="Replay build animation"
                  className={clsx(
                    "flex size-7.5 cursor-pointer items-center justify-center rounded-full transition-colors",
                    isDarkHud ? "hover:bg-white/10" : "hover:bg-[#122033]/8",
                  )}
                >
                  <RotateCcw
                    className="size-3.5"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={handleExportPng}
                  aria-label="Export town as PNG"
                  title="Save PNG snapshot"
                  className={clsx(
                    "flex size-7.5 cursor-pointer items-center justify-center rounded-full transition-colors",
                    isDarkHud ? "hover:bg-white/10" : "hover:bg-[#122033]/8",
                  )}
                >
                  <Download
                    className="size-3.5"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={
                    shareCopied ? "Share link copied" : "Copy share link"
                  }
                  title={shareCopied ? "Copied!" : "Copy share link"}
                  className={clsx(
                    "flex h-7.5 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors",
                    shareCopied
                      ? isDarkHud
                        ? "bg-emerald-400/20 text-emerald-200"
                        : "bg-emerald-600/15 text-emerald-800"
                      : isDarkHud
                        ? "hover:bg-white/10"
                        : "hover:bg-[#122033]/8",
                  )}
                >
                  {shareCopied ? (
                    <>
                      <Check
                        className="size-3.5"
                        aria-hidden="true"
                      />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2
                        className="size-3.5"
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">Share</span>
                    </>
                  )}
                </button>

                {onSignOut ? (
                  <button
                    type="button"
                    onClick={onSignOut}
                    aria-label="Sign out"
                    title="Sign out"
                    className={clsx(
                      "flex size-7.5 cursor-pointer items-center justify-center rounded-full transition-colors",
                      isDarkHud ? "hover:bg-white/10" : "hover:bg-[#122033]/8",
                    )}
                  >
                    <LogOut
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </div>
              </div>

              {headerRightSlot}
            </div>
          </div>

          <MobileTownControls
            isDarkHud={isDarkHud}
            glassSurfaceClass={glassSurfaceClass}
            mutedTextClass={mutedTextClass}
            isOpen={isMobileControlsOpen}
            onOpenChange={setIsMobileControlsOpen}
            user={user}
            isDemoMode={isDemoMode}
            availableYears={availableYears}
            selectedYear={resolvedSelection}
            yearRangeLabel={yearRangeLabel}
            totalContributions={townSummary.totalContributions}
            onSelectYear={onSelectYear}
            buildingStyle={buildingStyle}
            onSelectBuildingStyle={onSelectBuildingStyle}
            combineMode={combineMode}
            showCombineModeBar={showCombineModeBar}
            onSelectCombineMode={onSelectCombineMode}
            muted={muted}
            onToggleMuted={() => setMuted((previous) => !previous)}
            onReplay={handleReplay}
            onExportPng={handleExportPng}
            onShare={handleShare}
            shareCopied={shareCopied}
            onSwitchToHeatmap={onSwitchToHeatmap}
            onSignOut={onSignOut}
          />

          {isBuildingTown ? (
            <div className="pointer-events-none absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] left-1/2 z-30 -translate-x-1/2 lg:top-18">
              <div
                className={clsx(
                  "flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-colors duration-700",
                  glassSurfaceClass,
                )}
                role="status"
              >
                <Loader2
                  className="size-3.5 animate-spin text-[#d94b2b]"
                  aria-hidden="true"
                />
                Building{" "}
                {townSummary.yearSelection === "all"
                  ? formatCombineModeLabel(combineMode)
                  : townSummary.yearSelection}
                …
              </div>
            </div>
          ) : null}

          {activeInspection ? (
            <div
              className={clsx(
                "pointer-events-auto absolute inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.25rem)] z-20 mx-auto max-w-sm rounded-2xl border px-3.5 py-2.5 shadow-md backdrop-blur-md transition-colors duration-700 lg:pointer-events-none lg:inset-x-auto lg:right-4 lg:bottom-4 lg:left-auto lg:mx-0 lg:max-w-none",
                isMobileControlsOpen && "hidden lg:block",
                glassSurfaceClass,
              )}
              role="status"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold leading-tight">
                    {activeInspection.cell.buildingLabel}
                    {townSummary.yearSelection === "all"
                    && townSummary.combineMode !== "almanac"
                    && activeInspection.cell.islandYear !== null
                      ? ` · ${activeInspection.cell.islandYear}`
                      : ""}
                  </p>
                  <p
                    className={clsx(
                      "mt-0.5 tabular-nums text-xs transition-colors duration-700",
                      mutedTextClass,
                    )}
                  >
                    {match(activeInspection.cell.period)
                      .with(
                        { granularity: "day" },
                        (period) =>
                          `${period.contributionCount} contribution${
                            period.contributionCount === 1 ? "" : "s"
                          } · ${formatTooltipDate(period.date)}`,
                      )
                      .with(
                        { granularity: "week" },
                        (period) =>
                          `${period.contributionCount} contribution${
                            period.contributionCount === 1 ? "" : "s"
                          } · Week of ${formatTooltipDate(period.startDate)}`,
                      )
                      .with(
                        { granularity: "calendar-day" },
                        (period) =>
                          `${period.contributionCount} contribution${
                            period.contributionCount === 1 ? "" : "s"
                          } · ${formatCalendarMonthDay(period.monthDay)} (${period.startYear}–${period.endYear}${
                            period.peakYear !== null
                              ? ` · peak ${period.peakCount} in ${period.peakYear}`
                              : ""
                          })`,
                      )
                      .with(null, () =>
                        match(activeInspection.cell.kind)
                          .with("courtyard", () => "Enclosed courtyard pocket")
                          .with("building", () => "Coastal building")
                          .with("water", () => "Harbor water")
                          .exhaustive(),
                      )
                      .exhaustive()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHoveredState({ selectionKey, payload: null })
                    setSelectedState({ selectionKey, payload: null })
                  }}
                  aria-label="Dismiss building details"
                  className={clsx(
                    "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors lg:hidden",
                    isDarkHud ? "hover:bg-white/10" : "hover:bg-[#122033]/8",
                  )}
                >
                  <X
                    className="size-3.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          ) : null}

          <p
            className={clsx(
              "pointer-events-none absolute bottom-3 left-3 z-10 hidden rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-sm transition-colors duration-700 sm:bottom-4 sm:left-4 lg:block",
              glassSurfaceClass,
              mutedTextClass,
            )}
          >
            Drag to orbit · Scroll to zoom · Click a house
          </p>
        </>
      )}
    </div>
  )
}
