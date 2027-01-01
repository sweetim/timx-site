"use client"

import clsx from "clsx"
import { ChevronDown } from "lucide-react"
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react"
import type { CSSProperties, PointerEvent, ReactNode } from "react"
import { match } from "ts-pattern"

const CINEMATIC_EASE = [0.22, 1, 0.36, 1] as const

export type SpotlightTone = "warm" | "sky" | "purple" | "emerald" | "neutral"

function getSpotlightColor(tone: SpotlightTone): string {
  return match(tone)
    .with("warm", () => "rgba(253, 212, 138, 0.45)")
    .with("sky", () => "rgba(186, 230, 253, 0.42)")
    .with("purple", () => "rgba(221, 214, 254, 0.45)")
    .with("emerald", () => "rgba(167, 243, 208, 0.42)")
    .with("neutral", () => "rgba(255, 242, 214, 0.48)")
    .exhaustive()
}

export type CinematicMotionProviderProps = {
  children: ReactNode
}

export function CinematicMotionProvider({
  children,
}: CinematicMotionProviderProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}

export type HeroEntranceProps = {
  children: ReactNode
  className?: string
  delaySeconds?: number
  verticalOffset?: number
  initialScale?: number
  durationSeconds?: number
}

export function HeroEntrance({
  children,
  className,
  delaySeconds = 0,
  verticalOffset = 20,
  initialScale = 1,
  durationSeconds = 0.72,
}: HeroEntranceProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={
        prefersReducedMotion
          ? false
          : { opacity: 0, y: verticalOffset, scale: initialScale }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: durationSeconds,
        delay: delaySeconds,
        ease: CINEMATIC_EASE,
      }}
    >
      {children}
    </motion.div>
  )
}

export type HeroFloatProps = {
  children: ReactNode
  className?: string
}

export function HeroFloat({ children, className }: HeroFloatProps) {
  const prefersReducedMotion = useReducedMotion()

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      animate={{ y: [0, -7, 0] }}
      transition={{
        duration: 6.4,
        ease: "easeInOut",
        repeat: Number.POSITIVE_INFINITY,
      }}
    >
      {children}
    </motion.div>
  )
}

export type ScrollRevealProps = {
  children: ReactNode
  className?: string
  delaySeconds?: number
  verticalOffset?: number
}

export function ScrollReveal({
  children,
  className,
  delaySeconds = 0,
  verticalOffset = 24,
}: ScrollRevealProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={
        prefersReducedMotion
          ? false
          : { opacity: 0, y: verticalOffset, scale: 0.985 }
      }
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.68,
        delay: delaySeconds,
        ease: CINEMATIC_EASE,
      }}
    >
      {children}
    </motion.div>
  )
}

export type SpotlightCardSurfaceProps = {
  children: ReactNode
  className?: string
  tone?: SpotlightTone
}

export function SpotlightCardSurface({
  children,
  className,
  tone = "neutral",
}: SpotlightCardSurfaceProps) {
  const surfaceStyle = {
    "--spotlight-color": getSpotlightColor(tone),
  } as CSSProperties

  const handlePointerMove = (pointerEvent: PointerEvent<HTMLDivElement>) => {
    if (pointerEvent.pointerType !== "mouse") return
    const bounds = pointerEvent.currentTarget.getBoundingClientRect()
    const horizontalPosition = pointerEvent.clientX - bounds.left
    const verticalPosition = pointerEvent.clientY - bounds.top
    pointerEvent.currentTarget.style.setProperty(
      "--spotlight-x",
      `${horizontalPosition}px`,
    )
    pointerEvent.currentTarget.style.setProperty(
      "--spotlight-y",
      `${verticalPosition}px`,
    )
  }

  return (
    <div
      className={clsx("cinematic-spotlight-card", className)}
      style={surfaceStyle}
      onPointerMove={handlePointerMove}
    >
      {children}
    </div>
  )
}

export type ScrollCueProps = {
  targetIdentifier: string
  label?: string
}

export function ScrollCue({
  targetIdentifier,
  label = "Scroll to explore",
}: ScrollCueProps) {
  const prefersReducedMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const cueOpacity = useTransform(scrollY, [0, 140], [1, 0])

  return (
    <motion.div
      style={prefersReducedMotion ? undefined : { opacity: cueOpacity }}
      className="pt-2"
    >
      <a
        href={`#${targetIdentifier}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-md transition hover:bg-white/90 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <span>{label}</span>
        {prefersReducedMotion ? (
          <ChevronDown
            className="size-3.5"
            aria-hidden="true"
          />
        ) : (
          <motion.span
            animate={{ y: [0, 2.5, 0] }}
            transition={{
              duration: 1.8,
              ease: "easeInOut",
              repeat: Number.POSITIVE_INFINITY,
            }}
            className="inline-flex"
            aria-hidden="true"
          >
            <ChevronDown className="size-3.5" />
          </motion.span>
        )}
      </a>
    </motion.div>
  )
}
