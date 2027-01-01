"use client"

import clsx from "clsx"
import { format } from "date-fns/format"
import { parseISO } from "date-fns/parseISO"
import {
  CalendarDays,
  Check,
  Download,
  LogOut,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import {
  type ReactNode,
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
} from "../_lib/share"
import { buildTownModelForSelection } from "../_lib/town-grammar"
import type { TimeOfDayPreset, TownBuildingStyle } from "../_lib/town-types"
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
}

const COMBINE_MODE_OPTIONS: readonly {
  mode: AllYearsCombineMode
  label: string
  description: string
}[] = [
  {
    mode: "archipelago",
    label: "Archipelago",
    description: "One weekly mini-island per year",
  },
  {
    mode: "rings",
    label: "Rings",
    description: "Single weekly island growing outward by year",
  },
  {
    mode: "almanac",
    label: "Almanac",
    description: "All years folded onto a 366-day calendar",
  },
  {
    mode: "metropolis",
    label: "Metropolis",
    description: "Every day across all years on one island",
  },
]

const BUILDING_STYLE_OPTIONS: readonly {
  style: TownBuildingStyle
  label: string
  description: string
}[] = [
  {
    style: "coastal",
    label: "Coastal",
    description: "Mediterranean & Nordic pastel harbor",
  },
  {
    style: "kyoto",
    label: "Kyoto",
    description: "Historic Japanese canal town & pagodas",
  },
  {
    style: "neo-harbor",
    label: "Neo-Harbor",
    description: "Cyberpunk neon megastructure harbor",
  },
]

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
}: ContributionTownProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<TownSceneController | null>(null)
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
  const layoutKey = `${resolvedSelection}-${combineMode}-${resolvedYears.map((entry) => entry.year).join(",")}`
  const selectionKey = `${layoutKey}-${buildingStyle}`
  const activeSelectionKeyRef = useRef(selectionKey)
  const previousLayoutKeyRef = useRef<string | null>(null)

  const [isDarkHud, setIsDarkHud] = useState(
    (staticTimeOfDay ?? initialTimeOfDay) === "twilight",
  )
  const [muted, setMuted] = useState(true)
  const [shareCopied, setShareCopied] = useState(false)
  const [hoveredState, setHoveredState] = useState<{
    selectionKey: string
    payload: HoveredCellPayload | null
  }>({ selectionKey, payload: null })
  const [selectedState, setSelectedState] = useState<{
    selectionKey: string
    payload: HoveredCellPayload | null
  }>({ selectionKey, payload: null })

  const townModel = useMemo(
    () =>
      buildTownModelForSelection(
        resolvedYears,
        resolvedSelection,
        combineMode,
        buildingStyle,
      ),
    [resolvedYears, resolvedSelection, combineMode, buildingStyle],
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

    return () => {
      controller.dispose()
      controllerRef.current = null
      previousLayoutKeyRef.current = null
    }
  }, [disableInitialPopIn, initialTimeOfDay, staticTimeOfDay, webGlSupported])

  useEffect(() => {
    const controller = controllerRef.current
    if (!controller) return
    const preserveCamera = previousLayoutKeyRef.current === layoutKey
    previousLayoutKeyRef.current = layoutKey
    controller.setTownModel(townModel, { preserveCamera })
  }, [townModel, layoutKey])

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
    townModel.years.length > 1
      ? `${townModel.years[0]}–${townModel.years[townModel.years.length - 1]}`
      : String(townModel.years[0] ?? "")

  const handleExportPng = () => {
    const controller = controllerRef.current
    if (!controller) return
    const dataUrl = controller.exportPngDataUrl()
    const link = document.createElement("a")
    link.href = dataUrl
    const styleSuffix = buildingStyle === "coastal" ? "" : `-${buildingStyle}`
    link.download = match(townModel.yearSelection)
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

  const ariaSummary = match(townModel.yearSelection)
    .with("all", () =>
      match(combineMode)
        .with(
          "archipelago",
          () =>
            `Interactive 3D ${styleDescriptor} archipelago representing ${townModel.totalContributions.toLocaleString()} contributions across ${townModel.years.length} years (${yearRangeLabel})`,
        )
        .with(
          "rings",
          () =>
            `Interactive 3D ${styleDescriptor} rings island representing ${townModel.totalContributions.toLocaleString()} contributions across ${townModel.years.length} years (${yearRangeLabel})`,
        )
        .with(
          "almanac",
          () =>
            `Interactive 3D ${styleDescriptor} almanac island combining ${townModel.totalContributions.toLocaleString()} contributions across ${townModel.years.length} years (${yearRangeLabel})`,
        )
        .with(
          "metropolis",
          () =>
            `Interactive 3D ${styleDescriptor} metropolis representing ${townModel.totalContributions.toLocaleString()} contributions across ${townModel.years.length} years (${yearRangeLabel})`,
        )
        .exhaustive(),
    )
    .otherwise(
      (year) =>
        `Interactive 3D ${styleDescriptor} town representing ${townModel.totalContributions.toLocaleString()} contributions in ${year}`,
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
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
            <div
              className={clsx(
                "pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-2xl border px-3 py-2 shadow-sm backdrop-blur-md transition-colors duration-700",
                glassSurfaceClass,
              )}
            >
              <Link
                href="/"
                className="font-display text-sm font-extrabold tracking-tight hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
              >
                timx
              </Link>
              <span
                className={clsx(
                  "h-4 w-px transition-colors duration-700",
                  isDarkHud ? "bg-white/20" : "bg-[#122033]/15",
                )}
                aria-hidden="true"
              />
              <span className="font-display text-sm font-bold">Gitropolis</span>

              {user ? (
                <div className="flex items-center gap-1.5">
                  <Image
                    src={user.avatarUrl}
                    alt={user.login}
                    width={22}
                    height={22}
                    className="size-5.5 rounded-full"
                  />
                  <span
                    className={clsx(
                      "hidden text-xs font-medium transition-colors duration-700 sm:inline",
                      mutedTextClass,
                    )}
                  >
                    @{user.login}
                  </span>
                </div>
              ) : isDemoMode ? (
                <span
                  className={clsx(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors duration-700",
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
                    "cursor-pointer rounded-lg border px-2 py-1 text-xs font-semibold outline-none transition-colors duration-700 focus-visible:ring-2 focus-visible:ring-[#d94b2b]",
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
                    "tabular-nums text-xs font-semibold transition-colors duration-700",
                    mutedTextClass,
                  )}
                >
                  {match(townModel.yearSelection)
                    .with("all", () => `All years (${yearRangeLabel})`)
                    .otherwise((year) => String(year))}
                </span>
              )}

              <span
                className={clsx(
                  "hidden tabular-nums text-xs font-medium transition-colors duration-700 md:inline",
                  mutedTextClass,
                )}
              >
                {townModel.totalContributions.toLocaleString()} contribution
                {townModel.totalContributions === 1 ? "" : "s"}
              </span>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
              {onSelectBuildingStyle ? (
                <fieldset
                  aria-label="Building style"
                  className={clsx(
                    "flex items-center gap-0.5 rounded-full border p-1 shadow-sm backdrop-blur-md transition-colors duration-700",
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
                          "cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-700",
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
                    "flex items-center gap-0.5 rounded-full border p-1 shadow-sm backdrop-blur-md transition-colors duration-700",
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
                          "cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-700",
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
                  "flex items-center gap-1 rounded-full border p-1 shadow-sm backdrop-blur-md transition-colors duration-700",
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
                      "flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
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
                    "flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors",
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
                    "flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors",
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
                    "flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors",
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
                    "flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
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
                      "flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors",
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

              {headerRightSlot}
            </div>
          </div>

          {activeInspection ? (
            <div
              className={clsx(
                "pointer-events-none absolute bottom-14 left-3 z-20 rounded-2xl border px-3.5 py-2.5 shadow-md backdrop-blur-md transition-colors duration-700 sm:bottom-4 sm:right-4 sm:left-auto",
                glassSurfaceClass,
              )}
              role="status"
            >
              <p className="font-display text-sm font-bold leading-tight">
                {activeInspection.cell.buildingLabel}
                {townModel.yearSelection === "all"
                && townModel.combineMode !== "almanac"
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
          ) : null}

          <p
            className={clsx(
              "pointer-events-none absolute bottom-3 left-3 z-10 rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-sm transition-colors duration-700 sm:bottom-4 sm:left-4",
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
