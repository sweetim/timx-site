"use client"

import clsx from "clsx"
import { ArrowDownRight, Pause, Play } from "lucide-react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react"
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { match } from "ts-pattern"

export type DoodleJourneyChapterIdentifier =
  | "foundations"
  | "embedded-mobility"
  | "robotics-scale"
  | "indie-experiments"
  | "enterprise-genai"

export type DoodleJourneyChapter = {
  identifier: DoodleJourneyChapterIdentifier
  periodLabel: string
  title: string
  summary: string
  highlights: string[]
}

export type DoodleJourneyProps = {
  chapters: DoodleJourneyChapter[]
  skipTargetIdentifier?: string
  initialActiveChapterIndex?: number
  disableScrollPinning?: boolean
}

type MaskEllipseGeometry = {
  horizontalCenter: number
  verticalCenter: number
  horizontalRadius: number
  verticalRadius: number
}

type BeaconCoordinates = {
  horizontalPosition: number
  verticalPosition: number
}

type CaptionPlacement = "bottom-left" | "bottom-right"

type ChapterLayoutGeometry = {
  roadProgress: number
  beacon: BeaconCoordinates
  maskEllipses: MaskEllipseGeometry[]
  spotlightCenter: BeaconCoordinates
  spotlightRadius: {
    horizontalRadius: number
    verticalRadius: number
  }
  captionPlacement: CaptionPlacement
}

type ViewportGeometry = {
  imageHref: string
  canvasWidth: number
  canvasHeight: number
  blurStandardDeviation: number
  roadPathData: string
  roadTrailWidth: number
  roadCoreWidth: number
  beaconRadius: number
  chapters: Record<DoodleJourneyChapterIdentifier, ChapterLayoutGeometry>
}

type LightingState = "finale" | "active" | "visited" | "upcoming"

const CINEMATIC_EASE = [0.16, 1, 0.3, 1] as const
const ROAD_SPRING_CONFIG = {
  stiffness: 110,
  damping: 24,
  mass: 0.45,
} as const
const AUTO_PLAY_DURATION_MILLISECONDS = 13000
const FINALE_PROGRESS_THRESHOLD = 0.92

const CHAPTER_PROGRESS_THRESHOLDS = [0, 0.18, 0.36, 0.58, 0.78] as const
const CHAPTER_TARGET_PROGRESS = [0.1, 0.27, 0.47, 0.68, 0.86] as const

const SHORT_PERIOD_LABELS: Record<DoodleJourneyChapterIdentifier, string> = {
  foundations: "'08",
  "embedded-mobility": "'12",
  "robotics-scale": "'17",
  "indie-experiments": "'24",
  "enterprise-genai": "'25",
}

const DESKTOP_GEOMETRY: ViewportGeometry = {
  imageHref: "/bg.webp",
  canvasWidth: 1672,
  canvasHeight: 941,
  blurStandardDeviation: 52,
  roadPathData:
    "M 120 215 C 185 210 250 225 268 258 C 282 285 110 385 110 452 C 110 508 320 518 475 505 C 555 498 572 458 538 418 C 508 382 522 280 578 262 C 662 235 765 280 935 325 C 1030 350 1070 308 1145 310 C 1255 314 1375 292 1470 312 C 1548 328 1558 432 1495 492 C 1410 562 1130 538 840 538 C 570 538 320 538 190 572 C 125 590 215 735 365 765 C 510 795 620 825 735 825 C 835 825 890 770 985 775 C 1095 782 1170 895 1280 892 C 1365 890 1370 805 1445 778 C 1495 760 1530 740 1552 708",
  roadTrailWidth: 14,
  roadCoreWidth: 3.5,
  beaconRadius: 12,
  chapters: {
    foundations: {
      roadProgress: 0.15,
      beacon: { horizontalPosition: 222, verticalPosition: 56 },
      maskEllipses: [
        {
          horizontalCenter: 255,
          verticalCenter: 255,
          horizontalRadius: 280,
          verticalRadius: 235,
        },
        {
          horizontalCenter: 435,
          verticalCenter: 275,
          horizontalRadius: 140,
          verticalRadius: 210,
        },
      ],
      spotlightCenter: { horizontalPosition: 295, verticalPosition: 265 },
      spotlightRadius: { horizontalRadius: 340, verticalRadius: 255 },
      captionPlacement: "bottom-right",
    },
    "embedded-mobility": {
      roadProgress: 0.33,
      beacon: { horizontalPosition: 730, verticalPosition: 66 },
      maskEllipses: [
        {
          horizontalCenter: 750,
          verticalCenter: 178,
          horizontalRadius: 230,
          verticalRadius: 148,
        },
        {
          horizontalCenter: 760,
          verticalCenter: 405,
          horizontalRadius: 245,
          verticalRadius: 138,
        },
      ],
      spotlightCenter: { horizontalPosition: 755, verticalPosition: 295 },
      spotlightRadius: { horizontalRadius: 300, verticalRadius: 260 },
      captionPlacement: "bottom-left",
    },
    "robotics-scale": {
      roadProgress: 0.55,
      beacon: { horizontalPosition: 1152, verticalPosition: 60 },
      maskEllipses: [
        {
          horizontalCenter: 1315,
          verticalCenter: 175,
          horizontalRadius: 365,
          verticalRadius: 158,
        },
        {
          horizontalCenter: 1315,
          verticalCenter: 440,
          horizontalRadius: 365,
          verticalRadius: 175,
        },
      ],
      spotlightCenter: { horizontalPosition: 1310, verticalPosition: 315 },
      spotlightRadius: { horizontalRadius: 390, verticalRadius: 290 },
      captionPlacement: "bottom-left",
    },
    "indie-experiments": {
      roadProgress: 0.76,
      beacon: { horizontalPosition: 224, verticalPosition: 548 },
      maskEllipses: [
        {
          horizontalCenter: 320,
          verticalCenter: 735,
          horizontalRadius: 340,
          verticalRadius: 212,
        },
        {
          horizontalCenter: 705,
          verticalCenter: 765,
          horizontalRadius: 140,
          verticalRadius: 162,
        },
      ],
      spotlightCenter: { horizontalPosition: 365, verticalPosition: 740 },
      spotlightRadius: { horizontalRadius: 390, verticalRadius: 235 },
      captionPlacement: "bottom-right",
    },
    "enterprise-genai": {
      roadProgress: 0.92,
      beacon: { horizontalPosition: 1018, verticalPosition: 598 },
      maskEllipses: [
        {
          horizontalCenter: 1085,
          verticalCenter: 765,
          horizontalRadius: 300,
          verticalRadius: 178,
        },
        {
          horizontalCenter: 1470,
          verticalCenter: 755,
          horizontalRadius: 238,
          verticalRadius: 188,
        },
      ],
      spotlightCenter: { horizontalPosition: 1245, verticalPosition: 755 },
      spotlightRadius: { horizontalRadius: 430, verticalRadius: 230 },
      captionPlacement: "bottom-left",
    },
  },
}

const MOBILE_GEOMETRY: ViewportGeometry = {
  imageHref: "/bg-mobile.webp",
  canvasWidth: 941,
  canvasHeight: 1672,
  blurStandardDeviation: 42,
  roadPathData:
    "M 115 220 C 195 225 220 260 265 260 C 200 340 95 425 125 480 C 185 520 350 520 455 515 C 540 510 580 475 545 430 C 515 385 540 295 645 285 C 765 275 885 335 880 415 C 875 495 755 535 660 555 C 540 580 440 735 355 775 C 290 805 425 835 585 860 C 720 882 805 925 775 995 C 745 1060 565 1055 430 1065 C 295 1075 185 1095 180 1150 C 175 1235 315 1355 425 1385 C 320 1445 160 1495 170 1550 C 185 1605 340 1605 465 1590 C 575 1575 635 1515 685 1410 C 725 1330 795 1445 845 1510",
  roadTrailWidth: 12,
  roadCoreWidth: 3,
  beaconRadius: 11,
  chapters: {
    foundations: {
      roadProgress: 0.16,
      beacon: { horizontalPosition: 205, verticalPosition: 52 },
      maskEllipses: [
        {
          horizontalCenter: 260,
          verticalCenter: 275,
          horizontalRadius: 270,
          verticalRadius: 250,
        },
      ],
      spotlightCenter: { horizontalPosition: 260, verticalPosition: 275 },
      spotlightRadius: { horizontalRadius: 310, verticalRadius: 280 },
      captionPlacement: "bottom-right",
    },
    "embedded-mobility": {
      roadProgress: 0.32,
      beacon: { horizontalPosition: 745, verticalPosition: 106 },
      maskEllipses: [
        {
          horizontalCenter: 735,
          verticalCenter: 325,
          horizontalRadius: 230,
          verticalRadius: 250,
        },
      ],
      spotlightCenter: { horizontalPosition: 735, verticalPosition: 325 },
      spotlightRadius: { horizontalRadius: 265, verticalRadius: 285 },
      captionPlacement: "bottom-left",
    },
    "robotics-scale": {
      roadProgress: 0.56,
      beacon: { horizontalPosition: 218, verticalPosition: 558 },
      maskEllipses: [
        {
          horizontalCenter: 470,
          verticalCenter: 655,
          horizontalRadius: 465,
          verticalRadius: 160,
        },
        {
          horizontalCenter: 470,
          verticalCenter: 900,
          horizontalRadius: 460,
          verticalRadius: 168,
        },
      ],
      spotlightCenter: { horizontalPosition: 470, verticalPosition: 785 },
      spotlightRadius: { horizontalRadius: 490, verticalRadius: 295 },
      captionPlacement: "bottom-left",
    },
    "indie-experiments": {
      roadProgress: 0.77,
      beacon: { horizontalPosition: 215, verticalPosition: 1060 },
      maskEllipses: [
        {
          horizontalCenter: 305,
          verticalCenter: 1255,
          horizontalRadius: 320,
          verticalRadius: 230,
        },
        {
          horizontalCenter: 110,
          verticalCenter: 1555,
          horizontalRadius: 130,
          verticalRadius: 130,
        },
      ],
      spotlightCenter: { horizontalPosition: 285, verticalPosition: 1300 },
      spotlightRadius: { horizontalRadius: 355, verticalRadius: 295 },
      captionPlacement: "bottom-right",
    },
    "enterprise-genai": {
      roadProgress: 0.92,
      beacon: { horizontalPosition: 785, verticalPosition: 1105 },
      maskEllipses: [
        {
          horizontalCenter: 750,
          verticalCenter: 1385,
          horizontalRadius: 210,
          verticalRadius: 290,
        },
        {
          horizontalCenter: 420,
          verticalCenter: 1545,
          horizontalRadius: 250,
          verticalRadius: 130,
        },
      ],
      spotlightCenter: { horizontalPosition: 645, verticalPosition: 1410 },
      spotlightRadius: { horizontalRadius: 360, verticalRadius: 300 },
      captionPlacement: "bottom-left",
    },
  },
}

const DESKTOP_STAGE_BACKGROUND =
  "radial-gradient(60% 55% at 92% 8%, #f6ebda 0%, transparent 65%), linear-gradient(155deg, #cde1f1 0%, #b5d6f0 48%, #93d4f7 78%, #c9dcf1 100%)"

const MOBILE_STAGE_BACKGROUND =
  "radial-gradient(70% 40% at 92% 8%, #fad8b6 0%, transparent 65%), linear-gradient(175deg, #76c5f3 0%, #68bfe9 52%, #4bb6ed 84%, #81beeb 100%)"

function clampValue(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}

function getChapterIndexForProgress(
  progress: number,
  chapterCount: number,
): number {
  if (chapterCount <= 1) return 0
  let resolvedIndex = 0
  for (let index = 0; index < chapterCount; index += 1) {
    const threshold =
      CHAPTER_PROGRESS_THRESHOLDS[index]
      ?? index / Math.max(chapterCount, 1)
    if (progress >= threshold) {
      resolvedIndex = index
    }
  }
  return resolvedIndex
}

function getTargetProgressForChapter(
  chapterIndex: number,
  chapterCount: number,
): number {
  const clampedIndex = clampValue(chapterIndex, 0, Math.max(0, chapterCount - 1))
  return (
    CHAPTER_TARGET_PROGRESS[clampedIndex]
    ?? (clampedIndex + 0.5) / Math.max(chapterCount, 1)
  )
}

function getRoadProgressForJourneyProgress(
  progress: number,
  chapters: DoodleJourneyChapter[],
  geometry: ViewportGeometry,
): number {
  const clampedProgress = clampValue(progress, 0, 1)
  if (chapters.length === 0) return clampedProgress
  if (clampedProgress >= FINALE_PROGRESS_THRESHOLD) {
    const lastChapter = chapters[chapters.length - 1]
    const lastRoadProgress = geometry.chapters[lastChapter.identifier].roadProgress
    const finaleRatio =
      (clampedProgress - FINALE_PROGRESS_THRESHOLD)
      / (1 - FINALE_PROGRESS_THRESHOLD)
    return lastRoadProgress + (1 - lastRoadProgress) * finaleRatio
  }

  let previousJourney = 0
  let previousRoad = 0
  for (let index = 0; index < chapters.length; index += 1) {
    const targetJourney = getTargetProgressForChapter(index, chapters.length)
    const targetRoad = geometry.chapters[chapters[index].identifier].roadProgress
    if (clampedProgress <= targetJourney) {
      const span = Math.max(targetJourney - previousJourney, 0.0001)
      const localRatio = (clampedProgress - previousJourney) / span
      return previousRoad + (targetRoad - previousRoad) * localRatio
    }
    previousJourney = targetJourney
    previousRoad = targetRoad
  }

  const lastChapter = chapters[chapters.length - 1]
  return geometry.chapters[lastChapter.identifier].roadProgress
}

function getLightingState(
  chapterIndex: number,
  activeChapterIndex: number,
  isFinale: boolean,
): LightingState {
  if (isFinale) return "finale"
  if (chapterIndex === activeChapterIndex) return "active"
  if (chapterIndex < activeChapterIndex) return "visited"
  return "upcoming"
}

function getMaskOpacityForLightingState(state: LightingState): number {
  return match(state)
    .with("finale", () => 1)
    .with("active", () => 1)
    .with("visited", () => 0.48)
    .with("upcoming", () => 0)
    .exhaustive()
}

export default function DoodleJourney({
  chapters,
  skipTargetIdentifier = "things-ive-built",
  initialActiveChapterIndex = 0,
  disableScrollPinning = false,
}: DoodleJourneyProps) {
  const uniqueIdentifier = useId().replace(/:/g, "")
  const maskIdentifier = `doodle-mask-${uniqueIdentifier}`
  const blurFilterIdentifier = `doodle-blur-${uniqueIdentifier}`
  const trailGlowFilterIdentifier = `doodle-trail-glow-${uniqueIdentifier}`
  const trailGradientIdentifier = `doodle-trail-gradient-${uniqueIdentifier}`
  const spotlightGradientIdentifier = `doodle-spotlight-gradient-${uniqueIdentifier}`

  const sectionReference = useRef<HTMLElement>(null)
  const roadPathReference = useRef<SVGPathElement>(null)
  const autoPlayFrameReference = useRef<number | null>(null)
  const isPlayingReference = useRef(false)

  const prefersReducedMotion = useReducedMotion()
  const shouldPinScroll = !disableScrollPinning && !prefersReducedMotion

  const [isMobileViewport, setIsMobileViewport] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)

  const clampedInitialIndex = clampValue(
    initialActiveChapterIndex,
    0,
    Math.max(0, chapters.length - 1),
  )
  const initialProgress = prefersReducedMotion
    ? 1
    : getTargetProgressForChapter(clampedInitialIndex, chapters.length)

  const [activeChapterIndex, setActiveChapterIndex] =
    useState(clampedInitialIndex)
  const [isFinale, setIsFinale] = useState(false)
  const shouldShowFinale = isFinale || Boolean(prefersReducedMotion)

  const journeyProgress = useMotionValue(initialProgress)
  const rawRoadProgress = useMotionValue(
    prefersReducedMotion
      ? 1
      : getRoadProgressForJourneyProgress(
          initialProgress,
          chapters,
          DESKTOP_GEOMETRY,
        ),
  )
  const smoothRoadProgress = useSpring(rawRoadProgress, ROAD_SPRING_CONFIG)

  const sparkHorizontalPosition = useMotionValue(0)
  const sparkVerticalPosition = useMotionValue(0)
  const sparkOpacity = useMotionValue(prefersReducedMotion ? 0 : 1)

  const geometry = isMobileViewport ? MOBILE_GEOMETRY : DESKTOP_GEOMETRY
  const activeChapter = chapters[activeChapterIndex] ?? chapters[0]
  const activeChapterGeometry = activeChapter
    ? geometry.chapters[activeChapter.identifier]
    : undefined

  const { scrollYProgress } = useScroll({
    target: sectionReference,
    offset: ["start start", "end end"],
  })

  const updateSparkCoordinates = useCallback(
    (progressValue: number) => {
      const pathElement = roadPathReference.current
      if (!pathElement) return
      const totalLength = pathElement.getTotalLength()
      if (!Number.isFinite(totalLength) || totalLength <= 0) return
      const clampedProgress = clampValue(progressValue, 0, 1)
      const point = pathElement.getPointAtLength(clampedProgress * totalLength)
      sparkHorizontalPosition.set(point.x)
      sparkVerticalPosition.set(point.y)
      const shouldShowSpark =
        !prefersReducedMotion && clampedProgress > 0.008 && clampedProgress < 0.992
      sparkOpacity.set(shouldShowSpark ? 1 : 0)
    },
    [prefersReducedMotion, sparkHorizontalPosition, sparkOpacity, sparkVerticalPosition],
  )

  const applyProgressState = useCallback(
    (progressValue: number, activeGeometry: ViewportGeometry) => {
      const clampedProgress = clampValue(progressValue, 0, 1)
      journeyProgress.set(clampedProgress)
      const nextRoadProgress = getRoadProgressForJourneyProgress(
        clampedProgress,
        chapters,
        activeGeometry,
      )
      rawRoadProgress.set(nextRoadProgress)
      if (prefersReducedMotion) {
        setIsFinale(true)
        return
      }
      const nextChapterIndex = getChapterIndexForProgress(
        clampedProgress,
        chapters.length,
      )
      setActiveChapterIndex(nextChapterIndex)
      setIsFinale(clampedProgress >= FINALE_PROGRESS_THRESHOLD)
    },
    [chapters, journeyProgress, prefersReducedMotion, rawRoadProgress],
  )

  const stopAutoPlay = useCallback(() => {
    if (autoPlayFrameReference.current !== null) {
      window.cancelAnimationFrame(autoPlayFrameReference.current)
      autoPlayFrameReference.current = null
    }
    isPlayingReference.current = false
    setIsPlaying(false)
  }, [])

  useEffect(() => {
    const mediaQueryList = window.matchMedia("(max-width: 767px)")
    const handleMediaChange = () => {
      setIsMobileViewport(mediaQueryList.matches)
    }
    handleMediaChange()
    mediaQueryList.addEventListener("change", handleMediaChange)
    return () => {
      mediaQueryList.removeEventListener("change", handleMediaChange)
    }
  }, [])

  useEffect(() => {
    const nextGeometry = isMobileViewport ? MOBILE_GEOMETRY : DESKTOP_GEOMETRY
    const currentProgress = prefersReducedMotion
      ? 1
      : journeyProgress.get()
    const nextRoadProgress = getRoadProgressForJourneyProgress(
      currentProgress,
      chapters,
      nextGeometry,
    )
    rawRoadProgress.set(nextRoadProgress)
    updateSparkCoordinates(nextRoadProgress)
  }, [
    chapters,
    isMobileViewport,
    journeyProgress,
    prefersReducedMotion,
    rawRoadProgress,
    updateSparkCoordinates,
  ])

  useEffect(() => {
    if (prefersReducedMotion) {
      rawRoadProgress.set(1)
      sparkOpacity.set(0)
      return
    }
    updateSparkCoordinates(smoothRoadProgress.get())
    const unsubscribe = smoothRoadProgress.on("change", (latestProgress) => {
      updateSparkCoordinates(latestProgress)
    })
    return unsubscribe
  }, [prefersReducedMotion, rawRoadProgress, smoothRoadProgress, sparkOpacity, updateSparkCoordinates])

  useEffect(() => {
    if (!shouldPinScroll) return
    const unsubscribe = scrollYProgress.on("change", (latestScrollProgress) => {
      if (isPlayingReference.current) return
      applyProgressState(latestScrollProgress, geometry)
    })
    return unsubscribe
  }, [applyProgressState, geometry, scrollYProgress, shouldPinScroll])

  useEffect(() => {
    if (shouldPinScroll || prefersReducedMotion) return
    const targetProgress = getTargetProgressForChapter(
      clampedInitialIndex,
      chapters.length,
    )
    const nextRoadProgress = getRoadProgressForJourneyProgress(
      targetProgress,
      chapters,
      geometry,
    )
    journeyProgress.set(targetProgress)
    rawRoadProgress.set(nextRoadProgress)
    updateSparkCoordinates(nextRoadProgress)
  }, [
    chapters,
    clampedInitialIndex,
    geometry,
    journeyProgress,
    prefersReducedMotion,
    rawRoadProgress,
    shouldPinScroll,
    updateSparkCoordinates,
  ])

  useEffect(() => {
    if (!isPlaying) return
    const handleManualScroll = () => {
      stopAutoPlay()
    }
    window.addEventListener("wheel", handleManualScroll, { passive: true })
    window.addEventListener("touchmove", handleManualScroll, { passive: true })
    return () => {
      window.removeEventListener("wheel", handleManualScroll)
      window.removeEventListener("touchmove", handleManualScroll)
    }
  }, [isPlaying, stopAutoPlay])

  useEffect(() => {
    return () => {
      if (autoPlayFrameReference.current !== null) {
        window.cancelAnimationFrame(autoPlayFrameReference.current)
      }
    }
  }, [])

  const scrollWindowToProgress = useCallback((targetProgress: number) => {
    const sectionElement = sectionReference.current
    if (!sectionElement) return
    const boundingRectangle = sectionElement.getBoundingClientRect()
    const sectionTop = window.scrollY + boundingRectangle.top
    const scrollableDistance = Math.max(
      sectionElement.offsetHeight - window.innerHeight,
      0,
    )
    window.scrollTo({
      top: sectionTop + clampValue(targetProgress, 0, 1) * scrollableDistance,
      behavior: "instant",
    })
  }, [])

  const selectChapter = useCallback(
    (chapterIndex: number) => {
      stopAutoPlay()
      const clampedIndex = clampValue(
        chapterIndex,
        0,
        Math.max(0, chapters.length - 1),
      )
      setActiveChapterIndex(clampedIndex)
      if (prefersReducedMotion) {
        setIsFinale(true)
        return
      }
      const targetProgress = getTargetProgressForChapter(
        clampedIndex,
        chapters.length,
      )
      applyProgressState(targetProgress, geometry)
      if (shouldPinScroll) {
        scrollWindowToProgress(targetProgress)
      }
    },
    [
      applyProgressState,
      chapters.length,
      geometry,
      prefersReducedMotion,
      scrollWindowToProgress,
      shouldPinScroll,
      stopAutoPlay,
    ],
  )

  const toggleAutoPlay = useCallback(() => {
    if (isPlayingReference.current) {
      stopAutoPlay()
      return
    }
    if (prefersReducedMotion) {
      setIsFinale(true)
      return
    }

    const startProgress =
      journeyProgress.get() >= 0.98 ? 0 : journeyProgress.get()
    const remainingRatio = Math.max(1 - startProgress, 0.05)
    const durationMilliseconds =
      AUTO_PLAY_DURATION_MILLISECONDS * remainingRatio
    const startTimestamp = performance.now()

    isPlayingReference.current = true
    setIsPlaying(true)

    const advanceFrame = (currentTimestamp: number) => {
      if (!isPlayingReference.current) return
      const elapsedRatio = clampValue(
        (currentTimestamp - startTimestamp) / durationMilliseconds,
        0,
        1,
      )
      const nextProgress = startProgress + (1 - startProgress) * elapsedRatio
      applyProgressState(nextProgress, geometry)
      if (shouldPinScroll) {
        scrollWindowToProgress(nextProgress)
      }
      if (elapsedRatio < 1) {
        autoPlayFrameReference.current =
          window.requestAnimationFrame(advanceFrame)
      } else {
        autoPlayFrameReference.current = null
        isPlayingReference.current = false
        setIsPlaying(false)
      }
    }

    autoPlayFrameReference.current = window.requestAnimationFrame(advanceFrame)
  }, [
    applyProgressState,
    geometry,
    journeyProgress,
    prefersReducedMotion,
    scrollWindowToProgress,
    shouldPinScroll,
    stopAutoPlay,
  ])

  const handleSectionKeyDown = (keyboardEvent: KeyboardEvent<HTMLElement>) => {
    if (keyboardEvent.key === "ArrowRight") {
      keyboardEvent.preventDefault()
      selectChapter(activeChapterIndex + 1)
    } else if (keyboardEvent.key === "ArrowLeft") {
      keyboardEvent.preventDefault()
      selectChapter(activeChapterIndex - 1)
    } else if (keyboardEvent.key === " ") {
      const target = keyboardEvent.target as HTMLElement | null
      if (target && (target.tagName === "BUTTON" || target.tagName === "A")) {
        return
      }
      keyboardEvent.preventDefault()
      toggleAutoPlay()
    }
  }

  const captionAlignmentClasses = activeChapterGeometry
    ? match(activeChapterGeometry.captionPlacement)
        .with("bottom-left", () => "md:left-6 md:right-auto")
        .with("bottom-right", () => "md:right-6 md:left-auto")
        .exhaustive()
    : "md:left-6 md:right-auto"

  const isFinaleCardVisible = isFinale && !prefersReducedMotion
  const displayedPeriodText = isFinaleCardVisible
    ? "2008–Present"
    : activeChapter?.periodLabel
  const displayedTitle = isFinaleCardVisible
    ? "The Full Journey"
    : activeChapter?.title
  const displayedSummary = isFinaleCardVisible
    ? "From university humanoid soccer robots to public-road delivery fleets and global enterprise GenAI frameworks."
    : activeChapter?.summary
  const displayedHighlights = isFinaleCardVisible
    ? ["Robotics", "Embedded & Cloud", "Enterprise GenAI"]
    : (activeChapter?.highlights ?? [])

  return (
    <section
      id="journey"
      ref={sectionReference}
      aria-labelledby="journey-heading"
      onKeyDown={handleSectionKeyDown}
      className={clsx(
        "relative w-full border-t border-[#122033]/10",
        shouldPinScroll ? "min-h-[460dvh]" : "min-h-dvh",
      )}
    >
      <div
        className="sticky top-0 flex h-dvh w-full flex-col justify-between overflow-hidden"
        style={{
          background: isMobileViewport
            ? MOBILE_STAGE_BACKGROUND
            : DESKTOP_STAGE_BACKGROUND,
        }}
      >
        <div className="pointer-events-none relative z-30 flex w-full items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
          <h2
            id="journey-heading"
            className="pointer-events-auto font-display text-lg font-bold tracking-[-0.02em] text-[#122033] sm:text-xl"
          >
            The Journey
          </h2>

          <a
            href={`#${skipTargetIdentifier}`}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#122033]/16 bg-[#fffdf8]/90 px-3.5 py-1.5 text-xs font-semibold text-[#122033] backdrop-blur-sm transition-colors hover:border-[#d94b2b]/45 hover:text-[#b5381d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#cde1f1]"
          >
            <span>Skip to work</span>
            <ArrowDownRight className="size-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 py-2 sm:px-6 sm:py-3">
          <div
            className={clsx(
              "relative overflow-hidden rounded-2xl border border-white/45",
              isMobileViewport
                ? "aspect-[941/1672] h-full max-h-full max-w-full"
                : "aspect-[1672/941] h-full max-h-full max-w-full",
            )}
          >
            <svg
              viewBox={`0 0 ${geometry.canvasWidth} ${geometry.canvasHeight}`}
              className="block size-full"
              role="img"
              aria-label="Illustrated career timeline from 2008 to present with an animated golden trail highlighting each milestone"
            >
              <defs>
                <filter
                  id={blurFilterIdentifier}
                  x="-35%"
                  y="-35%"
                  width="170%"
                  height="170%"
                >
                  <feGaussianBlur
                    stdDeviation={geometry.blurStandardDeviation}
                  />
                </filter>

                <filter
                  id={trailGlowFilterIdentifier}
                  x="-20%"
                  y="-20%"
                  width="140%"
                  height="140%"
                >
                  <feGaussianBlur stdDeviation="6" result="blurredTrail" />
                  <feMerge>
                    <feMergeNode in="blurredTrail" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <linearGradient
                  id={trailGradientIdentifier}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#fff7df" />
                  <stop offset="52%" stopColor="#ffd37a" />
                  <stop offset="100%" stopColor="#f28149" />
                </linearGradient>

                <radialGradient id={spotlightGradientIdentifier}>
                  <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.06" />
                  <stop offset="65%" stopColor="#ffe7b3" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#ffe7b3" stopOpacity="0" />
                </radialGradient>

                <mask id={maskIdentifier}>
                  <rect
                    width={geometry.canvasWidth}
                    height={geometry.canvasHeight}
                    fill="#000000"
                  />
                  <g filter={`url(#${blurFilterIdentifier})`}>
                    {chapters.map((chapter, chapterIndex) => {
                      const chapterGeometry =
                        geometry.chapters[chapter.identifier]
                      const lightingState = getLightingState(
                        chapterIndex,
                        activeChapterIndex,
                        shouldShowFinale,
                      )
                      const targetOpacity =
                        getMaskOpacityForLightingState(lightingState)

                      return (
                        <motion.g
                          key={chapter.identifier}
                          initial={false}
                          animate={{ opacity: targetOpacity }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.55,
                            ease: CINEMATIC_EASE,
                          }}
                        >
                          {chapterGeometry.maskEllipses.map(
                            (ellipse, ellipseIndex) => (
                              <ellipse
                                key={`${chapter.identifier}-${ellipseIndex}`}
                                cx={ellipse.horizontalCenter}
                                cy={ellipse.verticalCenter}
                                rx={ellipse.horizontalRadius}
                                ry={ellipse.verticalRadius}
                                fill="#ffffff"
                              />
                            ),
                          )}
                        </motion.g>
                      )
                    })}
                  </g>
                </mask>
              </defs>

              <image
                href={geometry.imageHref}
                width={geometry.canvasWidth}
                height={geometry.canvasHeight}
                style={{
                  filter: "brightness(0.60) saturate(0.92) contrast(0.96)",
                }}
              />

              <rect
                width={geometry.canvasWidth}
                height={geometry.canvasHeight}
                fill="#163254"
                opacity={0.28}
                style={{ pointerEvents: "none" }}
              />

              <image
                href={geometry.imageHref}
                width={geometry.canvasWidth}
                height={geometry.canvasHeight}
                mask={`url(#${maskIdentifier})`}
                style={{
                  filter: "brightness(0.94) contrast(1.08) saturate(1.16)",
                }}
              />

              {activeChapterGeometry && !shouldShowFinale && (
                <motion.ellipse
                  key={activeChapter.identifier}
                  cx={activeChapterGeometry.spotlightCenter.horizontalPosition}
                  cy={activeChapterGeometry.spotlightCenter.verticalPosition}
                  rx={activeChapterGeometry.spotlightRadius.horizontalRadius}
                  ry={activeChapterGeometry.spotlightRadius.verticalRadius}
                  fill={`url(#${spotlightGradientIdentifier})`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: CINEMATIC_EASE }}
                  style={{ pointerEvents: "none" }}
                />
              )}

              <path
                d={geometry.roadPathData}
                fill="none"
                stroke="rgba(255, 250, 242, 0.34)"
                strokeWidth={geometry.roadCoreWidth}
                strokeDasharray="8 12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <motion.path
                ref={roadPathReference}
                d={geometry.roadPathData}
                fill="none"
                stroke={`url(#${trailGradientIdentifier})`}
                strokeWidth={geometry.roadTrailWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                filter={`url(#${trailGlowFilterIdentifier})`}
                style={{
                  pathLength: prefersReducedMotion ? 1 : smoothRoadProgress,
                  opacity: 0.9,
                }}
              />

              <motion.path
                d={geometry.roadPathData}
                fill="none"
                stroke="#fffdf8"
                strokeWidth={geometry.roadCoreWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  pathLength: prefersReducedMotion ? 1 : smoothRoadProgress,
                }}
              />

              <motion.g
                style={{
                  opacity: sparkOpacity,
                  pointerEvents: "none",
                }}
              >
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 1.9}
                  fill="#ffd37a"
                  opacity={0.42}
                />
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 0.9}
                  fill="#fffdf8"
                  stroke="#d94b2b"
                  strokeWidth={2.5}
                />
              </motion.g>
            </svg>

            {chapters.map((chapter, chapterIndex) => {
              const chapterGeometry = geometry.chapters[chapter.identifier]
              const lightingState = getLightingState(
                chapterIndex,
                activeChapterIndex,
                shouldShowFinale,
              )
              const leftPercentage =
                (chapterGeometry.beacon.horizontalPosition / geometry.canvasWidth)
                * 100
              const topPercentage =
                (chapterGeometry.beacon.verticalPosition / geometry.canvasHeight)
                * 100

              return (
                <button
                  key={chapter.identifier}
                  type="button"
                  onClick={() => selectChapter(chapterIndex)}
                  aria-label={`Jump to ${chapter.periodLabel}: ${chapter.title}`}
                  aria-pressed={chapterIndex === activeChapterIndex}
                  className="no-bounce group absolute z-20 flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffdf8]"
                  style={{
                    left: `${leftPercentage}%`,
                    top: `${topPercentage}%`,
                  }}
                >
                  <span
                    className={clsx(
                      "block rounded-full border-2 transition-transform duration-200 ease-out group-hover:scale-125",
                      match(lightingState)
                        .with(
                          "active",
                          () =>
                            "size-4 border-[#fffdf8] bg-[#d94b2b] ring-4 ring-[#ffd37a]/65",
                        )
                        .with(
                          "finale",
                          () =>
                            chapterIndex === activeChapterIndex
                              ? "size-4 border-[#fffdf8] bg-[#d94b2b] ring-4 ring-[#ffd37a]/65"
                              : "size-3 border-[#fffdf8] bg-[#e6a234]",
                        )
                        .with(
                          "visited",
                          () => "size-3 border-[#122033]/35 bg-[#fffdf8]",
                        )
                        .with(
                          "upcoming",
                          () => "size-2.5 border-white/75 bg-[#122033]/45",
                        )
                        .exhaustive(),
                    )}
                  />
                </button>
              )
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeChapter && (
            <motion.aside
              key={isFinale && !prefersReducedMotion ? "finale" : activeChapter.identifier}
              aria-live="polite"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: CINEMATIC_EASE }}
              className={clsx(
                "z-30 mx-3 mb-2 rounded-2xl border border-[#122033]/14 bg-[#fffdf8]/95 p-4 backdrop-blur-md md:absolute md:bottom-20 md:mx-0 md:mb-0 md:w-full md:max-w-lg md:p-5",
                captionAlignmentClasses,
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#122033] sm:text-xl">
                  {displayedTitle}
                </h3>
                <span className="shrink-0 rounded-full border border-[#d94b2b]/22 bg-[#d94b2b]/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#b5381d]">
                  {displayedPeriodText}
                </span>
              </div>
              <p className="mt-2 text-pretty text-xs leading-5 text-[#344a63] sm:text-sm sm:leading-6">
                {displayedSummary}
              </p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {displayedHighlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="rounded-full border border-[#122033]/10 bg-[#f7f1e6] px-2.5 py-0.5 text-[11px] font-medium text-[#243952] sm:text-xs"
                  >
                    {highlight}
                  </li>
                ))}
              </ul>
            </motion.aside>
          )}
        </AnimatePresence>

        <div className="relative z-30 flex justify-center px-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-5">
          <div
            role="toolbar"
            aria-label="Journey timeline controls"
            className="flex max-w-full items-center gap-1 rounded-full border border-[#122033]/14 bg-[#fffdf8]/94 p-1.5 backdrop-blur-md"
          >
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={toggleAutoPlay}
                aria-label={
                  isPlaying ? "Pause journey animation" : "Play journey animation"
                }
                aria-pressed={isPlaying}
                className="no-bounce flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#122033] text-[#fffaf2] transition-colors hover:bg-[#d94b2b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffdf8]"
              >
                {isPlaying ? (
                  <Pause className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4 translate-x-[0.5px]" aria-hidden="true" />
                )}
              </button>
            )}

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-0.5">
              {chapters.map((chapter, chapterIndex) => {
                const isSelected = chapterIndex === activeChapterIndex
                const shortLabel = SHORT_PERIOD_LABELS[chapter.identifier]

                return (
                  <button
                    key={chapter.identifier}
                    type="button"
                    onClick={() => selectChapter(chapterIndex)}
                    aria-label={`${chapter.periodLabel}: ${chapter.title}`}
                    aria-current={isSelected ? "step" : undefined}
                    className={clsx(
                      "no-bounce shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffdf8]",
                      isSelected
                        ? "bg-[#d94b2b]/14 text-[#b5381d]"
                        : "text-[#344a63] hover:bg-[#122033]/6 hover:text-[#122033]",
                    )}
                  >
                    <span className="md:hidden">{shortLabel}</span>
                    <span className="hidden md:inline">
                      {chapter.periodLabel}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
