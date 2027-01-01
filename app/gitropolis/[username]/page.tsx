import { AlertCircle, ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { match } from "ts-pattern"
import { BreadcrumbListJsonLd } from "@/app/_components/json-ld"
import { ContributionTown } from "../_components/contribution-town"
import { createDemoYearContributions } from "../_lib/demo-contributions"
import { getCachedPublicGithubContributions } from "../_lib/public-github"
import {
  buildGitropolisOpenGraphImageUrl,
  buildGitropolisShareUrl,
  GITROPOLIS_SITE_ORIGIN,
  isValidGithubUsername,
  parseShareYear,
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
  const requestedYear = parseShareYear(resolvedSearchParameters.year)
  const timeOfDay = parseTimeOfDayPreset(
    resolvedSearchParameters.time,
    "morning",
  )

  if (!isValidGithubUsername(username)) {
    return {
      title: "Gitropolis Town Not Found",
      robots: { index: false, follow: false },
    }
  }

  const result = await getCachedPublicGithubContributions(
    username,
    requestedYear,
  )

  const resolvedYear =
    result.status === "ok"
      ? result.data.selectedYear.year
      : (requestedYear ?? currentYear)
  const contributionCount =
    result.status === "ok" ? result.data.selectedYear.totalContributions : null
  const displayName =
    result.status === "ok"
      ? (result.data.user.name ?? `@${result.data.user.login}`)
      : `@${username}`
  const pageTitle =
    contributionCount !== null
      ? `${displayName}'s ${resolvedYear} Gitropolis`
      : `@${username}'s Gitropolis`
  const pageDescription =
    contributionCount !== null
      ? `Explore ${displayName}'s ${contributionCount.toLocaleString()} GitHub contributions in ${resolvedYear} as an interactive Townscaper-style 3D coastal town.`
      : `Explore @${username}'s GitHub contributions as an interactive Townscaper-style 3D coastal town.`

  const canonicalUrl = buildGitropolisShareUrl({
    origin: GITROPOLIS_SITE_ORIGIN,
    username,
    year: resolvedYear,
    timeOfDay,
  })
  const openGraphImageUrl = buildGitropolisOpenGraphImageUrl({
    username,
    year: resolvedYear,
    timeOfDay,
  })

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      siteName: "timx",
      title: `${pageTitle} | timx`,
      description: pageDescription,
      url: canonicalUrl,
      images: [
        {
          url: openGraphImageUrl,
          width: 1200,
          height: 630,
          alt: `${displayName}'s ${resolvedYear} Gitropolis coastal town`,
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
  const requestedYear = parseShareYear(resolvedSearchParameters.year)
  const timeOfDay = parseTimeOfDayPreset(
    resolvedSearchParameters.time,
    "morning",
  )

  if (!isValidGithubUsername(username)) {
    notFound()
  }

  const result = await getCachedPublicGithubContributions(
    username,
    requestedYear,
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
        <SharedGitropolis
          initialData={data}
          initialTimeOfDay={timeOfDay}
        />
      </>
    ))
    .with({ status: "error" }, ({ message }) => {
      const demoContributions = createDemoYearContributions(
        requestedYear ?? new Date().getUTCFullYear(),
      )
      return (
        <div className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-[#a8d6f5] p-6 text-[#122033]">
          <ContributionTown
            yearContributions={demoContributions}
            isDemoMode
            hideChrome
          />
          <div className="absolute z-30 w-full max-w-md rounded-3xl border border-[#122033]/14 bg-[#fffaf2]/90 p-6 text-center shadow-xl backdrop-blur-xl">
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
      )
    })
    .exhaustive()
}
