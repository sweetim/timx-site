"use client"

import clsx from "clsx"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"

export type CinematicBackdropProps = {
  position?: "fixed" | "absolute"
}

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
    shouldDisableParallax ? ["0%", "0%"] : ["-2.5%", "4%"],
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
        className="maker-profile-background absolute inset-x-0 -inset-y-24 scale-105 will-change-transform"
        style={{ y: backgroundVerticalOffset }}
      />
      <div className="cinematic-sunlight-bloom absolute inset-0" />
      <div className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-white/38 via-white/14 to-transparent sm:from-sky-900/6 sm:via-transparent" />
    </div>
  )
}
