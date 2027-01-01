import clsx from "clsx"
import type { LucideIcon } from "lucide-react"
import {
  ArrowUpRight,
  Blocks,
  Bot,
  BrainCircuit,
  Cloud,
  Cpu,
  Smartphone,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import type { ComponentType, FC } from "react"
import { match } from "ts-pattern"
import type { ToolCategory } from "@/app/developer/_lib/tools"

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
    <div className="mx-auto w-full max-w-2xl space-y-6 text-slate-950 sm:space-y-8">
      <header className="rounded-3xl border border-white/80 bg-white/80 px-5 py-7 text-center shadow-sm ring-1 ring-slate-900/5 backdrop-blur-md sm:px-9 sm:py-9">
        <div className="flex justify-center">
          <Image
            src={imageUrl}
            width={500}
            height={333}
            alt="Tim — developer portrait"
            preload
            className="h-auto w-56 drop-shadow-md sm:w-72 md:w-80"
          />
        </div>

        <h1
          className="mt-4 text-balance text-3xl font-bold leading-tight text-slate-950 sm:text-5xl"
          aria-label={title}
        >
          <ScrambleText text={title} />
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-6 text-slate-700 sm:text-base sm:leading-7">
          {description}
        </p>

        <ul
          aria-label="Areas of expertise"
          className="mt-5 flex flex-wrap items-center justify-center gap-2"
        >
          {craftAreas.map((area) => {
            const Icon = craftAreaIcons[area]

            return (
              <li
                key={area}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/90 px-3 py-1 text-xs font-medium text-slate-700"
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

        <div className="mt-6 flex justify-center">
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
        </div>
      </header>

      <section
        className="rounded-3xl border border-white/80 bg-white/75 p-5 shadow-sm ring-1 ring-slate-900/5 backdrop-blur-md sm:p-7"
        aria-labelledby="connect-heading"
      >
        <h2
          id="connect-heading"
          className="text-center text-xl font-bold text-slate-950 sm:text-2xl"
        >
          Connect
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {socialLinks.map((socialLink) => {
            const Icon = socialLink.icon

            return (
              <a
                key={socialLink.label}
                href={socialLink.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-19 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-2.5 py-3 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-950 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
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
                {socialLink.label}
              </a>
            )
          })}
        </div>
      </section>

      <section
        className="rounded-3xl border border-white/80 bg-white/75 p-5 shadow-sm ring-1 ring-slate-900/5 backdrop-blur-md sm:p-7"
        aria-labelledby="developer-tools-heading"
      >
        <div className="text-center">
          <h2
            id="developer-tools-heading"
            className="text-xl font-bold text-slate-950 sm:text-2xl"
          >
            Things I&apos;ve Built
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-center text-sm leading-6 text-slate-600">
            A few of the practical, browser-based tools and projects I build to
            make development work faster.
          </p>
        </div>

        {spotlightWork && (
          <Link
            href={spotlightWork.href}
            className="group mt-5 flex flex-col gap-3 rounded-2xl border border-amber-200/80 bg-linear-to-br from-white via-white to-amber-50/70 p-5 text-slate-950 shadow-xs transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:flex-row sm:items-start sm:gap-4"
          >
            <span className="flex items-start justify-between gap-4 sm:block">
              <span
                className={clsx(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl border transition group-hover:scale-105",
                  getFeaturedWorkIconClasses(spotlightWork.category),
                )}
              >
                {SpotlightIcon && (
                  <SpotlightIcon
                    className="size-4"
                    aria-hidden="true"
                  />
                )}
              </span>
              <ArrowUpRight
                className="size-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-700 sm:hidden"
                aria-hidden="true"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold">
                  {spotlightWork.title}
                </span>
                {spotlightWork.badge && (
                  <span className="rounded-full border border-amber-200 bg-amber-100/80 px-2 py-0.5 text-xs font-medium text-amber-800">
                    {spotlightWork.badge}
                  </span>
                )}
              </span>
              <span className="mt-1 block text-pretty text-sm leading-6 text-slate-600">
                {spotlightWork.description}
              </span>
            </span>
            <ArrowUpRight
              className="mt-0.5 hidden size-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-700 sm:block"
              aria-hidden="true"
            />
          </Link>
        )}

        <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
          {featuredToolLinks.map((featuredLink) => {
            const Icon = featuredLink.icon

            return (
              <Link
                key={featuredLink.href}
                href={featuredLink.href}
                className="group rounded-2xl border border-slate-200/90 bg-white p-5 text-slate-950 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <span className="flex items-start justify-between gap-4">
                  <span
                    className={clsx(
                      "flex size-10 items-center justify-center rounded-xl border transition group-hover:scale-105",
                      getFeaturedWorkIconClasses(featuredLink.category),
                    )}
                  >
                    {Icon && (
                      <Icon
                        className="size-4"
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
            )
          })}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/developer"
            className="inline-flex items-center rounded-full border border-slate-200/90 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-950 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            View all {totalToolCount} tools
            <ArrowUpRight
              className="ml-1.5 size-3.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>
    </div>
  )
}

export default Profile
