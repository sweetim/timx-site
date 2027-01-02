"use client"

import { Building2, Check, Loader2, Share2, Sparkles } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { match } from "ts-pattern"
import { ContributionHeatmap } from "../../_components/contribution-heatmap"
import { ContributionTown } from "../../_components/contribution-town"
import type {
  AllYearsCombineMode,
  YearContributions,
  YearSelection,
} from "../../_components/types"
import type { PublicGithubProfileData } from "../../_lib/public-github"
import { fetchPublicGithubYearAction } from "../../_lib/public-github-actions"
import { buildGitropolisShareUrl } from "../../_lib/share"
import type { TimeOfDayPreset, TownBuildingStyle } from "../../_lib/town-types"

type SharedGitropolisProps = {
  initialData: PublicGithubProfileData
  initialCombineMode?: AllYearsCombineMode
  initialBuildingStyle?: TownBuildingStyle
  initialTimeOfDay: TimeOfDayPreset
}

type ViewMode = "town" | "heatmap"

export function SharedGitropolis({
  initialData,
  initialCombineMode = "archipelago",
  initialBuildingStyle = "coastal",
  initialTimeOfDay,
}: SharedGitropolisProps) {
  const [user] = useState(initialData.user)
  const [availableYears, setAvailableYears] = useState(
    initialData.availableYears,
  )
  const [yearsByNumber, setYearsByNumber] = useState<
    Record<number, YearContributions>
  >(initialData.yearsByNumber)
  const [selectedYear, setSelectedYear] = useState<YearSelection>(
    initialData.selectedYearSelection,
  )
  const [combineMode, setCombineMode] =
    useState<AllYearsCombineMode>(initialCombineMode)
  const [buildingStyle, setBuildingStyle] =
    useState<TownBuildingStyle>(initialBuildingStyle)
  const [viewMode, setViewMode] = useState<ViewMode>("town")
  const [loadingSelection, setLoadingSelection] =
    useState<YearSelection | null>(null)
  const [yearError, setYearError] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)
  const shareResetTimeoutRef = useRef<number | null>(null)

  const loadedYearsNewestFirst = useMemo(
    () =>
      Object.values(yearsByNumber).sort(
        (first, second) => second.year - first.year,
      ),
    [yearsByNumber],
  )

  const activeYearData =
    typeof selectedYear === "number"
      ? (yearsByNumber[selectedYear] ?? initialData.selectedYear)
      : initialData.selectedYear

  const heatmapYears = useMemo(() => {
    if (selectedYear === "all") return loadedYearsNewestFirst
    return [activeYearData]
  }, [activeYearData, loadedYearsNewestFirst, selectedYear])

  const heatmapTotalContributions = useMemo(
    () =>
      heatmapYears.reduce((sum, entry) => sum + entry.totalContributions, 0),
    [heatmapYears],
  )

  useEffect(() => {
    const shareUrl = buildGitropolisShareUrl({
      origin: window.location.origin,
      username: user.login,
      year: selectedYear,
      combineMode,
      buildingStyle,
    })
    const parsedUrl = new URL(shareUrl)
    window.history.replaceState(
      {},
      "",
      `${parsedUrl.pathname}${parsedUrl.search}`,
    )
  }, [buildingStyle, combineMode, selectedYear, user.login])

  useEffect(() => {
    return () => {
      if (shareResetTimeoutRef.current !== null) {
        window.clearTimeout(shareResetTimeoutRef.current)
      }
    }
  }, [])

  const handleSelectYear = async (selection: YearSelection) => {
    setYearError(null)
    if (selection === "all") {
      const hasAllYears = availableYears.every((year) =>
        Boolean(yearsByNumber[year]),
      )
      if (hasAllYears) {
        setSelectedYear("all")
        return
      }
    } else if (yearsByNumber[selection]) {
      setSelectedYear(selection)
      return
    }

    setLoadingSelection(selection)
    const result = await fetchPublicGithubYearAction(user.login, selection)
    setLoadingSelection(null)

    match(result)
      .with({ status: "ok" }, ({ data }) => {
        setYearsByNumber((previous) => ({
          ...previous,
          ...data.yearsByNumber,
        }))
        setAvailableYears(data.availableYears)
        setSelectedYear(
          selection === "all"
            ? data.selectedYearSelection
            : data.selectedYear.year,
        )
      })
      .with({ status: "error" }, ({ message }) => {
        setYearError(message)
      })
      .with({ status: "not-found" }, () => {
        setYearError(`Could not find public contributions for @${user.login}.`)
      })
      .with({ status: "invalid-username" }, () => {
        setYearError("Invalid GitHub username.")
      })
      .exhaustive()
  }

  const handleCopyShareLink = async () => {
    const shareUrl = buildGitropolisShareUrl({
      origin: window.location.origin,
      username: user.login,
      year: selectedYear,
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

  const loadingLabel = match(loadingSelection)
    .with("all", () => "Loading all years…")
    .with(null, () => "")
    .otherwise((year) => `Loading ${year}…`)

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#a8d6f5] text-[#122033]">
      {match(viewMode)
        .with("town", () => (
          <>
            <ContributionTown
              yearsContributions={loadedYearsNewestFirst}
              availableYears={availableYears}
              selectedYear={selectedYear}
              onSelectYear={handleSelectYear}
              combineMode={combineMode}
              onSelectCombineMode={setCombineMode}
              buildingStyle={buildingStyle}
              onSelectBuildingStyle={setBuildingStyle}
              initialTimeOfDay={initialTimeOfDay}
              shareUsername={user.login}
              user={user}
              headingAsH1
              onSwitchToHeatmap={() => setViewMode("heatmap")}
              headerRightSlot={
                <Link
                  href="/gitropolis"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#d94b2b] px-3 text-xs font-semibold text-[#fffaf2] shadow-sm transition-colors hover:bg-[#b83b20] lg:px-4"
                >
                  <Sparkles
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  Build yours
                </Link>
              }
            />

            {loadingSelection !== null ? (
              <div className="pointer-events-none absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] left-1/2 z-30 -translate-x-1/2 lg:top-18">
                <div className="flex items-center gap-2 whitespace-nowrap rounded-full border border-[#122033]/12 bg-[#fffaf2]/88 px-4 py-1.5 text-xs font-semibold text-[#122033] shadow-md backdrop-blur-md">
                  <Loader2 className="size-3.5 animate-spin text-[#d94b2b]" />
                  {loadingLabel}
                </div>
              </div>
            ) : null}

            {yearError ? (
              <div className="absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] left-1/2 z-30 -translate-x-1/2 lg:top-18">
                <div className="rounded-full border border-[#c94a38]/35 bg-[#fffaf2]/92 px-4 py-1.5 text-xs font-semibold text-[#8c2a1e] shadow-md backdrop-blur-md">
                  {yearError}
                </div>
              </div>
            ) : null}
          </>
        ))
        .with("heatmap", () => (
          <div className="flex h-full flex-col overflow-auto bg-dev-canvas text-dev-text">
            <div className="mx-auto w-full max-w-4xl px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Image
                    src={user.avatarUrl}
                    alt={user.login}
                    width={40}
                    height={40}
                    className="size-10 rounded-full"
                  />
                  <div>
                    <h1 className="text-sm font-semibold text-dev-text">
                      {user.name ?? `@${user.login}`}
                    </h1>
                    <p className="text-xs text-dev-text-secondary">
                      @{user.login} ·{" "}
                      {heatmapTotalContributions.toLocaleString()} contribution
                      {heatmapTotalContributions === 1 ? "" : "s"}{" "}
                      {match(selectedYear)
                        .with(
                          "all",
                          () => `across ${heatmapYears.length} years`,
                        )
                        .otherwise((year) => `in ${year}`)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select contribution year"
                    value={String(selectedYear)}
                    onChange={(event) =>
                      handleSelectYear(
                        event.target.value === "all"
                          ? "all"
                          : Number(event.target.value),
                      )
                    }
                    className="min-h-10 cursor-pointer rounded-md border border-dev-border bg-dev-surface px-2.5 py-2 text-base font-semibold text-dev-text outline-none focus-visible:ring-2 focus-visible:ring-dev-accent-blue sm:text-xs"
                  >
                    {availableYears.length > 1 ? (
                      <option value="all">All years</option>
                    ) : null}
                    {availableYears.map((year) => (
                      <option
                        key={year}
                        value={year}
                      >
                        {year}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md bg-dev-button px-3 py-2 text-sm font-medium text-dev-text transition-colors hover:bg-dev-button-hover"
                  >
                    {shareCopied ? (
                      <>
                        <Check className="size-4 text-dev-accent-green" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Share2 className="size-4" />
                        Share
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("town")}
                    className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md bg-[#d94b2b] px-3 py-2 text-sm font-medium text-[#fffaf2] transition-colors hover:bg-[#b83b20]"
                  >
                    <Building2 className="size-4" />
                    Back to Town
                  </button>

                  <Link
                    href="/gitropolis"
                    className="flex min-h-10 items-center gap-2 rounded-md bg-dev-button px-3 py-2 text-sm font-medium text-dev-text transition-colors hover:bg-dev-button-hover"
                  >
                    <Sparkles className="size-4" />
                    Build yours
                  </Link>
                </div>
              </div>

              {loadingSelection !== null ? (
                <div className="mb-4 flex items-center gap-2 text-xs text-dev-text-secondary">
                  <Loader2 className="size-3.5 animate-spin" />
                  {loadingLabel}
                </div>
              ) : null}

              {yearError ? (
                <div className="mb-4 rounded-md border border-dev-accent-red/40 bg-dev-accent-red/10 px-3 py-2 text-xs text-dev-text">
                  {yearError}
                </div>
              ) : null}

              <div className="space-y-6">
                {heatmapYears.map((yearEntry) => (
                  <div key={yearEntry.year}>
                    {selectedYear === "all" ? (
                      <div className="mb-2 flex items-baseline gap-2">
                        <h2 className="text-sm font-semibold text-dev-text">
                          {yearEntry.year}
                        </h2>
                        <span className="text-xs text-dev-text-secondary">
                          {yearEntry.totalContributions.toLocaleString()}{" "}
                          contribution
                          {yearEntry.totalContributions === 1 ? "" : "s"}
                        </span>
                      </div>
                    ) : null}
                    <div className="rounded-lg border border-dev-border bg-dev-surface p-4 sm:p-6">
                      <ContributionHeatmap weeks={yearEntry.weeks} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))
        .exhaustive()}
    </div>
  )
}
