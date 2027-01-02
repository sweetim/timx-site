import { AlertCircle, ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { match } from "ts-pattern"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { ContributionTown } from "../_components/contribution-town"
import { createDemoYearContributions } from "../_lib/demo-contributions"
import { getCachedPublicGithubContributions } from "../_lib/public-github"
import {
  buildGitropolisShareUrl,
  formatBuildingStyleLabel,
  formatCombineModeLabel,
  GITROPOLIS_SITE_ORIGIN,
  isValidGithubUsername,
  parseBuildingStyle,
  parseCombineMode,
  parseShareYearSelection,
  parseTimeOfDayPreset,
} from "../_lib/share"
import { SharedGitropolis } from "./_components/shared-gitropolis"

type SharedGitropolisPageProps = {
  params: Promise<{ username: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  params,
  searchParams,
}: SharedGitropolisPageProps): Promise<Metadata> {
  const { username } = await params
  const resolvedSearchParameters = await searchParams
  const currentYear = new Date().getUTCFullYear()
  const requestedSelection = parseShareYearSelection(
    resolvedSearchParameters.year,
  )
  const combineMode = parseCombineMode(
    resolvedSearchParameters.mode,
    "archipelago",
  )
  const buildingStyle = parseBuildingStyle(
    resolvedSearchParameters.style,
    "coastal",
  )

  if (!isValidGithubUsername(username)) {
    return {
      title: "Gitropolis Town Not Found",
      robots: { index: false, follow: false },
    }
  }

  const result = await getCachedPublicGithubContributions(
    username,
    requestedSelection,
  )

  const resolvedSelection =
    result.status === "ok"
      ? result.data.selectedYearSelection
      : (requestedSelection ?? "all")
  const loadedYears =
    result.status === "ok"
      ? Object.values(result.data.yearsByNumber).sort(
          (first, second) => first.year - second.year,
        )
      : []
  const totalContributions =
    result.status === "ok"
      ? resolvedSelection === "all"
        ? loadedYears.reduce((sum, entry) => sum + entry.totalContributions, 0)
        : (result.data.yearsByNumber[resolvedSelection]?.totalContributions
          ?? result.data.selectedYear.totalContributions)
      : null
  const yearRangeLabel =
    loadedYears.length > 1
      ? `${loadedYears[0].year}–${loadedYears[loadedYears.length - 1].year}`
      : String(loadedYears[0]?.year ?? currentYear)
  const displayName =
    result.status === "ok"
      ? (result.data.user.name ?? `@${result.data.user.login}`)
      : `@${username}`
  const pageTitle = match(resolvedSelection)
    .with("all", () =>
      loadedYears.length > 1
        ? `${displayName}'s Gitropolis (${yearRangeLabel})`
        : `${displayName}'s Gitropolis`,
    )
    .otherwise((year) =>
      totalContributions !== null
        ? `${displayName}'s ${year} Gitropolis`
        : `@${username}'s Gitropolis`,
    )
  const stylePhrase =
    buildingStyle === "coastal"
      ? "coastal town"
      : `${formatBuildingStyleLabel(buildingStyle)}-style town`
  const pageDescription =
    totalContributions !== null
      ? match(resolvedSelection)
          .with(
            "all",
            () =>
              `Explore ${displayName}'s ${totalContributions.toLocaleString()} GitHub contributions across ${loadedYears.length} years in ${formatCombineModeLabel(combineMode)} mode as an interactive Townscaper-style 3D ${stylePhrase}.`,
          )
          .otherwise(
            (year) =>
              `Explore ${displayName}'s ${totalContributions.toLocaleString()} GitHub contributions in ${year} as an interactive Townscaper-style 3D ${stylePhrase}.`,
          )
      : `Explore @${username}'s GitHub contributions as an interactive Townscaper-style 3D ${stylePhrase}.`

  const canonicalUrl = `${GITROPOLIS_SITE_ORIGIN}/gitropolis/${encodeURIComponent(username)}`
  const shareUrl = buildGitropolisShareUrl({
    origin: GITROPOLIS_SITE_ORIGIN,
    username,
    year: resolvedSelection,
    combineMode,
    buildingStyle,
  })
  const hasNonDefaultQueryParameters = shareUrl !== canonicalUrl
  const openGraphImageUrl = "/gitropolis-og.jpg"

  const imageAlt = match(resolvedSelection)
    .with(
      "all",
      () =>
        `${displayName}'s Gitropolis (${formatCombineModeLabel(combineMode)} mode${buildingStyle === "coastal" ? "" : ` · ${formatBuildingStyleLabel(buildingStyle)}`})`,
    )
    .otherwise((year) => `${displayName}'s ${year} Gitropolis ${stylePhrase}`)

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: { canonical: canonicalUrl },
    robots: hasNonDefaultQueryParameters
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: "timx",
      title: `${pageTitle} | timx`,
      description: pageDescription,
      url: shareUrl,
      images: [
        {
          url: openGraphImageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${pageTitle} | timx`,
      description: pageDescription,
      images: [openGraphImageUrl],
    },
  }
}

export default async function SharedGitropolisPage({
  params,
  searchParams,
}: SharedGitropolisPageProps) {
  const { username } = await params
  const resolvedSearchParameters = await searchParams
  const requestedSelection = parseShareYearSelection(
    resolvedSearchParameters.year,
  )
  const combineMode = parseCombineMode(
    resolvedSearchParameters.mode,
    "archipelago",
  )
  const buildingStyle = parseBuildingStyle(
    resolvedSearchParameters.style,
    "coastal",
  )
  const timeOfDay = parseTimeOfDayPreset(
    resolvedSearchParameters.time,
    "morning",
  )

  if (!isValidGithubUsername(username)) {
    notFound()
  }

  const result = await getCachedPublicGithubContributions(
    username,
    requestedSelection,
  )

  return match(result)
    .with({ status: "invalid-username" }, () => notFound())
    .with({ status: "not-found" }, () => notFound())
    .with({ status: "ok" }, ({ data }) => (
      <>
        <BreadcrumbListJsonLd
          items={[
            { name: "Home", url: GITROPOLIS_SITE_ORIGIN },
            { name: "Gitropolis", url: `${GITROPOLIS_SITE_ORIGIN}/gitropolis` },
            {
              name: `@${data.user.login}`,
              url: `${GITROPOLIS_SITE_ORIGIN}/gitropolis/${encodeURIComponent(data.user.login)}`,
            },
          ]}
        />
        <WebApplicationJsonLd
          name={`${data.user.name ?? `@${data.user.login}`}'s Gitropolis`}
          description={`Interactive 3D GitHub contribution town and yearly heatmap for @${data.user.login} on Gitropolis.`}
          url={`${GITROPOLIS_SITE_ORIGIN}/gitropolis/${encodeURIComponent(data.user.login)}`}
          applicationCategory="DeveloperApplication"
          screenshot="/gitropolis-og.jpg"
        />
        <SharedGitropolis
          initialData={data}
          initialCombineMode={combineMode}
          initialBuildingStyle={buildingStyle}
          initialTimeOfDay={timeOfDay}
        />
      </>
    ))
    .with({ status: "error" }, ({ message }) => {
      const demoContributions = createDemoYearContributions(
        typeof requestedSelection === "number"
          ? requestedSelection
          : new Date().getUTCFullYear(),
      )
      return (
        <div className="relative h-dvh w-full overflow-hidden bg-[#a8d6f5] text-[#122033]">
          <ContributionTown
            yearContributions={demoContributions}
            isDemoMode
            hideChrome
          />
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
            <div className="pointer-events-auto max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl border border-[#122033]/14 bg-[#fffaf2]/90 p-5 text-center shadow-xl backdrop-blur-xl sm:p-6">
              <div className="flex items-start gap-3 rounded-xl border border-[#c94a38]/30 bg-[#c94a38]/10 p-4 text-left">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#b43928]" />
                <p className="text-sm text-[#4a2620]">{message}</p>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/gitropolis/${encodeURIComponent(username)}`}
                  className="inline-flex items-center rounded-full bg-[#122033] px-5 py-2.5 text-sm font-semibold text-[#fffaf2] transition-colors hover:bg-[#d94b2b]"
                >
                  Try again
                </Link>
                <Link
                  href="/gitropolis"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#122033]/18 bg-white/80 px-4 py-2.5 text-sm font-semibold text-[#122033] transition-colors hover:bg-white"
                >
                  <ArrowLeft
                    className="size-4"
                    aria-hidden="true"
                  />
                  Gitropolis Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      )
    })
    .exhaustive()
}
