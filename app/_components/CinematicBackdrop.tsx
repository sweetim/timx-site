"use client"

import clsx from "clsx"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import type { CSSProperties } from "react"

export type CinematicBackdropProps = {
  position?: "fixed" | "absolute"
}

type AmbientMoteConfiguration = {
  id: string
  className: string
  durationSeconds: number
  delaySeconds: number
}

const ambientMotes: AmbientMoteConfiguration[] = [
  {
    id: "upper-right-primary",
    className: "top-20 right-16 size-3 bg-amber-100/80 blur-xs",
    durationSeconds: 15,
    delaySeconds: 0,
  },
  {
    id: "upper-left-soft",
    className: "top-32 left-12 size-2.5 bg-white/80 blur-xs",
    durationSeconds: 18,
    delaySeconds: -4,
  },
  {
    id: "mid-right-glow",
    className: "top-1/2 right-10 size-4 bg-amber-200/70 blur-sm",
    durationSeconds: 16,
    delaySeconds: -7,
  },
  {
    id: "lower-left-breeze",
    className: "bottom-28 left-20 size-3.5 bg-sky-100/75 blur-sm",
    durationSeconds: 19,
    delaySeconds: -2,
  },
  {
    id: "lower-right-spark",
    className: "bottom-20 right-1/4 size-2 bg-amber-50/85 blur-xs",
    durationSeconds: 13,
    delaySeconds: -9,
  },
]

export default function CinematicBackdrop({
  position = "fixed",
}: CinematicBackdropProps) {
  const prefersReducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const shouldDisableParallax =
    Boolean(prefersReducedMotion) || position === "absolute"
  const backgroundVerticalOffset = useTransform(
    scrollYProgress,
    [0, 1],
    shouldDisableParallax ? ["0%", "0%"] : ["-3.5%", "4.5%"],
  )

  return (
    <div
      className={clsx(
        "pointer-events-none inset-0 -z-10 overflow-hidden",
        position === "fixed" ? "fixed" : "absolute",
      )}
      aria-hidden="true"
    >
      <motion.div
        className="maker-profile-background absolute inset-x-0 -inset-y-32 scale-105 will-change-transform"
        style={{ y: backgroundVerticalOffset }}
      />
      <div className="cinematic-sunlight-bloom absolute inset-0" />
      <div className="cinematic-vignette absolute inset-0" />
      <div className="cinematic-film-grain absolute inset-0" />
      {!prefersReducedMotion
        && ambientMotes.map((mote) => {
          const moteStyle = {
            "--mote-duration": `${mote.durationSeconds}s`,
            "--mote-delay": `${mote.delaySeconds}s`,
          } as CSSProperties

          return (
            <span
              key={mote.id}
              className={clsx(
                "cinematic-mote absolute rounded-full shadow-sm shadow-amber-200/60",
                mote.className,
              )}
              style={moteStyle}
            />
          )
        })}
    </div>
  )
}
