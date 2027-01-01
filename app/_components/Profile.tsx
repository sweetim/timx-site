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
  CinematicMotionProvider,
  HeroEntrance,
  HeroFloat,
  ScrollCue,
  ScrollReveal,
  SpotlightCardSurface,
  type SpotlightTone,
} from "./CinematicMotion"
import ScrambleText from "./ScrambleText"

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
    .with("data-and-apis", () => "border-sky-200 bg-sky-50 text-sky-700")
    .with(
      "media-and-web",
      () => "border-purple-200 bg-purple-50 text-purple-700",
    )
    .with(
      "utilities-and-ai",
      () => "border-emerald-200 bg-emerald-50 text-emerald-700",
    )
    .with("project", () => "border-amber-200 bg-amber-50 text-amber-700")
    .exhaustive()
}

function getSpotlightTone(
  category: ProfileFeaturedWorkCategory,
): SpotlightTone {
  return match(category)
    .with("data-and-apis", () => "sky" as const)
    .with("media-and-web", () => "purple" as const)
    .with("utilities-and-ai", () => "emerald" as const)
    .with("project", () => "warm" as const)
    .exhaustive()
}

const miniatureSkylineColumns = [
  {
    id: "west-dock",
    heightClassName: "h-10",
    colorClassName: "from-rose-200 to-rose-300/90",
    roofClassName: "bg-rose-100",
  },
  {
    id: "lantern-house",
    heightClassName: "h-16",
    colorClassName: "from-amber-200 to-amber-300/90",
    roofClassName: "bg-amber-50",
  },
  {
    id: "harbor-keep",
    heightClassName: "h-12",
    colorClassName: "from-emerald-200 to-teal-200/90",
    roofClassName: "bg-emerald-50",
  },
  {
    id: "sun-spire",
    heightClassName: "h-24",
    colorClassName: "from-orange-200 to-rose-200/90",
    roofClassName: "bg-amber-50",
  },
  {
    id: "citadel-tower",
    heightClassName: "h-20",
    colorClassName: "from-sky-200 to-indigo-200/90",
    roofClassName: "bg-sky-50",
  },
  {
    id: "canal-loft",
    heightClassName: "h-14",
    colorClassName: "from-amber-100 to-orange-200/90",
    roofClassName: "bg-white/90",
  },
  {
    id: "east-terrace",
    heightClassName: "h-9",
    colorClassName: "from-violet-200 to-purple-200/90",
    roofClassName: "bg-violet-50",
  },
]

const Profile: FC<ProfileProps> = ({
  title,
  description,
  imageUrl,
  socialLinks,
  craftAreas,
  featuredToolLinks,
  spotlightWork,
  totalToolCount,
}) => {
  const SpotlightIcon = spotlightWork?.icon

  return (
    <CinematicMotionProvider>
      <div className="w-full text-slate-950">
        <header className="relative mx-auto flex min-h-dvh w-full max-w-4xl flex-col items-center justify-between px-4 pt-5 pb-5 sm:px-6 sm:pt-8 sm:pb-8">
          <HeroEntrance
            delaySeconds={0}
            verticalOffset={-10}
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/70 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-slate-700 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-md">
              <span
                className="size-2 rounded-full bg-amber-400 shadow-xs shadow-amber-300"
                aria-hidden="true"
              />
              Tokyo · Maker &amp; Builder
            </p>
          </HeroEntrance>

          <div className="my-auto flex w-full flex-col items-center py-3 sm:py-5">
            <HeroEntrance
              delaySeconds={0.06}
              verticalOffset={24}
              initialScale={0.94}
              className="relative flex w-full justify-center"
            >
              <HeroFloat className="relative flex flex-col items-center">
                <div
                  className="pointer-events-none absolute -inset-x-10 -inset-y-6 rounded-full bg-radial from-amber-100/90 via-white/50 to-transparent blur-2xl"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute bottom-1 h-6 w-48 rounded-full bg-slate-900/15 blur-lg sm:w-64"
                  aria-hidden="true"
                />
                <Image
                  src={imageUrl}
                  width={500}
                  height={333}
                  alt="Tim — developer portrait"
                  preload
                  className="relative z-10 h-auto w-52 drop-shadow-xl sm:w-72 md:w-88"
                />
              </HeroFloat>
            </HeroEntrance>

            <HeroEntrance
              delaySeconds={0.18}
              verticalOffset={22}
              className="relative z-20 -mt-3 w-full max-w-3xl sm:-mt-5"
            >
              <div className="rounded-3xl border border-white/85 bg-white/75 px-5 py-6 text-center shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 backdrop-blur-xl sm:px-10 sm:py-8">
                <h1
                  className="text-balance text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl md:text-6xl"
                  aria-label={title}
                >
                  <ScrambleText text={title} />
                </h1>
                <p className="mx-auto mt-3.5 max-w-2xl text-pretty text-sm leading-6 text-slate-700 sm:text-base sm:leading-7">
                  {description}
                </p>

                <HeroEntrance
                  delaySeconds={0.3}
                  verticalOffset={12}
                >
                  <ul
                    aria-label="Areas of expertise"
                    className="mt-5 flex flex-wrap items-center justify-center gap-2"
                  >
                    {craftAreas.map((area) => {
                      const Icon = craftAreaIcons[area]

                      return (
                        <li
                          key={area}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/85 px-3 py-1 text-xs font-medium text-slate-700 shadow-xs"
                        >
                          <Icon
                            className="size-3.5 text-slate-500"
                            aria-hidden="true"
                          />
                          {area}
                        </li>
                      )
                    })}
                  </ul>
                </HeroEntrance>

                <HeroEntrance
                  delaySeconds={0.38}
                  verticalOffset={12}
                >
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <Link
                      href="/developer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                    >
                      Explore all {totalToolCount} tools
                      <ArrowUpRight
                        className="size-4"
                        aria-hidden="true"
                      />
                    </Link>
                    <a
                      href="#things-ive-built"
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/85 px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:text-slate-950 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                    >
                      View showcase
                      <ChevronDown
                        className="size-4 text-slate-500"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </HeroEntrance>
              </div>
            </HeroEntrance>
          </div>

          <ScrollCue
            targetIdentifier="things-ive-built"
            label="Scroll to explore"
          />
        </header>

        <div className="mx-auto w-full max-w-5xl space-y-12 px-4 pt-6 pb-10 sm:space-y-16 sm:px-6 sm:pt-10 sm:pb-14">
          <ScrollReveal>
            <section
              id="things-ive-built"
              className="scroll-mt-6 rounded-3xl border border-white/85 bg-white/72 p-6 shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 backdrop-blur-xl sm:p-10"
              aria-labelledby="developer-tools-heading"
            >
              <div className="text-center">
                <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                  01 · Selected Work
                </p>
                <h2
                  id="developer-tools-heading"
                  className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl"
                >
                  Things I&apos;ve Built
                </h2>
                <p className="mx-auto mt-2.5 max-w-lg text-pretty text-sm leading-6 text-slate-600 sm:text-base">
                  A few of the practical, browser-based tools and projects I
                  build to make development work faster.
                </p>
              </div>

              {spotlightWork && (
                <ScrollReveal
                  delaySeconds={0.05}
                  className="mt-7"
                >
                  <SpotlightCardSurface
                    tone={getSpotlightTone(spotlightWork.category)}
                    className="group rounded-2xl border border-amber-200/90 bg-linear-to-br from-white via-amber-50/55 to-sky-50/75 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-lg"
                  >
                    <Link
                      href={spotlightWork.href}
                      className="grid gap-6 rounded-2xl p-6 text-slate-950 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset sm:p-8 md:grid-cols-12 md:items-center"
                    >
                      <div className="min-w-0 md:col-span-7">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={clsx(
                              "flex size-11 shrink-0 items-center justify-center rounded-2xl border transition group-hover:scale-105",
                              getFeaturedWorkIconClasses(
                                spotlightWork.category,
                              ),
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
                            <span className="rounded-full border border-amber-200 bg-amber-100/90 px-3 py-1 text-xs font-semibold text-amber-800">
                              {spotlightWork.badge}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                          {spotlightWork.title}
                        </h3>
                        <p className="mt-2 max-w-md text-pretty text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                          {spotlightWork.description}
                        </p>
                        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white shadow-xs transition group-hover:bg-slate-800 sm:text-sm">
                          Launch {spotlightWork.title}
                          <ArrowUpRight
                            className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      <div
                        className="relative flex h-44 flex-col justify-end overflow-hidden rounded-2xl border border-amber-200/70 bg-linear-to-b from-sky-200/80 via-sky-100/65 to-amber-100/75 shadow-inner sm:h-48 md:col-span-5"
                        aria-hidden="true"
                      >
                        <div className="pointer-events-none absolute top-4 right-6 size-12 rounded-full bg-radial from-amber-50 via-amber-200/90 to-amber-300/20 shadow-lg shadow-amber-200/70" />
                        <div className="pointer-events-none absolute top-7 left-6 h-3 w-14 rounded-full bg-white/75 blur-xs" />
                        <div className="pointer-events-none absolute top-11 left-16 h-2.5 w-10 rounded-full bg-white/65 blur-xs" />

                        <div className="relative z-10 flex items-end justify-center gap-1.5 px-4 transition duration-500 ease-out group-hover:-translate-y-1">
                          {miniatureSkylineColumns.map((column) => (
                            <div
                              key={column.id}
                              className="flex flex-col items-center"
                            >
                              <div
                                className={clsx(
                                  "h-1.5 w-6 rounded-t-md shadow-xs sm:w-7",
                                  column.roofClassName,
                                )}
                              />
                              <div
                                className={clsx(
                                  "w-6 rounded-t-xs bg-linear-to-b shadow-sm ring-1 ring-white/50 sm:w-7",
                                  column.heightClassName,
                                  column.colorClassName,
                                )}
                              />
                            </div>
                          ))}
                        </div>

                        <div className="relative z-10 h-10 w-full border-t border-white/70 bg-linear-to-b from-sky-300/65 to-sky-400/50 backdrop-blur-xs">
                          <div className="mx-auto mt-1.5 flex w-4/5 items-start justify-center gap-1.5 opacity-35 blur-xs">
                            {miniatureSkylineColumns.map((column) => (
                              <div
                                key={`${column.id}-reflection`}
                                className="h-5 w-6 rounded-b-xs bg-white/70 sm:w-7"
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </Link>
                  </SpotlightCardSurface>
                </ScrollReveal>
              )}

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {featuredToolLinks.map((featuredLink, toolIndex) => {
                  const Icon = featuredLink.icon

                  return (
                    <ScrollReveal
                      key={featuredLink.href}
                      delaySeconds={toolIndex * 0.07}
                      className="h-full"
                    >
                      <SpotlightCardSurface
                        tone={getSpotlightTone(featuredLink.category)}
                        className="group h-full rounded-2xl border border-slate-200/90 bg-white/85 shadow-xs transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md"
                      >
                        <Link
                          href={featuredLink.href}
                          className="flex h-full flex-col rounded-2xl p-6 text-slate-950 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset"
                        >
                          <span className="flex items-start justify-between gap-4">
                            <span
                              className={clsx(
                                "flex size-11 items-center justify-center rounded-2xl border transition group-hover:scale-105",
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
                            <ArrowUpRight
                              className="size-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-700"
                              aria-hidden="true"
                            />
                          </span>
                          <span className="mt-4 block text-lg font-semibold">
                            {featuredLink.title}
                          </span>
                          <span className="profile-tool-description mt-1 block text-sm leading-6 text-slate-600">
                            {featuredLink.description}
                          </span>
                        </Link>
                      </SpotlightCardSurface>
                    </ScrollReveal>
                  )
                })}
              </div>

              <div className="mt-7 text-center">
                <Link
                  href="/developer"
                  className="inline-flex items-center rounded-full border border-slate-200/90 bg-white/90 px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:text-slate-950 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  View all {totalToolCount} tools
                  <ArrowUpRight
                    className="ml-1.5 size-4"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </section>
          </ScrollReveal>

          <ScrollReveal>
            <section
              id="connect"
              className="rounded-3xl border border-white/85 bg-white/72 p-6 shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 backdrop-blur-xl sm:p-10"
              aria-labelledby="connect-heading"
            >
              <div className="text-center">
                <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                  02 · Connect
                </p>
                <h2
                  id="connect-heading"
                  className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl"
                >
                  Connect
                </h2>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {socialLinks.map((socialLink) => {
                  const Icon = socialLink.icon

                  return (
                    <SpotlightCardSurface
                      key={socialLink.label}
                      tone="neutral"
                      className="group rounded-2xl border border-slate-200/90 bg-white/85 shadow-xs transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md"
                    >
                      <a
                        href={socialLink.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-22 flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-center text-xs font-semibold text-slate-700 active:scale-[0.98] group-hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset"
                      >
                        {Icon ? (
                          <Icon
                            size={22}
                            color={socialLink.color}
                            aria-hidden={true}
                          />
                        ) : socialLink.imageUrl ? (
                          <Image
                            src={socialLink.imageUrl}
                            height={22}
                            width={22}
                            alt=""
                          />
                        ) : null}
                        {socialLink.label}
                      </a>
                    </SpotlightCardSurface>
                  )
                })}
              </div>
            </section>
          </ScrollReveal>
        </div>
      </div>
    </CinematicMotionProvider>
  )
}

export default Profile
