"use client"

import { ChevronDown } from "lucide-react"
import {
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react"
import { type PointerEvent, type ReactNode, useRef } from "react"

const CINEMATIC_EASE = [0.16, 1, 0.3, 1] as const
const DIORAMA_SPRING = { stiffness: 120, damping: 20, mass: 0.6 } as const

export type CinematicMotionProviderProps = {
  children: ReactNode
}

export function CinematicMotionProvider({
  children,
}: CinematicMotionProviderProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}

export type HeroDioramaStageProps = {
  children: ReactNode
  className?: string
}

export function HeroDioramaStage({
  children,
  className,
}: HeroDioramaStageProps) {
  const stageReference = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: stageReference,
    offset: ["start start", "end start"],
  })

  const dollyVerticalOffset = useTransform(scrollYProgress, [0, 1], [0, -56])
  const dollyScale = useTransform(scrollYProgress, [0, 1], [1, 0.94])

  const horizontalPointer = useMotionValue(0)
  const verticalPointer = useMotionValue(0)
  const smoothHorizontal = useSpring(horizontalPointer, DIORAMA_SPRING)
  const smoothVertical = useSpring(verticalPointer, DIORAMA_SPRING)

  const rotationAroundX = useTransform(smoothVertical, [-0.5, 0.5], [3, -3])
  const rotationAroundY = useTransform(smoothHorizontal, [-0.5, 0.5], [-4, 4])
  const translateHorizontal = useTransform(
    smoothHorizontal,
    [-0.5, 0.5],
    [-10, 10],
  )
  const translateVertical = useTransform(smoothVertical, [-0.5, 0.5], [-6, 6])

  const handlePointerMove = (pointerEvent: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || pointerEvent.pointerType !== "mouse") return
    const boundingRectangle = pointerEvent.currentTarget.getBoundingClientRect()
    const horizontalRatio =
      (pointerEvent.clientX - boundingRectangle.left) / boundingRectangle.width
      - 0.5
    const verticalRatio =
      (pointerEvent.clientY - boundingRectangle.top) / boundingRectangle.height
      - 0.5
    horizontalPointer.set(horizontalRatio)
    verticalPointer.set(verticalRatio)
  }

  const handlePointerLeave = () => {
    horizontalPointer.set(0)
    verticalPointer.set(0)
  }

  return (
    <div
      ref={stageReference}
      className={className}
      style={{ perspective: 1100 }}
      onPointerMove={prefersReducedMotion ? undefined : handlePointerMove}
      onPointerLeave={prefersReducedMotion ? undefined : handlePointerLeave}
    >
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : { y: dollyVerticalOffset, scale: dollyScale }
        }
        className="w-full"
      >
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  rotateX: rotationAroundX,
                  rotateY: rotationAroundY,
                  x: translateHorizontal,
                  y: translateVertical,
                  transformStyle: "preserve-3d",
                }
          }
          className="flex flex-col items-center"
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  )
}

export type CinematicBandRevealProps = {
  children: ReactNode
  className?: string
  delaySeconds?: number
}

export function CinematicBandReveal({
  children,
  className,
  delaySeconds = 0,
}: CinematicBandRevealProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.56,
        delay: delaySeconds,
        ease: CINEMATIC_EASE,
      }}
    >
      {children}
    </motion.div>
  )
}

export type ScrollCueProps = {
  targetIdentifier: string
  label?: string
}

export function ScrollCue({
  targetIdentifier,
  label = "Selected work",
}: ScrollCueProps) {
  const prefersReducedMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const cueOpacity = useTransform(scrollY, [0, 120], [1, 0])

  return (
    <motion.div
      style={prefersReducedMotion ? undefined : { opacity: cueOpacity }}
    >
      <a
        href={`#${targetIdentifier}`}
        className="group inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wide text-[#344a63] transition-colors hover:text-[#b5381d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
      >
        <span>{label}</span>
        <ChevronDown
          className="size-3.5 transition-transform duration-200 ease-out group-hover:translate-y-0.5"
          aria-hidden="true"
        />
      </a>
    </motion.div>
  )
}
