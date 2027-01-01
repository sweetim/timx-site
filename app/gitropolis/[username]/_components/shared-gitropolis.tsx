"use client"

import { Building2, Check, Loader2, Share2, Sparkles } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { match } from "ts-pattern"
import { ContributionHeatmap } from "../../_components/contribution-heatmap"
import { ContributionTown } from "../../_components/contribution-town"
import type { YearContributions } from "../../_components/types"
import type { PublicGithubProfileData } from "../../_lib/public-github"
import { fetchPublicGithubYearAction } from "../../_lib/public-github-actions"
import { buildGitropolisShareUrl } from "../../_lib/share"
import type { TimeOfDayPreset } from "../../_lib/town-types"

type SharedGitropolisProps = {
  initialData: PublicGithubProfileData
  initialTimeOfDay: TimeOfDayPreset
}

type ViewMode = "town" | "heatmap"

export function SharedGitropolis({
  initialData,
  initialTimeOfDay,
}: SharedGitropolisProps) {
  const [user] = useState(initialData.user)
  const [availableYears, setAvailableYears] = useState(
    initialData.availableYears,
  )
  const [yearsByNumber, setYearsByNumber] = useState<
    Record<number, YearContributions>
  >(initialData.yearsByNumber)
  const [selectedYear, setSelectedYear] = useState(
    initialData.selectedYear.year,
  )
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayPreset>(initialTimeOfDay)
  const [viewMode, setViewMode] = useState<ViewMode>("town")
  const [loadingYear, setLoadingYear] = useState<number | null>(null)
  const [yearError, setYearError] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)
  const shareResetTimeoutRef = useRef<number | null>(null)

  const activeYearData = yearsByNumber[selectedYear] ?? initialData.selectedYear

  useEffect(() => {
    const shareUrl = buildGitropolisShareUrl({
      origin: window.location.origin,
      username: user.login,
      year: selectedYear,
      timeOfDay,
    })
    const parsedUrl = new URL(shareUrl)
    window.history.replaceState(
      {},
      "",
      `${parsedUrl.pathname}${parsedUrl.search}`,
    )
  }, [selectedYear, timeOfDay, user.login])

  useEffect(() => {
    return () => {
      if (shareResetTimeoutRef.current !== null) {
        window.clearTimeout(shareResetTimeoutRef.current)
      }
    }
  }, [])

  const handleSelectYear = async (year: number) => {
    setYearError(null)
    if (yearsByNumber[year]) {
      setSelectedYear(year)
      return
    }

    setLoadingYear(year)
    const result = await fetchPublicGithubYearAction(user.login, year)
    setLoadingYear(null)

    match(result)
      .with({ status: "ok" }, ({ data }) => {
        setYearsByNumber((previous) => ({
          ...previous,
          ...data.yearsByNumber,
        }))
        setAvailableYears(data.availableYears)
        setSelectedYear(data.selectedYear.year)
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
      timeOfDay,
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

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#a8d6f5] text-[#122033]">
      {match(viewMode)
        .with("town", () => (
          <>
            <ContributionTown
              yearContributions={activeYearData}
              availableYears={availableYears}
              selectedYear={selectedYear}
              onSelectYear={handleSelectYear}
              initialTimeOfDay={timeOfDay}
              onTimeOfDayChange={setTimeOfDay}
              shareUsername={user.login}
              user={user}
              onSwitchToHeatmap={() => setViewMode("heatmap")}
              headerRightSlot={
                <Link
                  href="/gitropolis"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#d94b2b] px-3.5 py-1.5 text-xs font-semibold text-[#fffaf2] shadow-sm transition-colors hover:bg-[#b83b20]"
                >
                  <Sparkles
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  Build yours
                </Link>
              }
            />

            {loadingYear !== null ? (
              <div className="pointer-events-none absolute top-18 left-1/2 z-30 -translate-x-1/2">
                <div className="flex items-center gap-2 rounded-full border border-[#122033]/12 bg-[#fffaf2]/88 px-4 py-1.5 text-xs font-semibold text-[#122033] shadow-md backdrop-blur-md">
                  <Loader2 className="size-3.5 animate-spin text-[#d94b2b]" />
                  Loading {loadingYear}…
                </div>
              </div>
            ) : null}

            {yearError ? (
              <div className="absolute top-18 left-1/2 z-30 -translate-x-1/2">
                <div className="rounded-full border border-[#c94a38]/35 bg-[#fffaf2]/92 px-4 py-1.5 text-xs font-semibold text-[#8c2a1e] shadow-md backdrop-blur-md">
                  {yearError}
                </div>
              </div>
            ) : null}
          </>
        ))
        .with("heatmap", () => (
          <div className="flex h-full flex-col overflow-auto bg-dev-canvas text-dev-text">
            <div className="mx-auto w-full max-w-4xl px-6 py-8">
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
                    <p className="text-sm font-semibold text-dev-text">
                      {user.name ?? `@${user.login}`}
                    </p>
                    <p className="text-xs text-dev-text-secondary">
                      @{user.login} ·{" "}
                      {activeYearData.totalContributions.toLocaleString()}{" "}
                      contributions in {activeYearData.year}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select contribution year"
                    value={selectedYear}
                    onChange={(event) =>
                      handleSelectYear(Number(event.target.value))
                    }
                    className="cursor-pointer rounded-md border border-dev-border bg-dev-surface px-2.5 py-2 text-xs font-semibold text-dev-text outline-none focus-visible:ring-2 focus-visible:ring-dev-accent-blue"
                  >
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
                    className="flex cursor-pointer items-center gap-2 rounded-md bg-dev-button px-3 py-2 text-sm font-medium text-dev-text transition-colors hover:bg-dev-button-hover"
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
                    className="flex cursor-pointer items-center gap-2 rounded-md bg-[#d94b2b] px-3 py-2 text-sm font-medium text-[#fffaf2] transition-colors hover:bg-[#b83b20]"
                  >
                    <Building2 className="size-4" />
                    Back to Town
                  </button>

                  <Link
                    href="/gitropolis"
                    className="flex items-center gap-2 rounded-md bg-dev-button px-3 py-2 text-sm font-medium text-dev-text transition-colors hover:bg-dev-button-hover"
                  >
                    <Sparkles className="size-4" />
                    Build yours
                  </Link>
                </div>
              </div>

              {loadingYear !== null ? (
                <div className="mb-4 flex items-center gap-2 text-xs text-dev-text-secondary">
                  <Loader2 className="size-3.5 animate-spin" />
                  Loading {loadingYear}…
                </div>
              ) : null}

              <div className="rounded-lg border border-dev-border bg-dev-surface p-4 sm:p-6">
                <ContributionHeatmap weeks={activeYearData.weeks} />
              </div>
            </div>
          </div>
        ))
        .exhaustive()}
    </div>
  )
}
