"use client"

import {
  AlertCircle,
  Building2,
  Check,
  Compass,
  Loader2,
  LogOut,
  Share2,
} from "lucide-react"
import Image from "next/image"
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { match } from "ts-pattern"
import { SiGithub } from "@/app/_components/brand-icons"
import { createDemoMultiYearContributions } from "../_lib/demo-contributions"
import { type GithubDataResult, getGithubData } from "../_lib/github"
import { buildGitropolisShareUrl } from "../_lib/share"
import type { TownBuildingStyle } from "../_lib/town-types"
import { ContributionHeatmap } from "./contribution-heatmap"
import { ContributionTown } from "./contribution-town"
import type { AllYearsCombineMode, GithubData, YearSelection } from "./types"

type Phase =
  | { phase: "loading" }
  | { phase: "unauthenticated"; error: string | null }
  | { phase: "ready"; data: GithubData }
  | { phase: "error"; message: string }

type ViewMode = "town" | "heatmap"

const ERROR_MESSAGES: Record<string, string> = {
  config: "GitHub sign-in is not configured on this server.",
  state: "Sign-in session expired or was invalid. Please try again.",
  exchange: "Could not reach GitHub to complete sign-in. Please try again.",
  denied: "GitHub did not grant access. Please try again.",
}

const DESTINATION = "/gitropolis"
const LOGIN_HREF = "/api/github/login"

function LoginButton({
  label,
  compact = false,
}: {
  label: string
  compact?: boolean
}) {
  return (
    <a
      href={LOGIN_HREF}
      className={
        compact
          ? "inline-flex items-center gap-1.5 rounded-full bg-[#122033] px-3.5 py-1.5 text-xs font-semibold text-[#fffaf2] shadow-sm transition-colors hover:bg-[#d94b2b]"
          : "inline-flex items-center gap-2 rounded-full bg-[#122033] px-5 py-2.5 text-sm font-semibold text-[#fffaf2] shadow-sm transition-colors hover:bg-[#d94b2b]"
      }
    >
      <SiGithub size={compact ? 14 : 16} />
      {label}
    </a>
  )
}

export default function Gitropolis({
  landingContent,
}: {
  landingContent: ReactNode
}) {
  const [phase, setPhase] = useState<Phase>({ phase: "loading" })
  const [demoCardDismissed, setDemoCardDismissed] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>("town")
  const [selectedYear, setSelectedYear] = useState<YearSelection | null>(null)
  const [combineMode, setCombineMode] =
    useState<AllYearsCombineMode>("archipelago")
  const [buildingStyle, setBuildingStyle] =
    useState<TownBuildingStyle>("coastal")
  const [demoSelectedYear, setDemoSelectedYear] = useState<YearSelection>("all")
  const [demoCombineMode, setDemoCombineMode] =
    useState<AllYearsCombineMode>("archipelago")
  const [demoBuildingStyle, setDemoBuildingStyle] =
    useState<TownBuildingStyle>("coastal")
  const [heatmapShareCopied, setHeatmapShareCopied] = useState(false)
  const shareResetTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (shareResetTimeoutRef.current !== null) {
        window.clearTimeout(shareResetTimeoutRef.current)
      }
    }
  }, [])

  const demoYearsContributions = useMemo(
    () =>
      [...createDemoMultiYearContributions(2026)].sort(
        (a, b) => b.year - a.year,
      ),
    [],
  )
  const demoAvailableYears = useMemo(
    () => demoYearsContributions.map((entry) => entry.year),
    [demoYearsContributions],
  )
  const readyYears = phase.phase === "ready" ? phase.data.years : null
  const readyYearsByNewest = useMemo(
    () => (readyYears ? [...readyYears].sort((a, b) => b.year - a.year) : []),
    [readyYears],
  )
  const readyAvailableYears = useMemo(
    () => readyYearsByNewest.map((entry) => entry.year),
    [readyYearsByNewest],
  )
  const readyTotalContributions = useMemo(
    () =>
      readyYearsByNewest.reduce(
        (sum, year) => sum + year.totalContributions,
        0,
      ),
    [readyYearsByNewest],
  )

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const errorCode = params.get("error")
    const initialError = errorCode
      ? (ERROR_MESSAGES[errorCode] ?? "Sign-in failed. Please try again.")
      : null
    if (errorCode) {
      window.history.replaceState({}, "", DESTINATION)
    }

    let active = true
    getGithubData().then((result: GithubDataResult) => {
      if (!active) return
      match(result)
        .with({ status: "unauthenticated" }, () =>
          setPhase({ phase: "unauthenticated", error: initialError }),
        )
        .with({ status: "ok" }, ({ data }) => {
          const initialSelection: YearSelection =
            data.years.length > 1
              ? "all"
              : (data.years[0]?.year ?? new Date().getUTCFullYear())
          setSelectedYear(initialSelection)
          setPhase({ phase: "ready", data })
        })
        .with({ status: "error" }, ({ message }) =>
          setPhase({ phase: "error", message }),
        )
        .exhaustive()
    })
    return () => {
      active = false
    }
  }, [])

  const handleLogout = async () => {
    await fetch("/api/github/logout", { method: "POST" })
    window.location.assign(DESTINATION)
  }

  const handleCopyShareLink = async (
    username: string,
    yearSelection: YearSelection,
  ) => {
    const shareUrl = buildGitropolisShareUrl({
      origin: window.location.origin,
      username,
      year: yearSelection,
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
      setHeatmapShareCopied(true)
      if (shareResetTimeoutRef.current !== null) {
        window.clearTimeout(shareResetTimeoutRef.current)
      }
      shareResetTimeoutRef.current = window.setTimeout(() => {
        setHeatmapShareCopied(false)
        shareResetTimeoutRef.current = null
      }, 2000)
    }
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#a8d6f5] text-[#122033]">
      {match(phase)
        .with({ phase: "loading" }, () => (
          <div className="flex h-full w-full items-center justify-center bg-linear-to-b from-[#7cc0ee] via-[#b8ddf7] to-[#e8f1f4] text-[#1c334c]">
            <div className="flex items-center gap-2.5 rounded-full border border-[#122033]/12 bg-[#fffaf2]/82 px-5 py-2.5 text-sm font-semibold shadow-sm backdrop-blur-md">
              <Loader2 className="size-4 animate-spin text-[#d94b2b]" />
              Building your coastal town…
            </div>
          </div>
        ))
        .with({ phase: "unauthenticated" }, ({ error }) => (
          <div className="relative h-full w-full">
            <ContributionTown
              yearsContributions={demoYearsContributions}
              availableYears={demoAvailableYears}
              selectedYear={demoSelectedYear}
              onSelectYear={setDemoSelectedYear}
              combineMode={demoCombineMode}
              onSelectCombineMode={setDemoCombineMode}
              buildingStyle={demoBuildingStyle}
              onSelectBuildingStyle={setDemoBuildingStyle}
              isDemoMode
              hideChrome={!demoCardDismissed}
              headerRightSlot={
                demoCardDismissed ? (
                  <LoginButton
                    label="Sign in with GitHub"
                    compact
                  />
                ) : null
              }
            />

            {!demoCardDismissed && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4 sm:p-8">
                <div className="pointer-events-auto w-full max-w-2xl rounded-3xl border border-[#122033]/14 bg-[#fffaf2]/84 p-6 shadow-xl backdrop-blur-xl sm:p-8">
                  {landingContent}
                  {error ? (
                    <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#c94a38]/30 bg-[#c94a38]/10 p-3.5 text-left">
                      <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#b43928]" />
                      <p className="text-xs font-medium text-[#5c2620]">
                        {error}
                      </p>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <LoginButton label="Sign in with GitHub" />
                    <button
                      type="button"
                      onClick={() => setDemoCardDismissed(true)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#122033]/18 bg-white/75 px-5 py-2.5 text-sm font-semibold text-[#122033] transition-colors hover:bg-white"
                    >
                      <Compass
                        className="size-4 text-[#d94b2b]"
                        aria-hidden="true"
                      />
                      Explore demo town
                    </button>
                  </div>
                  <p className="mt-4 text-center text-xs text-[#4b637e]">
                    Read-only access to your profile and contribution history.
                    You can revoke access anytime from GitHub settings.
                  </p>
                </div>
              </div>
            )}
          </div>
        ))
        .with({ phase: "error" }, ({ message }) => (
          <div className="relative flex h-full w-full items-center justify-center p-6">
            <ContributionTown
              yearsContributions={demoYearsContributions}
              isDemoMode
              hideChrome
            />
            <div className="absolute z-30 w-full max-w-md rounded-3xl border border-[#122033]/14 bg-[#fffaf2]/88 p-6 text-center shadow-xl backdrop-blur-xl">
              <div className="flex items-start gap-3 rounded-xl border border-[#c94a38]/30 bg-[#c94a38]/10 p-4 text-left">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#b43928]" />
                <p className="text-sm text-[#4a2620]">{message}</p>
              </div>
              <div className="mt-4 flex justify-center">
                <LoginButton label="Sign in again" />
              </div>
            </div>
          </div>
        ))
        .with({ phase: "ready" }, ({ data }) => {
          const resolvedSelection: YearSelection =
            selectedYear
            ?? (readyYearsByNewest.length > 1
              ? "all"
              : (readyYearsByNewest[0]?.year ?? 0))

          if (readyYearsByNewest.length === 0) {
            return (
              <div className="flex h-full items-center justify-center bg-[#a8d6f5] text-sm font-semibold text-[#122033]">
                No contribution history found for @{data.user.login}.
              </div>
            )
          }

          return match(viewMode)
            .with("town", () => (
              <ContributionTown
                yearsContributions={readyYearsByNewest}
                availableYears={readyAvailableYears}
                selectedYear={resolvedSelection}
                onSelectYear={(selection) => setSelectedYear(selection)}
                combineMode={combineMode}
                onSelectCombineMode={setCombineMode}
                buildingStyle={buildingStyle}
                onSelectBuildingStyle={setBuildingStyle}
                shareUsername={data.user.login}
                user={data.user}
                onSwitchToHeatmap={() => setViewMode("heatmap")}
                onSignOut={handleLogout}
              />
            ))
            .with("heatmap", () => (
              <div className="flex h-full flex-col overflow-auto bg-dev-canvas text-dev-text">
                <div className="mx-auto w-full max-w-4xl px-6 py-8">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Image
                        src={data.user.avatarUrl}
                        alt={data.user.login}
                        width={40}
                        height={40}
                        className="size-10 rounded-full"
                      />
                      <div>
                        <p className="text-sm font-semibold text-dev-text">
                          {data.user.name ?? data.user.login}
                        </p>
                        <p className="text-xs text-dev-text-secondary">
                          @{data.user.login} ·{" "}
                          {readyTotalContributions.toLocaleString()}{" "}
                          contributions
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyShareLink(
                            data.user.login,
                            resolvedSelection,
                          )
                        }
                        className="flex cursor-pointer items-center gap-2 rounded-md bg-dev-button px-3 py-2 text-sm font-medium text-dev-text transition-colors hover:bg-dev-button-hover"
                      >
                        {heatmapShareCopied ? (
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
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex cursor-pointer items-center gap-2 rounded-md bg-dev-button px-3 py-2 text-sm font-medium text-dev-text transition-colors hover:bg-dev-button-hover"
                      >
                        <LogOut className="size-4" />
                        Sign out
                      </button>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {readyYearsByNewest.map((year) => (
                      <div key={year.year}>
                        <div className="mb-2 flex items-baseline gap-2">
                          <h2 className="text-sm font-semibold text-dev-text">
                            {year.year}
                          </h2>
                          <span className="text-xs text-dev-text-secondary">
                            {year.totalContributions.toLocaleString()}{" "}
                            contribution
                            {year.totalContributions === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="rounded-lg border border-dev-border bg-dev-surface p-4 sm:p-6">
                          <ContributionHeatmap weeks={year.weeks} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
            .exhaustive()
        })
        .exhaustive()}
    </div>
  )
}
