"use client"

import clsx from "clsx"
import { ArrowLeft, ChevronDown, LayoutGrid, X } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { tools } from "../_lib/tools"

const SCROLL_THRESHOLD_PIXELS = 1
const WHEEL_LINE_HEIGHT_PIXELS = 24

const NavBar = () => {
  const pathname = usePathname()
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const activeLinkRef = useRef<HTMLAnchorElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [mobileMenuState, setMobileMenuState] = useState<{
    open: boolean
    pathname: string | null
  }>({ open: false, pathname: null })

  const activeTool = tools.find(
    (tool) => pathname === `/developer/${tool.slug}`,
  )
  const ActiveIcon = activeTool?.icon ?? LayoutGrid
  const isMobileMenuOpen =
    mobileMenuState.open && mobileMenuState.pathname === pathname

  const closeMobileMenu = useCallback(() => {
    setMobileMenuState({ open: false, pathname: null })
  }, [])

  const toggleMobileMenu = useCallback(() => {
    setMobileMenuState((previous) => ({
      open: !(previous.open && previous.pathname === pathname),
      pathname,
    }))
  }, [pathname])

  useEffect(() => {
    if (!isMobileMenuOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMobileMenu()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isMobileMenuOpen, closeMobileMenu])

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current
    if (!scrollContainer) return

    const updateScrollIndicators = () => {
      const maxScrollLeft =
        scrollContainer.scrollWidth - scrollContainer.clientWidth
      setCanScrollLeft(scrollContainer.scrollLeft > SCROLL_THRESHOLD_PIXELS)
      setCanScrollRight(
        scrollContainer.scrollLeft < maxScrollLeft - SCROLL_THRESHOLD_PIXELS,
      )
    }

    const handleWheel = (event: WheelEvent) => {
      const maxScrollLeft =
        scrollContainer.scrollWidth - scrollContainer.clientWidth
      if (maxScrollLeft <= SCROLL_THRESHOLD_PIXELS) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return

      const deltaPixels =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? event.deltaY * WHEEL_LINE_HEIGHT_PIXELS
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? event.deltaY * scrollContainer.clientWidth
            : event.deltaY

      const isScrollingLeftAtStart =
        deltaPixels < 0 && scrollContainer.scrollLeft <= 0
      const isScrollingRightAtEnd =
        deltaPixels > 0
        && scrollContainer.scrollLeft >= maxScrollLeft - SCROLL_THRESHOLD_PIXELS

      if (isScrollingLeftAtStart || isScrollingRightAtEnd) return

      scrollContainer.scrollLeft += deltaPixels
      event.preventDefault()
    }

    updateScrollIndicators()

    const resizeObserver = new ResizeObserver(updateScrollIndicators)
    resizeObserver.observe(scrollContainer)
    scrollContainer.addEventListener("scroll", updateScrollIndicators, {
      passive: true,
    })
    scrollContainer.addEventListener("wheel", handleWheel, { passive: false })

    return () => {
      resizeObserver.disconnect()
      scrollContainer.removeEventListener("scroll", updateScrollIndicators)
      scrollContainer.removeEventListener("wheel", handleWheel)
    }
  }, [])

  useEffect(() => {
    if (!pathname) return
    activeLinkRef.current?.scrollIntoView({
      inline: "nearest",
      block: "nearest",
      behavior: "smooth",
    })
  }, [pathname])

  return (
    <>
      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Close developer tools menu"
          onClick={closeMobileMenu}
          className="no-bounce fixed inset-0 z-20 bg-black/50 sm:hidden"
        />
      )}
      <nav
        aria-label="Developer tools"
        className="relative z-30 border-b border-dev-border bg-dev-canvas"
      >
        <div className="flex items-center gap-3 px-3 py-2 sm:gap-4 sm:px-4 sm:py-2.5">
          <Link
            href="/developer"
            aria-label="Developer Tools home"
            aria-current={pathname === "/developer" ? "page" : undefined}
            onClick={closeMobileMenu}
            className="flex size-10 shrink-0 items-center justify-center rounded transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link sm:size-auto"
          >
            <Image
              src="/timx-logo.png"
              alt="timx"
              width={56}
              height={56}
            />
          </Link>
          <div
            className="h-4 w-px shrink-0 bg-dev-border"
            aria-hidden="true"
          />

          <div className="flex min-w-0 flex-1 sm:hidden">
            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-developer-menu"
              aria-label="Toggle developer tools menu"
              className="no-bounce flex min-h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-dev-border bg-dev-surface px-3 py-2 text-sm font-medium text-dev-text transition-colors hover:bg-dev-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
            >
              <span className="flex min-w-0 items-center gap-2">
                <ActiveIcon
                  className="size-4 shrink-0 text-dev-link"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {activeTool ? activeTool.name : "All Tools"}
                </span>
              </span>
              {isMobileMenuOpen ? (
                <X
                  className="size-4 shrink-0 text-dev-text-secondary"
                  aria-hidden="true"
                />
              ) : (
                <ChevronDown
                  className="size-4 shrink-0 text-dev-text-secondary"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          <div className="relative hidden min-w-0 flex-1 sm:block">
            {canScrollLeft && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-linear-to-r from-dev-canvas to-transparent"
              />
            )}
            <div
              ref={scrollContainerRef}
              className="no-scrollbar flex items-center gap-1 overflow-x-auto"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {tools.map((tool) => {
                const href = `/developer/${tool.slug}`
                const isActive = pathname === href
                const Icon = tool.icon
                return (
                  <Link
                    key={tool.slug}
                    ref={isActive ? activeLinkRef : undefined}
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={clsx(
                      "flex items-center justify-center gap-1.5 rounded px-2.5 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link",
                      isActive
                        ? "bg-dev-border text-dev-text"
                        : "text-dev-text-secondary hover:bg-dev-inset hover:text-dev-text",
                    )}
                  >
                    <Icon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="whitespace-nowrap">{tool.name}</span>
                  </Link>
                )
              })}
            </div>
            {canScrollRight && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-linear-to-l from-dev-canvas to-transparent"
              />
            )}
          </div>
        </div>

        {isMobileMenuOpen && (
          <div
            id="mobile-developer-menu"
            className="absolute inset-x-0 top-full z-30 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-b border-dev-border bg-dev-canvas px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-xl sm:hidden"
          >
            <div className="mb-2 grid grid-cols-2 gap-2 border-b border-dev-border pb-3">
              <Link
                href="/developer"
                onClick={closeMobileMenu}
                aria-current={pathname === "/developer" ? "page" : undefined}
                className={clsx(
                  "flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link",
                  pathname === "/developer"
                    ? "border-dev-link/50 bg-dev-border font-medium text-dev-text"
                    : "border-dev-border bg-dev-surface text-dev-text-secondary hover:bg-dev-button hover:text-dev-text",
                )}
              >
                <LayoutGrid
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>All Tools</span>
              </Link>
              <Link
                href="/"
                onClick={closeMobileMenu}
                className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-dev-border bg-dev-surface px-3 py-2 text-sm text-dev-text-secondary transition-colors hover:bg-dev-button hover:text-dev-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
              >
                <ArrowLeft
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>Home</span>
              </Link>
            </div>
            <div className="flex flex-col gap-1">
              {tools.map((tool) => {
                const href = `/developer/${tool.slug}`
                const isActive = pathname === href
                const Icon = tool.icon
                return (
                  <Link
                    key={tool.slug}
                    href={href}
                    onClick={closeMobileMenu}
                    aria-current={isActive ? "page" : undefined}
                    className={clsx(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link",
                      isActive
                        ? "bg-dev-border font-medium text-dev-text"
                        : "text-dev-text-secondary hover:bg-dev-surface hover:text-dev-text",
                    )}
                  >
                    <Icon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{tool.name}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </nav>
    </>
  )
}

export default NavBar
