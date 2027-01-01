import clsx from "clsx"
import type { LucideIcon } from "lucide-react"
import {
  ArrowUpRight,
  Blocks,
  Bot,
  BrainCircuit,
  ChevronDown,
  Cloud,
  Cpu,
  Smartphone,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import type { ComponentType, FC } from "react"
import { match } from "ts-pattern"
import type { ToolCategory } from "@/app/developer/_lib/tools"

import {
  CinematicBandReveal,
  CinematicMotionProvider,
  HeroDioramaStage,
  ScrollCue,
} from "./CinematicMotion"
import DoodleJourney, { type DoodleJourneyChapter } from "./DoodleJourney"

export type ProfileSocialLink = {
  icon?: ComponentType<{
    size?: number
    color?: string
    "aria-hidden"?: boolean
  }>
  color?: string
  imageUrl?: string
  linkUrl: string
  label: string
}

export type ProfileCraftArea =
  | "Embedded"
  | "Cloud"
  | "Mobile"
  | "AI"
  | "Robotics"
  | "Blockchain"

export type ProfileFeaturedWorkCategory = ToolCategory | "project"

export type ProfileFeaturedLink = {
  title: string
  description: string
  href: string
  icon?: LucideIcon
  category: ProfileFeaturedWorkCategory
  badge?: string
}

export type ProfileProps = {
  title: string
  description: string
  imageUrl: string
  socialLinks: ProfileSocialLink[]
  craftAreas: ProfileCraftArea[]
  featuredToolLinks: ProfileFeaturedLink[]
  journeyChapters: DoodleJourneyChapter[]
  spotlightWork?: ProfileFeaturedLink
  totalToolCount: number
}

type SkylineRoofVariant = "flat" | "gable" | "dome"

type SkylineColumn = {
  identifier: string
  heightClassName: string
  widthClassName: string
  bodyClassName: string
  roofClassName: string
  roofVariant: SkylineRoofVariant
}

const craftAreaIcons = {
  Embedded: Cpu,
  Cloud,
  Mobile: Smartphone,
  AI: BrainCircuit,
  Robotics: Bot,
  Blockchain: Blocks,
} satisfies Record<ProfileCraftArea, LucideIcon>

function getFeaturedWorkIconClasses(
  category: ProfileFeaturedWorkCategory,
): string {
  return match(category)
    .with("data-and-apis", () => "border-sky-900/12 bg-sky-100/80 text-sky-900")
    .with(
      "media-and-web",
      () => "border-violet-900/12 bg-violet-100/80 text-violet-900",
    )
    .with(
      "utilities-and-ai",
      () => "border-emerald-900/12 bg-emerald-100/80 text-emerald-900",
    )
    .with("project", () => "border-[#d94b2b]/20 bg-[#d94b2b]/10 text-[#b5381d]")
    .exhaustive()
}

const distantSkylineColumns: SkylineColumn[] = [
  {
    identifier: "far-west",
    heightClassName: "h-20",
    widthClassName: "w-7",
    bodyClassName: "bg-[#bfd8ee]/75",
    roofClassName: "bg-[#dcebf7]/80",
    roofVariant: "flat",
  },
  {
    identifier: "far-arch",
    heightClassName: "h-28",
    widthClassName: "w-8",
    bodyClassName: "bg-[#c8d8ed]/75",
    roofClassName: "bg-[#e3edf8]/80",
    roofVariant: "dome",
  },
  {
    identifier: "far-ridge",
    heightClassName: "h-24",
    widthClassName: "w-6",
    bodyClassName: "bg-[#d4dbe9]/75",
    roofClassName: "bg-[#ebeff6]/80",
    roofVariant: "gable",
  },
  {
    identifier: "far-spire",
    heightClassName: "h-28 sm:h-36",
    widthClassName: "w-9",
    bodyClassName: "bg-[#f0d9cf]/70",
    roofClassName: "bg-[#f9eae3]/80",
    roofVariant: "dome",
  },
  {
    identifier: "far-east",
    heightClassName: "h-22",
    widthClassName: "w-7",
    bodyClassName: "bg-[#d5dff0]/75",
    roofClassName: "bg-[#e8eef7]/80",
    roofVariant: "flat",
  },
]

const foregroundSkylineColumns: SkylineColumn[] = [
  {
    identifier: "west-dock",
    heightClassName: "h-12",
    widthClassName: "w-7 sm:w-8",
    bodyClassName: "from-[#f6b8a8] to-[#e99680]",
    roofClassName: "bg-[#fde2d9]",
    roofVariant: "flat",
  },
  {
    identifier: "lantern-house",
    heightClassName: "h-20",
    widthClassName: "w-8 sm:w-9",
    bodyClassName: "from-[#f8d79b] to-[#eeb666]",
    roofClassName: "bg-[#d9694a]",
    roofVariant: "gable",
  },
  {
    identifier: "harbor-keep",
    heightClassName: "h-15",
    widthClassName: "w-7 sm:w-8",
    bodyClassName: "from-[#b2dfd1] to-[#87c4b3]",
    roofClassName: "bg-[#e2f4ee]",
    roofVariant: "flat",
  },
  {
    identifier: "sun-spire",
    heightClassName: "h-24 sm:h-30",
    widthClassName: "w-9 sm:w-10",
    bodyClassName: "from-[#f9cba8] to-[#ec9c76]",
    roofClassName: "bg-[#cf5334]",
    roofVariant: "dome",
  },
  {
    identifier: "citadel-tower",
    heightClassName: "h-24",
    widthClassName: "w-8 sm:w-9",
    bodyClassName: "from-[#bdd9f3] to-[#90b9e2]",
    roofClassName: "bg-[#e5f1fc]",
    roofVariant: "gable",
  },
  {
    identifier: "canal-loft",
    heightClassName: "h-16",
    widthClassName: "w-7 sm:w-8",
    bodyClassName: "from-[#f9e3bd] to-[#efc887]",
    roofClassName: "bg-[#fff4e0]",
    roofVariant: "flat",
  },
  {
    identifier: "east-terrace",
    heightClassName: "h-11",
    widthClassName: "w-7 sm:w-8",
    bodyClassName: "from-[#d8c7ee] to-[#baa1de]",
    roofClassName: "bg-[#f0e9fa]",
    roofVariant: "dome",
  },
]

function renderRoofCap(column: SkylineColumn) {
  return match(column.roofVariant)
    .with("dome", () => (
      <div
        className={clsx(
          "h-3 w-3/4 rounded-t-full shadow-xs",
          column.roofClassName,
        )}
      />
    ))
    .with("gable", () => (
      <div
        className={clsx(
          "h-2.5 w-full rounded-t-sm shadow-xs",
          column.roofClassName,
        )}
        style={{ clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" }}
      />
    ))
    .with("flat", () => (
      <div
        className={clsx(
          "h-1.5 w-full rounded-t-xs shadow-xs",
          column.roofClassName,
        )}
      />
    ))
    .exhaustive()
}

const Profile: FC<ProfileProps> = ({
  title,
  description,
  imageUrl,
  socialLinks,
  craftAreas,
  featuredToolLinks,
  journeyChapters,
  spotlightWork,
  totalToolCount,
}) => {
  const SpotlightIcon = spotlightWork?.icon

  return (
    <CinematicMotionProvider>
      <div className="w-full text-[#122033]">
        <header className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip">
          <div className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-4 sm:px-8 sm:pt-6">
            <span className="inline-flex items-baseline gap-2.5">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#122033]">
                timx
              </span>
              <span className="text-xs font-semibold text-[#1f334b]">
                Tokyo
              </span>
            </span>

            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-5 text-xs font-semibold text-[#122033] sm:gap-7 sm:text-sm"
            >
              <a
                href="#journey"
                className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
              >
                Journey
              </a>
              <a
                href="#things-ive-built"
                className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
              >
                Work
              </a>
              <Link
                href="/developer"
                className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
              >
                Tools
              </Link>
              <a
                href="#connect"
                className="rounded underline-offset-4 transition-colors hover:text-[#b5381d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
              >
                Connect
              </a>
            </nav>
          </div>

          <div
            className="cinematic-horizon-veil pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[68%] sm:h-[58%]"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-end px-5 pt-3 pb-3 sm:px-8 sm:pb-5">
            <HeroDioramaStage className="relative flex w-full flex-col items-center">
              <div className="relative flex w-fit flex-col items-center">
                <Image
                  src={imageUrl}
                  width={500}
                  height={333}
                  alt="Illustrated autonomous delivery robots and studio characters"
                  preload
                  className="relative z-10 h-auto max-h-[30dvh] w-64 object-contain drop-shadow-[0_24px_28px_rgba(18,32,51,0.22)] sm:max-h-[34dvh] sm:w-96 md:w-112 lg:max-h-[37dvh] lg:w-128"
                />
                <div
                  className="pointer-events-none h-5 w-3/4 translate-y-2 rounded-full bg-[#122033]/18 blur-md"
                  aria-hidden="true"
                />
              </div>
            </HeroDioramaStage>

            <div className="relative z-20 -mt-1 w-full max-w-4xl text-center sm:-mt-2">
              <h1 className="overflow-hidden pb-1 font-display text-balance text-[clamp(2.85rem,7.2vw,5.5rem)] font-extrabold leading-[0.98] tracking-[-0.032em] text-[#122033]">
                <span className="profile-reveal-title block">{title}</span>
              </h1>
              <p className="profile-reveal-1 mx-auto mt-3 max-w-[65ch] text-pretty text-sm leading-6 text-[#1e3148] sm:mt-3.5 sm:text-base sm:leading-7 md:text-lg md:leading-8">
                {description}
              </p>

              <ul
                aria-label="Areas of expertise"
                className="profile-reveal-2 mx-auto mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-[#2d435c] sm:mt-4 sm:gap-x-5 sm:text-sm"
              >
                {craftAreas.map((craftArea) => {
                  const Icon = craftAreaIcons[craftArea]

                  return (
                    <li
                      key={craftArea}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Icon
                        className="size-3.5 text-[#b5381d]"
                        aria-hidden="true"
                      />
                      {craftArea}
                    </li>
                  )
                })}
              </ul>

              <div className="profile-reveal-3 mt-4 flex flex-wrap items-center justify-center gap-3 sm:mt-5">
                <Link
                  href="/developer"
                  className="group inline-flex items-center rounded-full bg-[#122033] px-6 py-2.5 text-sm font-semibold text-[#fffaf2] shadow-sm transition-colors duration-200 hover:bg-[#d94b2b] sm:py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
                >
                  <span className="inline-flex items-center gap-2 transition-transform duration-200 ease-out group-hover:translate-x-0.5">
                    Explore all {totalToolCount} tools
                    <ArrowUpRight
                      className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
                <a
                  href="#journey"
                  className="group inline-flex items-center rounded-full border border-[#122033]/20 bg-[#fffaf2]/85 px-5 py-2.5 text-sm font-semibold text-[#122033] transition-colors duration-200 hover:border-[#122033]/40 hover:bg-[#fffaf2] sm:py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    Follow the journey
                    <ChevronDown
                      className="size-4 text-[#4e6580] transition-transform duration-200 ease-out group-hover:translate-y-0.5 group-hover:text-[#122033]"
                      aria-hidden="true"
                    />
                  </span>
                </a>
              </div>
            </div>
          </div>

          <div className="relative z-20 flex justify-center pb-2.5 sm:pb-4">
            <ScrollCue
              targetIdentifier="journey"
              label="Scroll to explore"
            />
          </div>
        </header>

        <DoodleJourney
          chapters={journeyChapters}
          skipTargetIdentifier="things-ive-built"
        />

        <section
          id="things-ive-built"
          aria-labelledby="developer-tools-heading"
          className="relative scroll-mt-4 border-t border-[#122033]/10 bg-linear-to-b from-[#fffaf2]/95 via-[#fffaf2]/92 to-[#fff6e8]/86 backdrop-blur-md"
        >
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <CinematicBandReveal>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id="developer-tools-heading"
                    className="font-display text-balance text-3xl font-bold tracking-[-0.028em] text-[#122033] sm:text-5xl"
                  >
                    Things I&apos;ve Built
                  </h2>
                  <p className="mt-3 max-w-xl text-pretty text-base leading-7 text-[#344a63]">
                    Interactive side projects and free browser tools I&apos;ve
                    built for everyday development.
                  </p>
                </div>

                <Link
                  href="/developer"
                  className="group inline-flex w-fit items-center gap-1 rounded text-sm font-semibold text-[#b5381d] underline-offset-4 transition-colors hover:text-[#122033] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
                >
                  All {totalToolCount} tools
                  <ArrowUpRight
                    className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </CinematicBandReveal>

            {spotlightWork && (
              <CinematicBandReveal
                delaySeconds={0.06}
                className="mt-10 sm:mt-12"
              >
                <Link
                  href={spotlightWork.href}
                  className="group block rounded-2xl border border-[#122033]/12 bg-[#fffdf8] transition-colors duration-200 hover:border-[#d94b2b]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
                >
                  <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-12 md:items-center">
                    <div className="min-w-0 md:col-span-6">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={clsx(
                            "flex size-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 ease-out group-hover:scale-105",
                            getFeaturedWorkIconClasses(spotlightWork.category),
                          )}
                        >
                          {SpotlightIcon && (
                            <SpotlightIcon
                              className="size-5"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        {spotlightWork.badge && (
                          <span className="rounded-full border border-[#e6a234]/35 bg-[#e6a234]/12 px-3 py-1 text-xs font-semibold text-[#7d4f0a]">
                            {spotlightWork.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-5 font-display text-3xl font-bold tracking-[-0.025em] text-[#122033] sm:text-4xl">
                        {spotlightWork.title}
                      </h3>
                      <p className="mt-3 max-w-md text-pretty text-base leading-7 text-[#344a63]">
                        {spotlightWork.description}
                      </p>
                      <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#122033] px-5 py-2.5 text-sm font-semibold text-[#fffaf2] transition-colors duration-200 group-hover:bg-[#d94b2b]">
                        Launch {spotlightWork.title}
                        <ArrowUpRight
                          className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    <div
                      className="relative flex h-52 flex-col justify-end overflow-hidden rounded-xl border border-[#122033]/10 bg-linear-to-b from-[#93d2f8] via-[#cde9fb] to-[#fbe4c4] sm:h-64 md:col-span-6"
                      aria-hidden="true"
                    >
                      <div className="pointer-events-none absolute top-5 right-7 size-16 rounded-full bg-radial from-[#fff9e8] via-[#ffe2a3] to-[#f6c56f]/0 blur-[1px]" />
                      <div className="pointer-events-none absolute top-8 left-7 h-3 w-16 rounded-full bg-white/70 blur-xs" />
                      <div className="pointer-events-none absolute top-13 left-20 h-2.5 w-12 rounded-full bg-white/60 blur-xs" />

                      <div className="pointer-events-none absolute inset-x-0 bottom-11 z-0 flex items-end justify-center gap-2 px-6 transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.02]">
                        {distantSkylineColumns.map((column) => (
                          <div
                            key={column.identifier}
                            className="flex flex-col items-center"
                          >
                            {renderRoofCap(column)}
                            <div
                              className={clsx(
                                "rounded-t-xs",
                                column.widthClassName,
                                column.heightClassName,
                                column.bodyClassName,
                              )}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="relative z-10 flex items-end justify-center gap-1.5 px-4 transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
                        {foregroundSkylineColumns.map((column) => (
                          <div
                            key={column.identifier}
                            className="flex flex-col items-center"
                          >
                            {renderRoofCap(column)}
                            <div
                              className={clsx(
                                "rounded-t-xs bg-linear-to-b shadow-sm ring-1 ring-white/45",
                                column.widthClassName,
                                column.heightClassName,
                                column.bodyClassName,
                              )}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="relative z-20 h-11 w-full border-t border-white/70 bg-linear-to-b from-[#6ab3df]/75 to-[#4895c7]/70 backdrop-blur-xs">
                        <div className="mx-auto mt-1.5 flex w-4/5 items-start justify-center gap-1.5 opacity-35 blur-xs">
                          {foregroundSkylineColumns.map((column) => (
                            <div
                              key={`${column.identifier}-reflection`}
                              className={clsx(
                                "h-6 rounded-b-xs bg-white/75",
                                column.widthClassName,
                              )}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              </CinematicBandReveal>
            )}

            <div className="mt-12 border-t border-[#122033]/12 sm:mt-16">
              <ul className="divide-y divide-[#122033]/10">
                {featuredToolLinks.map((featuredLink, toolIndex) => {
                  const Icon = featuredLink.icon
                  const formattedOrdinal = String(toolIndex + 1).padStart(
                    2,
                    "0",
                  )

                  return (
                    <li key={featuredLink.href}>
                      <CinematicBandReveal delaySeconds={toolIndex * 0.05}>
                        <Link
                          href={featuredLink.href}
                          className="group block py-6 transition-colors duration-200 hover:bg-[#122033]/3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-inset sm:px-4 sm:py-7"
                        >
                          <div className="grid grid-cols-1 items-center gap-3 transition-transform duration-200 ease-out group-hover:translate-x-1 sm:grid-cols-12 sm:gap-6">
                            <div className="flex items-center justify-between gap-4 sm:col-span-5">
                              <div className="flex min-w-0 items-center gap-4">
                                <span className="w-5 shrink-0 font-display text-xs font-bold tabular-nums text-[#4e6580]">
                                  {formattedOrdinal}
                                </span>
                                <span
                                  className={clsx(
                                    "flex size-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 ease-out group-hover:scale-105",
                                    getFeaturedWorkIconClasses(
                                      featuredLink.category,
                                    ),
                                  )}
                                >
                                  {Icon && (
                                    <Icon
                                      className="size-5"
                                      aria-hidden="true"
                                    />
                                  )}
                                </span>
                                <span className="font-display text-xl font-bold tracking-[-0.02em] text-[#122033] sm:text-2xl">
                                  {featuredLink.title}
                                </span>
                              </div>
                              <ArrowUpRight
                                className="size-5 shrink-0 text-[#4e6580] transition duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#d94b2b] sm:hidden"
                                aria-hidden="true"
                              />
                            </div>

                            <span className="line-clamp-2 pl-9 text-sm leading-6 text-[#344a63] sm:col-span-6 sm:pl-0 sm:text-base">
                              {featuredLink.description}
                            </span>

                            <span className="hidden items-center justify-end sm:col-span-1 sm:flex">
                              <ArrowUpRight
                                className="size-5 text-[#4e6580] transition duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#d94b2b]"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </Link>
                      </CinematicBandReveal>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="mt-8 flex justify-center sm:justify-start">
              <Link
                href="/developer"
                className="group inline-flex items-center rounded-full border border-[#122033]/18 bg-[#fffdf8] px-5 py-2.5 text-sm font-semibold text-[#122033] transition-colors duration-200 hover:border-[#d94b2b]/45 hover:text-[#b5381d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
              >
                View all {totalToolCount} tools
                <ArrowUpRight
                  className="ml-1.5 size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </section>

        <section
          id="connect"
          aria-labelledby="connect-heading"
          className="relative border-t border-[#122033]/10 bg-linear-to-b from-[#fff6e8]/84 via-[#fffaf2]/78 to-[#fffaf2]/92 backdrop-blur-sm"
        >
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-12 lg:items-center">
            <CinematicBandReveal className="lg:col-span-4">
              <h2
                id="connect-heading"
                className="font-display text-3xl font-bold tracking-[-0.028em] text-[#122033] sm:text-4xl"
              >
                Connect
              </h2>
              <p className="mt-2.5 max-w-xs text-pretty text-sm leading-6 text-[#344a63] sm:text-base">
                Browse the code, check out side projects, or say hello.
              </p>
            </CinematicBandReveal>

            <CinematicBandReveal
              delaySeconds={0.06}
              className="lg:col-span-8"
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {socialLinks.map((socialLink) => {
                  const Icon = socialLink.icon

                  return (
                    <a
                      key={socialLink.label}
                      href={socialLink.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block rounded-xl border border-[#122033]/11 bg-[#fffdf8]/92 transition-colors duration-200 hover:border-[#d94b2b]/40 hover:bg-[#fffdf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
                    >
                      <span className="flex min-h-14 items-center justify-between gap-2 px-3 py-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5 sm:gap-3 sm:px-4">
                        <span className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                          <span className="shrink-0">
                            {Icon ? (
                              <Icon
                                size={20}
                                color={socialLink.color}
                                aria-hidden={true}
                              />
                            ) : socialLink.imageUrl ? (
                              <Image
                                src={socialLink.imageUrl}
                                height={20}
                                width={20}
                                alt=""
                              />
                            ) : null}
                          </span>
                          <span className="whitespace-nowrap text-[13px] font-semibold text-[#122033] sm:truncate sm:text-sm">
                            {socialLink.label}
                          </span>
                        </span>
                        <ArrowUpRight
                          className="hidden size-4 shrink-0 text-[#4e6580] transition-colors duration-200 group-hover:text-[#d94b2b] sm:block"
                          aria-hidden="true"
                        />
                      </span>
                    </a>
                  )
                })}
              </div>
            </CinematicBandReveal>
          </div>
        </section>
      </div>
    </CinematicMotionProvider>
  )
}

export default Profile
