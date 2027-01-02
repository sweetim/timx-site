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
import CoastalContoursBackground from "./CoastalContoursBackground"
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
  imageUrl?: string
  imageAlt?: string
}

export type ProfileApplicationLink = {
  title: string
  description: string
  href: string
  badge: string
  iconUrl: string
  iconAlt: string
}

export type ProfileProps = {
  title: string
  description: string
  imageUrl: string
  socialLinks: ProfileSocialLink[]
  craftAreas: ProfileCraftArea[]
  featuredApplications?: ProfileApplicationLink[]
  featuredToolLinks: ProfileFeaturedLink[]
  journeyChapters: DoodleJourneyChapter[]
  spotlightWork?: ProfileFeaturedLink
  totalToolCount: number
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

const Profile: FC<ProfileProps> = ({
  title,
  description,
  imageUrl,
  socialLinks,
  craftAreas,
  featuredApplications,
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
            <Link
              href="/"
              aria-label="timx home"
              className="inline-flex shrink-0 items-center rounded transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
            >
              <Image
                src="/timx-logo.png"
                alt="timx"
                width={80}
                height={80}
                className="size-18 sm:size-20"
              />
            </Link>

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
          className="relative isolate scroll-mt-4 overflow-hidden border-t border-[#122033]/10 bg-linear-to-b from-[#ebf2f7] via-[#f2ece1] to-[#f5efe4]"
        >
          <CoastalContoursBackground />
          <div className="relative z-10 mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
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
                    Interactive projects, iOS apps, and free browser tools
                    I&apos;ve built.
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
                  data-coastal-obstacle=""
                  className="group block rounded-2xl border border-[#122033]/12 bg-[#fffdf8] shadow-[0_1px_2px_rgba(18,32,51,0.04),0_12px_30px_-16px_rgba(18,32,51,0.11)] transition-[border-color,box-shadow] duration-200 hover:border-[#d94b2b]/35 hover:shadow-[0_2px_6px_rgba(18,32,51,0.06),0_18px_36px_-16px_rgba(18,32,51,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f2ece1]"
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

                    {spotlightWork.imageUrl && (
                      <div className="relative aspect-16/10 w-full overflow-hidden rounded-xl border border-[#122033]/10 bg-[#a8d6f5] shadow-xs sm:aspect-auto sm:h-64 md:col-span-6 md:h-72">
                        <Image
                          src={spotlightWork.imageUrl}
                          alt={spotlightWork.imageAlt ?? spotlightWork.title}
                          fill
                          sizes="(min-width: 768px) 50vw, 100vw"
                          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <div
                          className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/35"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                </Link>
              </CinematicBandReveal>
            )}

            {featuredApplications && featuredApplications.length > 0 && (
              <div
                className={clsx(
                  "grid grid-cols-1 gap-5 md:grid-cols-2",
                  spotlightWork ? "mt-5 sm:mt-6" : "mt-10 sm:mt-12",
                )}
              >
                {featuredApplications.map((application, applicationIndex) => (
                  <CinematicBandReveal
                    key={application.href}
                    delaySeconds={0.08 + applicationIndex * 0.05}
                    className="h-full"
                  >
                    <a
                      href={application.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-coastal-obstacle=""
                      className="group flex h-full flex-col justify-between rounded-2xl border border-[#122033]/12 bg-[#fffdf8] p-6 shadow-[0_1px_2px_rgba(18,32,51,0.04),0_12px_30px_-16px_rgba(18,32,51,0.11)] transition-[border-color,box-shadow] duration-200 hover:border-[#d94b2b]/35 hover:shadow-[0_2px_6px_rgba(18,32,51,0.06),0_18px_36px_-16px_rgba(18,32,51,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f2ece1] sm:p-7"
                    >
                      <div>
                        <div className="flex items-center gap-4">
                          <span className="relative size-14 shrink-0 overflow-hidden rounded-2xl ring-1 ring-[#122033]/12 transition-transform duration-200 ease-out group-hover:scale-105 sm:size-16">
                            <Image
                              src={application.iconUrl}
                              alt={application.iconAlt}
                              width={64}
                              height={64}
                              className="size-full object-cover"
                            />
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[#122033] sm:text-2xl">
                              {application.title}
                            </h3>
                            <span className="mt-1 inline-block rounded-full border border-[#e6a234]/35 bg-[#e6a234]/12 px-2.5 py-0.5 text-xs font-semibold text-[#7d4f0a]">
                              {application.badge}
                            </span>
                          </div>
                        </div>
                        <p className="mt-4 text-pretty text-sm leading-6 text-[#344a63] sm:text-base sm:leading-7">
                          {application.description}
                        </p>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#122033]/8 pt-4 text-sm font-semibold text-[#122033] transition-colors duration-200 group-hover:text-[#b5381d]">
                        <span>View on App Store</span>
                        <ArrowUpRight
                          className="size-4 text-[#4e6580] transition duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#d94b2b]"
                          aria-hidden="true"
                        />
                      </div>
                    </a>
                  </CinematicBandReveal>
                ))}
              </div>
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
                className="group inline-flex items-center rounded-full border border-[#122033]/18 bg-[#fffdf8] px-5 py-2.5 text-sm font-semibold text-[#122033] transition-colors duration-200 hover:border-[#d94b2b]/45 hover:text-[#b5381d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f2ece1]"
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
