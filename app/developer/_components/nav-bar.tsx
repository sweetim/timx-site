"use client"

import clsx from "clsx"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { tools } from "../_lib/tools"

const SCROLL_THRESHOLD_PIXELS = 1
const WHEEL_LINE_HEIGHT_PIXELS = 24

const NavBar = () => {
  const pathname = usePathname()
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const activeLinkRef = useRef<HTMLAnchorElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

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
    <nav
      aria-label="Developer tools"
      className="flex items-center gap-3 sm:gap-4 px-4 py-2.5 border-b border-dev-border bg-dev-canvas"
    >
      <Link
        href="/developer"
        aria-label="Developer Tools home"
        aria-current={pathname === "/developer" ? "page" : undefined}
        className="shrink-0 rounded transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link"
      >
        <Image
          src="/timx-logo.png"
          alt="timx"
          width={28}
          height={28}
        />
      </Link>
      <div
        className="w-px h-4 bg-dev-border shrink-0"
        aria-hidden="true"
      />
      <div className="relative flex-1 min-w-0">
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
                  "flex items-center justify-center gap-1.5 text-sm px-2.5 py-1 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dev-link",
                  isActive
                    ? "bg-dev-border text-dev-text"
                    : "text-dev-text-secondary hover:text-dev-text hover:bg-dev-inset",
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
    </nav>
  )
}

export default NavBar
