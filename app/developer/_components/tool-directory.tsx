"use client"

import { SiGithub } from "@icons-pack/react-simple-icons"
import clsx from "clsx"
import { ArrowLeft, ArrowUpRight, Globe, Search, X } from "lucide-react"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { match } from "ts-pattern"

import { type ToolCategory, type ToolRuntime, tools } from "../_lib/tools"

export type CategoryFilter = "all" | ToolCategory

export type ToolDirectoryProps = {
  initialQuery?: string
  initialCategory?: CategoryFilter
}

const categoryFilters: CategoryFilter[] = [
  "all",
  "data-and-apis",
  "media-and-web",
  "utilities-and-ai",
]

function getCategoryLabel(category: CategoryFilter): string {
  return match(category)
    .with("all", () => "All")
    .with("data-and-apis", () => "Data & APIs")
    .with("media-and-web", () => "Media & Web")
    .with("utilities-and-ai", () => "Utilities & AI")
    .exhaustive()
}

function getCategoryIconBadgeClasses(category: ToolCategory): string {
  return match(category)
    .with(
      "data-and-apis",
      () => "border-dev-accent-blue/30 text-dev-accent-blue",
    )
    .with(
      "media-and-web",
      () => "border-dev-accent-purple/30 text-dev-accent-purple",
    )
    .with(
      "utilities-and-ai",
      () => "border-dev-accent-green/30 text-dev-accent-green",
    )
    .exhaustive()
}

function renderRuntimeBadge(runtime: ToolRuntime) {
  return match(runtime)
    .with("network", () => (
      <span
        title="Makes external network requests"
        className="inline-flex items-center gap-1 rounded-full border border-dev-border bg-dev-inset px-2 py-0.5 text-xs font-medium text-dev-accent-orange"
      >
        <Globe
          className="size-3 shrink-0"
          aria-hidden="true"
        />
        Network
      </span>
    ))
    .with("local", () => null)
    .exhaustive()
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tagName = target.tagName.toLowerCase()
  return tagName === "input" || tagName === "textarea" || tagName === "select"
}

const ToolDirectory = ({
  initialQuery = "",
  initialCategory = "all",
}: ToolDirectoryProps) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>(initialCategory)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }
      if (isEditableElement(event.target)) return
      event.preventDefault()
      searchInputRef.current?.focus()
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: tools.length,
      "data-and-apis": 0,
      "media-and-web": 0,
      "utilities-and-ai": 0,
    }
    for (const tool of tools) {
      counts[tool.category] += 1
    }
    return counts
  }, [])

  const filteredTools = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    return tools.filter((tool) => {
      const matchesCategory =
        selectedCategory === "all" || tool.category === selectedCategory
      if (!matchesCategory) return false
      if (!normalizedQuery) return true

      const categoryLabel = getCategoryLabel(tool.category).toLowerCase()
      return (
        tool.name.toLowerCase().includes(normalizedQuery)
        || tool.description.toLowerCase().includes(normalizedQuery)
        || tool.slug.toLowerCase().includes(normalizedQuery)
        || categoryLabel.includes(normalizedQuery)
      )
    })
  }, [searchQuery, selectedCategory])

  const handleResetFilters = () => {
    setSearchQuery("")
    setSelectedCategory("all")
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 sm:py-12 w-full">
      <Link
        href="/"
        className="mb-3 sm:mb-4 inline-flex min-h-9 sm:min-h-0 items-center gap-1.5 rounded text-sm text-dev-text-secondary transition-colors hover:text-dev-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
      >
        <ArrowLeft
          className="size-3.5 shrink-0"
          aria-hidden="true"
        />
        Back to home
      </Link>

      <header className="mb-5 sm:mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-dev-text">
            Developer Tools
          </h1>
          <p className="mt-1 sm:mt-1.5 text-sm text-dev-text-secondary">
            Practical utilities for everyday development tasks. Most tools run
            100% locally in your browser.
          </p>
        </div>
        <a
          href="https://github.com/sweetim/timx-site/tree/main/app/developer"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 sm:min-h-0 items-center gap-1.5 self-start sm:self-auto shrink-0 rounded-lg border border-dev-border bg-dev-surface px-3 py-2 sm:py-1.5 text-xs font-medium text-dev-text-secondary transition-colors hover:border-dev-border-muted hover:text-dev-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
        >
          <SiGithub
            size={14}
            aria-hidden="true"
          />
          <span>Open source on GitHub</span>
          <ArrowUpRight
            className="size-3.5 shrink-0"
            aria-hidden="true"
          />
        </a>
      </header>

      <div className="mb-5 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-dev-text-secondary"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                if (searchQuery) {
                  setSearchQuery("")
                }
                event.currentTarget.blur()
              }
            }}
            aria-label="Search developer tools"
            placeholder="Search tools..."
            className="w-full rounded-lg border border-dev-border bg-dev-inset py-2.5 sm:py-2 pl-9 pr-10 sm:pr-9 text-base sm:text-sm text-dev-text placeholder:text-dev-text-secondary [&::-webkit-search-cancel-button]:appearance-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="no-bounce absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 rounded p-2 sm:p-1 text-dev-text-secondary transition-colors hover:text-dev-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
            >
              <X
                className="size-3.5"
                aria-hidden="true"
              />
            </button>
          ) : (
            <kbd className="pointer-events-none hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-dev-border bg-dev-surface px-1.5 py-0.5 font-mono text-xs text-dev-text-secondary">
              /
            </kbd>
          )}
        </div>

        <fieldset
          aria-label="Filter tools by category"
          className="m-0 -mx-4 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar border-0 px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {categoryFilters.map((category) => {
            const isSelected = selectedCategory === category
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(category)}
                className={clsx(
                  "shrink-0 whitespace-nowrap inline-flex min-h-10 sm:min-h-0 items-center gap-1.5 rounded-full border px-3.5 py-2 sm:px-3 sm:py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link",
                  isSelected
                    ? "border-dev-link bg-dev-link/15 text-dev-text"
                    : "border-dev-border bg-dev-surface text-dev-text-secondary hover:border-dev-border-muted hover:text-dev-text",
                )}
              >
                <span>{getCategoryLabel(category)}</span>
                <span className="tabular-nums text-dev-text-secondary">
                  {categoryCounts[category]}
                </span>
              </button>
            )
          })}
        </fieldset>
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-dev-border bg-dev-surface px-6 py-12 text-center">
          <p className="text-sm text-dev-text">
            {searchQuery.trim()
              ? `No tools match "${searchQuery.trim()}".`
              : "No tools found in this category."}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex items-center rounded-lg border border-dev-border bg-dev-button px-4 py-2 text-xs font-medium text-dev-text transition-colors hover:bg-dev-button-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredTools.map((tool) => {
            const Icon = tool.icon
            return (
              <Link
                key={tool.slug}
                href={`/developer/${tool.slug}`}
                className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3.5 gap-y-0.5 rounded-xl border border-dev-border bg-dev-surface p-3.5 transition-all duration-150 active:bg-dev-button/40 sm:flex sm:flex-col sm:gap-0 sm:p-5 sm:hover:-translate-y-0.5 hover:border-dev-link/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
              >
                <div className="contents sm:mb-4 sm:flex sm:w-full sm:items-start sm:justify-between sm:gap-3">
                  <span
                    className={clsx(
                      "col-start-1 row-span-2 mt-0.5 sm:mt-0 flex size-10 sm:size-9 shrink-0 items-center justify-center rounded-lg border bg-dev-inset",
                      getCategoryIconBadgeClasses(tool.category),
                    )}
                  >
                    <Icon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="col-start-3 row-start-1 flex items-center gap-1.5 sm:gap-2">
                    {renderRuntimeBadge(tool.runtime)}
                    <ArrowUpRight
                      className="size-4 shrink-0 text-dev-text-secondary transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-dev-link"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <h2 className="col-start-2 row-start-1 text-sm sm:text-base font-semibold text-dev-text transition-colors group-hover:text-dev-link">
                  {tool.name}
                </h2>
                <p className="col-start-2 col-span-2 row-start-2 mt-0.5 sm:mt-1.5 text-xs sm:text-sm leading-relaxed text-dev-text-secondary line-clamp-2 sm:line-clamp-none">
                  {tool.description}
                </p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ToolDirectory
