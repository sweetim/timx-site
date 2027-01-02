"use client"

import clsx from "clsx"
import {
  CalendarDays,
  Check,
  ChevronUp,
  Download,
  LogOut,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useEffect } from "react"
import { match } from "ts-pattern"
import {
  formatBuildingStyleLabel,
  formatCombineModeLabel,
} from "../_lib/share"
import type { TownBuildingStyle } from "../_lib/town-types"
import type {
  AllYearsCombineMode,
  GithubUser,
  YearSelection,
} from "./types"

export type CombineModeOption = {
  mode: AllYearsCombineMode
  label: string
  description: string
}

export type BuildingStyleOption = {
  style: TownBuildingStyle
  label: string
  description: string
}

export const COMBINE_MODE_OPTIONS: readonly CombineModeOption[] = [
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

export const BUILDING_STYLE_OPTIONS: readonly BuildingStyleOption[] = [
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

const SHEET_EASE = [0.16, 1, 0.3, 1] as const

export type MobileTownControlsProps = {
  isDarkHud: boolean
  glassSurfaceClass: string
  mutedTextClass: string
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  user?: GithubUser
  isDemoMode?: boolean
  availableYears?: number[]
  selectedYear: YearSelection
  yearRangeLabel: string
  totalContributions: number
  onSelectYear?: (selection: YearSelection) => void
  buildingStyle: TownBuildingStyle
  onSelectBuildingStyle?: (style: TownBuildingStyle) => void
  combineMode: AllYearsCombineMode
  showCombineModeBar: boolean
  onSelectCombineMode?: (mode: AllYearsCombineMode) => void
  muted: boolean
  onToggleMuted: () => void
  onReplay: () => void
  onExportPng: () => void
  onShare: () => void
  shareCopied: boolean
  onSwitchToHeatmap?: () => void
  onSignOut?: () => void
}

export function MobileTownControls({
  isDarkHud,
  glassSurfaceClass,
  mutedTextClass,
  isOpen,
  onOpenChange,
  user,
  isDemoMode = false,
  availableYears,
  selectedYear,
  yearRangeLabel,
  totalContributions,
  onSelectYear,
  buildingStyle,
  onSelectBuildingStyle,
  combineMode,
  showCombineModeBar,
  onSelectCombineMode,
  muted,
  onToggleMuted,
  onReplay,
  onExportPng,
  onShare,
  shareCopied,
  onSwitchToHeatmap,
  onSignOut,
}: MobileTownControlsProps) {
  const prefersReducedMotion = useReducedMotion()

  const hasYearSelector = Boolean(
    availableYears && availableYears.length > 1 && onSelectYear,
  )
  const hasBuildingStyleSelector = Boolean(onSelectBuildingStyle)
  const hasCombineModeSelector =
    showCombineModeBar && Boolean(onSelectCombineMode)
  const hasSheetControls =
    hasYearSelector
    || hasBuildingStyleSelector
    || hasCombineModeSelector
    || Boolean(onSwitchToHeatmap)
    || Boolean(onSignOut)

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange(false)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onOpenChange])

  const summarySegments: string[] = []
  if (hasYearSelector) {
    summarySegments.push(
      match(selectedYear)
        .with("all", () => "All years")
        .otherwise((year) => String(year)),
    )
  }
  if (hasBuildingStyleSelector) {
    summarySegments.push(formatBuildingStyleLabel(buildingStyle))
  } else if (hasCombineModeSelector) {
    summarySegments.push(formatCombineModeLabel(combineMode))
  }
  const triggerSummary =
    summarySegments.length > 0 ? summarySegments.join(" · ") : "Controls"

  const headerTitle = user
    ? `@${user.login}`
    : isDemoMode
      ? "Demo Island"
      : "Town Controls"

  const yearSummary = match(selectedYear)
    .with("all", () => (yearRangeLabel ? `All years (${yearRangeLabel})` : "All years"))
    .otherwise((year) => String(year))

  const contributionsLabel = `${totalContributions.toLocaleString()} contribution${
    totalContributions === 1 ? "" : "s"
  }`

  const activeBuildingStyleOption =
    BUILDING_STYLE_OPTIONS.find((option) => option.style === buildingStyle)
    ?? BUILDING_STYLE_OPTIONS[0]

  const activeCombineModeOption =
    COMBINE_MODE_OPTIONS.find((option) => option.mode === combineMode)
    ?? COMBINE_MODE_OPTIONS[0]

  const sheetSurfaceClass = isDarkHud
    ? "border-white/15 bg-slate-950/80 text-slate-100"
    : "border-[#122033]/14 bg-[#fffaf2]/90 text-[#122033]"

  const hairlineClass = isDarkHud ? "border-white/12" : "border-[#122033]/10"

  const dividerBarClass = isDarkHud ? "bg-white/20" : "bg-[#122033]/15"

  const chipClass = (isActive: boolean) =>
    isActive
      ? isDarkHud
        ? "bg-amber-300 text-slate-950"
        : "bg-[#122033] text-[#fffaf2]"
      : isDarkHud
        ? "bg-white/8 text-slate-200 hover:bg-white/14"
        : "bg-[#122033]/6 text-[#2c445f] hover:bg-[#122033]/11"

  const actionButtonClass = clsx(
    "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]",
    isDarkHud
      ? "bg-white/8 text-slate-100 hover:bg-white/14"
      : "bg-[#122033]/6 text-[#122033] hover:bg-[#122033]/11",
  )

  const iconHoverClass = isDarkHud
    ? "hover:bg-white/10"
    : "hover:bg-[#122033]/8"

  const shareActiveClass = isDarkHud
    ? "bg-emerald-400/20 text-emerald-200"
    : "bg-emerald-600/15 text-emerald-800"

  const focusRingClass =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"

  if (!hasSheetControls) {
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:hidden">
        <div
          className={clsx(
            "pointer-events-auto flex items-center gap-1 rounded-full border p-1.5 shadow-md backdrop-blur-md transition-colors duration-700",
            glassSurfaceClass,
          )}
        >
          <button
            type="button"
            onClick={onToggleMuted}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            aria-pressed={!muted}
            className={clsx(
              "flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors",
              iconHoverClass,
              focusRingClass,
            )}
          >
            {muted ? (
              <VolumeX
                className="size-4"
                aria-hidden="true"
              />
            ) : (
              <Volume2
                className="size-4"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay town build animation"
            className={clsx(
              "flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors",
              iconHoverClass,
              focusRingClass,
            )}
          >
            <RotateCcw
              className="size-4"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onExportPng}
            aria-label="Export town as PNG"
            className={clsx(
              "flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors",
              iconHoverClass,
              focusRingClass,
            )}
          >
            <Download
              className="size-4"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onShare}
            aria-label={shareCopied ? "Share link copied" : "Copy share link"}
            className={clsx(
              "flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors",
              shareCopied
                ? clsx("px-3", shareActiveClass)
                : clsx("w-10", iconHoverClass),
              focusRingClass,
            )}
          >
            {shareCopied ? (
              <>
                <Check
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>Copied</span>
              </>
            ) : (
              <Share2
                className="size-4 shrink-0"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      {!isOpen ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:hidden">
          <div
            className={clsx(
              "pointer-events-auto flex max-w-full items-center gap-1 rounded-full border p-1.5 shadow-md backdrop-blur-md transition-colors duration-700",
              glassSurfaceClass,
            )}
          >
            <button
              type="button"
              onClick={() => onOpenChange(true)}
              aria-expanded={false}
              aria-controls="gitropolis-mobile-controls-sheet"
              aria-label="Open town controls"
              className={clsx(
                "inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-colors",
                iconHoverClass,
                focusRingClass,
              )}
            >
              <SlidersHorizontal
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{triggerSummary}</span>
              <ChevronUp
                className="size-4 shrink-0 opacity-70"
                aria-hidden="true"
              />
            </button>

            <span
              className={clsx(
                "h-5 w-px shrink-0 transition-colors duration-700",
                dividerBarClass,
              )}
              aria-hidden="true"
            />

            {onSwitchToHeatmap ? (
              <button
                type="button"
                onClick={onSwitchToHeatmap}
                aria-label="Switch to heatmap view"
                className={clsx(
                  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
                  iconHoverClass,
                  focusRingClass,
                )}
              >
                <CalendarDays
                  className="size-4"
                  aria-hidden="true"
                />
              </button>
            ) : null}

            <button
              type="button"
              onClick={onShare}
              aria-label={shareCopied ? "Share link copied" : "Copy share link"}
              className={clsx(
                "flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors",
                shareCopied
                  ? clsx("px-3", shareActiveClass)
                  : clsx("w-10", iconHoverClass),
                focusRingClass,
              )}
            >
              {shareCopied ? (
                <>
                  <Check
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Copied</span>
                </>
              ) : (
                <Share2
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>
      ) : null}

      <AnimatePresence>
        {isOpen ? (
          <>
            <button
              type="button"
              aria-label="Close town controls"
              onClick={() => onOpenChange(false)}
              className="no-bounce absolute inset-0 z-20 cursor-default bg-transparent lg:hidden"
            />

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:hidden">
              <motion.div
                id="gitropolis-mobile-controls-sheet"
                role="region"
                aria-label="Town controls"
                initial={
                  prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.22,
                  ease: SHEET_EASE,
                }}
                className={clsx(
                  "pointer-events-auto max-h-[62dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border p-4 shadow-xl backdrop-blur-xl transition-colors duration-700",
                  sheetSurfaceClass,
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-bold leading-tight">
                      {headerTitle}
                    </p>
                    <p
                      className={clsx(
                        "mt-0.5 tabular-nums text-xs transition-colors duration-700",
                        mutedTextClass,
                      )}
                    >
                      {contributionsLabel} · {yearSummary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close town controls"
                    className={clsx(
                      "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
                      iconHoverClass,
                      focusRingClass,
                    )}
                  >
                    <X
                      className="size-4"
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {hasYearSelector && availableYears && onSelectYear ? (
                  <div className="mt-4">
                    <p
                      className={clsx(
                        "mb-2 text-[11px] font-semibold tracking-wider uppercase",
                        mutedTextClass,
                      )}
                    >
                      Year
                    </p>
                    <div
                      role="group"
                      aria-label="Select contribution year"
                      className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectYear("all")}
                        aria-pressed={selectedYear === "all"}
                        className={clsx(
                          "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center rounded-full px-3.5 text-xs font-semibold tabular-nums transition-colors duration-700",
                          chipClass(selectedYear === "all"),
                          focusRingClass,
                        )}
                      >
                        All years
                      </button>
                      {availableYears.map((year) => {
                        const isActive = selectedYear === year
                        return (
                          <button
                            key={year}
                            type="button"
                            onClick={() => onSelectYear(year)}
                            aria-pressed={isActive}
                            className={clsx(
                              "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center rounded-full px-3.5 text-xs font-semibold tabular-nums transition-colors duration-700",
                              chipClass(isActive),
                              focusRingClass,
                            )}
                          >
                            {year}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                {hasBuildingStyleSelector && onSelectBuildingStyle ? (
                  <div className="mt-4">
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                      <p
                        className={clsx(
                          "shrink-0 text-[11px] font-semibold tracking-wider uppercase",
                          mutedTextClass,
                        )}
                      >
                        Style
                      </p>
                      <p
                        className={clsx(
                          "truncate text-right text-[11px]",
                          mutedTextClass,
                        )}
                      >
                        {activeBuildingStyleOption.description}
                      </p>
                    </div>
                    <div
                      role="group"
                      aria-label="Building style"
                      className="grid grid-cols-3 gap-1.5"
                    >
                      {BUILDING_STYLE_OPTIONS.map((option) => {
                        const isActive = buildingStyle === option.style
                        return (
                          <button
                            key={option.style}
                            type="button"
                            onClick={() => onSelectBuildingStyle(option.style)}
                            aria-pressed={isActive}
                            className={clsx(
                              "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl px-2 text-xs font-semibold transition-colors duration-700",
                              chipClass(isActive),
                              focusRingClass,
                            )}
                          >
                            {option.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                {hasCombineModeSelector && onSelectCombineMode ? (
                  <div className="mt-4">
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                      <p
                        className={clsx(
                          "shrink-0 text-[11px] font-semibold tracking-wider uppercase",
                          mutedTextClass,
                        )}
                      >
                        Layout
                      </p>
                      <p
                        className={clsx(
                          "truncate text-right text-[11px]",
                          mutedTextClass,
                        )}
                      >
                        {activeCombineModeOption.description}
                      </p>
                    </div>
                    <div
                      role="group"
                      aria-label="Combine all years mode"
                      className="grid grid-cols-2 gap-1.5"
                    >
                      {COMBINE_MODE_OPTIONS.map((option) => {
                        const isActive = combineMode === option.mode
                        return (
                          <button
                            key={option.mode}
                            type="button"
                            onClick={() => onSelectCombineMode(option.mode)}
                            aria-pressed={isActive}
                            className={clsx(
                              "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl px-3 text-xs font-semibold transition-colors duration-700",
                              chipClass(isActive),
                              focusRingClass,
                            )}
                          >
                            {option.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                <div
                  className={clsx(
                    "mt-4 grid grid-cols-2 gap-1.5 border-t pt-3 min-[360px]:grid-cols-3",
                    hairlineClass,
                  )}
                >
                  {onSwitchToHeatmap ? (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false)
                        onSwitchToHeatmap()
                      }}
                      className={actionButtonClass}
                    >
                      <CalendarDays
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Heatmap</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={onToggleMuted}
                    aria-pressed={!muted}
                    aria-label={
                      muted ? "Unmute sound effects" : "Mute sound effects"
                    }
                    className={clsx(
                      "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors",
                      chipClass(!muted),
                      focusRingClass,
                    )}
                  >
                    {muted ? (
                      <>
                        <VolumeX
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Muted</span>
                      </>
                    ) : (
                      <>
                        <Volume2
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Sound</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onReplay}
                    className={actionButtonClass}
                  >
                    <RotateCcw
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Replay</span>
                  </button>

                  <button
                    type="button"
                    onClick={onExportPng}
                    className={actionButtonClass}
                  >
                    <Download
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Save PNG</span>
                  </button>

                  <button
                    type="button"
                    onClick={onShare}
                    aria-label={
                      shareCopied ? "Share link copied" : "Copy share link"
                    }
                    className={clsx(
                      "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors",
                      shareCopied
                        ? shareActiveClass
                        : isDarkHud
                          ? "bg-white/8 text-slate-100 hover:bg-white/14"
                          : "bg-[#122033]/6 text-[#122033] hover:bg-[#122033]/11",
                      focusRingClass,
                    )}
                  >
                    {shareCopied ? (
                      <>
                        <Check
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Share</span>
                      </>
                    )}
                  </button>

                  {onSignOut ? (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className={actionButtonClass}
                    >
                      <LogOut
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Sign out</span>
                    </button>
                  ) : null}
                </div>

                <p
                  className={clsx(
                    "mt-3 text-center text-[11px] font-medium",
                    mutedTextClass,
                  )}
                >
                  Drag to orbit · Pinch to zoom · Tap a house
                </p>
              </motion.div>
            </div>
          </>
        ) : null}
      </AnimatePresence>
    </>
  )
}
