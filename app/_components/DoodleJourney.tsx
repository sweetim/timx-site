"use client"

import clsx from "clsx"
import { ArrowDownRight, ArrowUpRight, Pause, Play } from "lucide-react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react"
import Image from "next/image"
import Link from "next/link"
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

export type DoodleJourneyImageFit = "cover" | "contain"

export type DoodleJourneyActionLink = {
  label: string
  href: string
}

export type DoodleJourneyChapter = {
  identifier: DoodleJourneyChapterIdentifier
  periodLabel: string
  title: string
  summary: string
  highlights: string[]
  imageUrl: string
  imageAlt: string
  imageFit?: DoodleJourneyImageFit
  actionLink?: DoodleJourneyActionLink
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

const MOBILE_CHAPTER_PAN_RATIOS: Record<
  DoodleJourneyChapterIdentifier,
  number
> = {
  foundations: 0.0,
  "embedded-mobility": 0.08,
  "robotics-scale": 0.48,
  "indie-experiments": 0.9,
  "enterprise-genai": 1.0,
}

const STUDIO_PAPER_BACKGROUND =
  "radial-gradient(64% 52% at 88% 12%, rgba(255, 224, 174, 0.34), transparent 68%), radial-gradient(54% 46% at 14% 88%, rgba(249, 232, 205, 0.38), transparent 72%), linear-gradient(180deg, #fffaf2 0%, #fcf5e9 52%, #fffaf2 100%)"

const DESKTOP_GEOMETRY: ViewportGeometry = {
  imageHref: "/journey/doodle-ink-desktop.webp",
  canvasWidth: 1672,
  canvasHeight: 941,
  blurStandardDeviation: 56,
  roadPathData:
    "M 120 215 C 185 210 250 225 268 258 C 282 285 110 385 110 452 C 110 508 320 518 475 505 C 555 498 572 458 538 418 C 508 382 522 280 578 262 C 662 235 765 280 935 325 C 1030 350 1070 308 1145 310 C 1255 314 1375 292 1470 312 C 1548 328 1558 432 1495 492 C 1410 562 1130 538 840 538 C 570 538 320 538 190 572 C 125 590 215 735 365 765 C 510 795 620 825 735 825 C 835 825 890 770 985 775 C 1095 782 1170 895 1280 892 C 1365 890 1370 805 1445 778 C 1495 760 1530 740 1552 708",
  roadTrailWidth: 10,
  roadCoreWidth: 2.4,
  beaconRadius: 11,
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
      captionPlacement: "bottom-left",
    },
  },
}

const MOBILE_GEOMETRY: ViewportGeometry = {
  imageHref: "/journey/doodle-ink-mobile.webp",
  canvasWidth: 941,
  canvasHeight: 1672,
  blurStandardDeviation: 44,
  roadPathData:
    "M 115 220 C 195 225 220 260 265 260 C 200 340 95 425 125 480 C 185 520 350 520 455 515 C 540 510 580 475 545 430 C 515 385 540 295 645 285 C 765 275 885 335 880 415 C 875 495 755 535 660 555 C 540 580 440 735 355 775 C 290 805 425 835 585 860 C 720 882 805 925 775 995 C 745 1060 565 1055 430 1065 C 295 1075 185 1095 180 1150 C 175 1235 315 1355 425 1385 C 320 1445 160 1495 170 1550 C 185 1605 340 1605 465 1590 C 575 1575 635 1515 685 1410 C 725 1330 795 1445 845 1510",
  roadTrailWidth: 9,
  roadCoreWidth: 2.2,
  beaconRadius: 10,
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
      captionPlacement: "bottom-left",
    },
  },
}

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
    const lastRoadProgress =
      geometry.chapters[lastChapter.identifier].roadProgress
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

function getMobilePanRatioForJourneyProgress(
  progress: number,
  chapters: DoodleJourneyChapter[],
): number {
  const clampedProgress = clampValue(progress, 0, 1)
  if (chapters.length === 0) return 0
  if (clampedProgress >= FINALE_PROGRESS_THRESHOLD) return 1

  let previousJourney = 0
  let previousPanRatio = 0
  for (let index = 0; index < chapters.length; index += 1) {
    const targetJourney = getTargetProgressForChapter(index, chapters.length)
    const targetPanRatio = MOBILE_CHAPTER_PAN_RATIOS[chapters[index].identifier]
    if (clampedProgress <= targetJourney) {
      const span = Math.max(targetJourney - previousJourney, 0.0001)
      const localRatio = (clampedProgress - previousJourney) / span
      return previousPanRatio + (targetPanRatio - previousPanRatio) * localRatio
    }
    previousJourney = targetJourney
    previousPanRatio = targetPanRatio
  }

  return 1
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
    .with("visited", () => 0.44)
    .with("upcoming", () => 0)
    .exhaustive()
}

function getWatercolorOpacityForLightingState(state: LightingState): number {
  return match(state)
    .with("finale", () => 0.18)
    .with("active", () => 0.42)
    .with("visited", () => 0.12)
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

  const sectionReference = useRef<HTMLElement>(null)
  const roadPathReference = useRef<SVGPathElement>(null)
  const mobileViewportReference = useRef<HTMLDivElement>(null)
  const mobileCanvasReference = useRef<HTMLDivElement>(null)
  const maximumMobilePanOffsetReference = useRef(0)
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

  const rawMobilePanVerticalOffset = useMotionValue(0)
  const smoothMobilePanVerticalOffset = useSpring(
    rawMobilePanVerticalOffset,
    ROAD_SPRING_CONFIG,
  )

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
    [
      prefersReducedMotion,
      sparkHorizontalPosition,
      sparkOpacity,
      sparkVerticalPosition,
    ],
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
      if (isMobileViewport && !prefersReducedMotion) {
        const panRatio = getMobilePanRatioForJourneyProgress(
          clampedProgress,
          chapters,
        )
        rawMobilePanVerticalOffset.set(
          -panRatio * maximumMobilePanOffsetReference.current,
        )
      } else {
        rawMobilePanVerticalOffset.set(0)
      }
      if (prefersReducedMotion) return
      const nextChapterIndex = getChapterIndexForProgress(
        clampedProgress,
        chapters.length,
      )
      setActiveChapterIndex(nextChapterIndex)
      setIsFinale(clampedProgress >= FINALE_PROGRESS_THRESHOLD)
    },
    [
      chapters,
      isMobileViewport,
      journeyProgress,
      prefersReducedMotion,
      rawMobilePanVerticalOffset,
      rawRoadProgress,
    ],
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
    const currentProgress = prefersReducedMotion ? 1 : journeyProgress.get()
    const nextRoadProgress = getRoadProgressForJourneyProgress(
      currentProgress,
      chapters,
      nextGeometry,
    )
    rawRoadProgress.set(nextRoadProgress)
    updateSparkCoordinates(nextRoadProgress)
    if (isMobileViewport && !prefersReducedMotion) {
      const panRatio = getMobilePanRatioForJourneyProgress(
        currentProgress,
        chapters,
      )
      rawMobilePanVerticalOffset.set(
        -panRatio * maximumMobilePanOffsetReference.current,
      )
    } else {
      rawMobilePanVerticalOffset.set(0)
    }
  }, [
    chapters,
    isMobileViewport,
    journeyProgress,
    prefersReducedMotion,
    rawMobilePanVerticalOffset,
    rawRoadProgress,
    updateSparkCoordinates,
  ])

  useEffect(() => {
    if (!isMobileViewport || prefersReducedMotion) {
      maximumMobilePanOffsetReference.current = 0
      rawMobilePanVerticalOffset.set(0)
      return
    }
    const viewportElement = mobileViewportReference.current
    const canvasElement = mobileCanvasReference.current
    if (!viewportElement || !canvasElement) return

    const updateMobilePanBounds = () => {
      const overflowHeight = Math.max(
        0,
        canvasElement.offsetHeight - viewportElement.clientHeight,
      )
      maximumMobilePanOffsetReference.current = overflowHeight
      const panRatio = getMobilePanRatioForJourneyProgress(
        journeyProgress.get(),
        chapters,
      )
      rawMobilePanVerticalOffset.set(-panRatio * overflowHeight)
    }

    updateMobilePanBounds()
    const resizeObserver = new ResizeObserver(updateMobilePanBounds)
    resizeObserver.observe(viewportElement)
    resizeObserver.observe(canvasElement)
    return () => {
      resizeObserver.disconnect()
    }
  }, [
    chapters,
    isMobileViewport,
    journeyProgress,
    prefersReducedMotion,
    rawMobilePanVerticalOffset,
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
  }, [
    prefersReducedMotion,
    rawRoadProgress,
    smoothRoadProgress,
    sparkOpacity,
    updateSparkCoordinates,
  ])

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
      if (prefersReducedMotion) return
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
    if (prefersReducedMotion) return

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
    ? ["Robotics", "Cloud", "Enterprise GenAI"]
    : (activeChapter?.highlights ?? [])
  const displayedImageUrl = isFinaleCardVisible
    ? "/profile-image.webp"
    : (activeChapter?.imageUrl ?? "/profile-image.webp")
  const displayedImageAlt = isFinaleCardVisible
    ? "Autonomous delivery robots and studio characters"
    : (activeChapter?.imageAlt ?? "")
  const displayedImageFit: DoodleJourneyImageFit = isFinaleCardVisible
    ? "contain"
    : (activeChapter?.imageFit ?? "cover")
  const displayedActionLink: DoodleJourneyActionLink | undefined =
    isFinaleCardVisible
      ? { label: "See my work", href: `#${skipTargetIdentifier}` }
      : activeChapter?.actionLink

  const mediaImageClasses = match(displayedImageFit)
    .with("contain", () => "object-contain p-2.5 md:p-3")
    .with("cover", () => "object-cover")
    .exhaustive()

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
        style={{ background: STUDIO_PAPER_BACKGROUND }}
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
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#122033]/14 bg-[#fffdf8]/94 px-3.5 py-1.5 text-xs font-semibold text-[#122033] backdrop-blur-sm transition-colors hover:border-[#d94b2b]/45 hover:text-[#b5381d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
          >
            <span>Skip to work</span>
            <ArrowDownRight className="size-3.5" aria-hidden="true" />
          </a>
        </div>

        <div
          ref={mobileViewportReference}
          className={clsx(
            "relative z-10 flex min-h-0 flex-1 justify-center",
            isMobileViewport
              ? prefersReducedMotion
                ? "w-full items-start overflow-y-auto px-0.5 py-0.5"
                : "w-full items-start overflow-hidden px-0.5 py-0.5"
              : "items-center px-3 py-1.5 sm:px-6 sm:py-3",
          )}
        >
          {isMobileViewport && !prefersReducedMotion && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-20 h-5 bg-linear-to-b from-[#fffaf2] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-7 bg-linear-to-t from-[#fffaf2] to-transparent"
              />
            </>
          )}

          <motion.div
            ref={mobileCanvasReference}
            style={
              isMobileViewport && !prefersReducedMotion
                ? { y: smoothMobilePanVerticalOffset }
                : undefined
            }
            className={clsx(
              "relative",
              isMobileViewport
                ? "aspect-[941/1672] w-full max-w-md shrink-0"
                : "aspect-[1672/941] h-full max-h-full max-w-full",
            )}
          >
            <svg
              viewBox={`0 0 ${geometry.canvasWidth} ${geometry.canvasHeight}`}
              className="block size-full"
              role="img"
              aria-label="Illustrated career timeline from 2008 to present drawn in studio ink on warm paper with a terracotta-gold trail highlighting each milestone"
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
                  <feGaussianBlur stdDeviation="4" result="blurredTrail" />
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
                  <stop offset="0%" stopColor="#e6a234" />
                  <stop offset="52%" stopColor="#d94b2b" />
                  <stop offset="100%" stopColor="#b5381d" />
                </linearGradient>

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

              {/* Layer 1: Warm apricot-gold watercolor wash behind active ink */}
              <g
                filter={`url(#${blurFilterIdentifier})`}
                style={{ pointerEvents: "none" }}
              >
                {chapters.map((chapter, chapterIndex) => {
                  const chapterGeometry = geometry.chapters[chapter.identifier]
                  const lightingState = getLightingState(
                    chapterIndex,
                    activeChapterIndex,
                    shouldShowFinale,
                  )
                  const targetOpacity =
                    getWatercolorOpacityForLightingState(lightingState)

                  return (
                    <motion.g
                      key={`wash-${chapter.identifier}`}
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
                            key={`wash-${chapter.identifier}-${ellipseIndex}`}
                            cx={ellipse.horizontalCenter}
                            cy={ellipse.verticalCenter}
                            rx={ellipse.horizontalRadius}
                            ry={ellipse.verticalRadius}
                            fill="#fad498"
                          />
                        ),
                      )}
                    </motion.g>
                  )
                })}
              </g>

              {/* Layer 2: Dormant architectural pencil sketch */}
              <image
                href={geometry.imageHref}
                width={geometry.canvasWidth}
                height={geometry.canvasHeight}
                opacity={0.14}
              />

              {/* Layer 3: Illuminated deep studio ink revealed by feathered mask */}
              <image
                href={geometry.imageHref}
                width={geometry.canvasWidth}
                height={geometry.canvasHeight}
                mask={`url(#${maskIdentifier})`}
              />

              {/* Layer 4: Terracotta-gold brushstroke road trail */}
              <path
                d={geometry.roadPathData}
                fill="none"
                stroke="rgba(18, 32, 51, 0.14)"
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
                stroke="#fffaf2"
                strokeWidth={geometry.roadCoreWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  pathLength: prefersReducedMotion ? 1 : smoothRoadProgress,
                  opacity: 0.85,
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
                  fill="#e6a234"
                  opacity={0.38}
                />
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 0.9}
                  fill="#d94b2b"
                  stroke="#fffaf2"
                  strokeWidth={2.5}
                />
              </motion.g>
            </svg>

            {/* Layer 5: Interactive signpost beacons */}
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
                  className="no-bounce group absolute z-20 flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf2]"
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
                            "size-4 border-[#fffdf8] bg-[#d94b2b] ring-4 ring-[#e6a234]/45",
                        )
                        .with("finale", () =>
                          chapterIndex === activeChapterIndex
                            ? "size-4 border-[#fffdf8] bg-[#d94b2b] ring-4 ring-[#e6a234]/45"
                            : "size-3 border-[#fffdf8] bg-[#e6a234]",
                        )
                        .with(
                          "visited",
                          () => "size-3 border-[#fffdf8] bg-[#e6a234]",
                        )
                        .with(
                          "upcoming",
                          () => "size-2.5 border-[#fffdf8] bg-[#122033]/24",
                        )
                        .exhaustive(),
                    )}
                  />
                </button>
              )
            })}
          </motion.div>
        </div>

        <AnimatePresence mode="wait">
          {activeChapter && (
            <motion.aside
              key={isFinaleCardVisible ? "finale" : activeChapter.identifier}
              aria-live="polite"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: CINEMATIC_EASE }}
              className={clsx(
                "z-30 mx-2.5 mb-1.5 flex items-stretch overflow-hidden rounded-2xl border border-[#122033]/12 bg-[#fffdf8]/96 backdrop-blur-md md:absolute md:bottom-20 md:mx-0 md:mb-0 md:w-132",
                captionAlignmentClasses,
              )}
            >
              <div className="relative w-24 shrink-0 overflow-hidden border-r border-[#122033]/8 bg-linear-to-b from-[#fbf1e1] to-[#f4e4cb] md:w-44">
                <Image
                  src={displayedImageUrl}
                  alt={displayedImageAlt}
                  fill
                  sizes="(max-width: 767px) 96px, 176px"
                  className={mediaImageClasses}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between p-2.5 md:p-4">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <h3 className="font-display text-base font-bold tracking-[-0.02em] text-[#122033] md:text-lg">
                      {displayedTitle}
                    </h3>
                    <span className="shrink-0 rounded-full border border-[#d94b2b]/22 bg-[#d94b2b]/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#b5381d]">
                      {displayedPeriodText}
                    </span>
                  </div>
                  <p className="mt-1.5 text-pretty text-xs leading-5 text-[#344a63] md:text-[13px] md:leading-5">
                    {displayedSummary}
                  </p>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <ul className="flex flex-wrap gap-1.5">
                    {displayedHighlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="rounded-full border border-[#122033]/10 bg-[#f6eee0] px-2 py-0.5 text-[10px] font-medium text-[#243952] md:text-[11px]"
                      >
                        {highlight}
                      </li>
                    ))}
                  </ul>

                  {displayedActionLink &&
                    (displayedActionLink.href.startsWith("#") ? (
                      <a
                        href={displayedActionLink.href}
                        className="inline-flex shrink-0 items-center gap-1 rounded text-xs font-semibold text-[#b5381d] underline-offset-4 transition-colors hover:text-[#122033] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
                      >
                        <span>{displayedActionLink.label}</span>
                        <ArrowDownRight
                          className="size-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <Link
                        href={displayedActionLink.href}
                        className="inline-flex shrink-0 items-center gap-1 rounded text-xs font-semibold text-[#b5381d] underline-offset-4 transition-colors hover:text-[#122033] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b]"
                      >
                        <span>{displayedActionLink.label}</span>
                        <ArrowUpRight
                          className="size-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        <div className="relative z-30 flex justify-center px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:pb-5">
          <div
            role="toolbar"
            aria-label="Journey timeline controls"
            className="flex max-w-full items-center gap-1 rounded-full border border-[#122033]/14 bg-[#fffdf8]/95 p-1.5 backdrop-blur-md"
          >
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={toggleAutoPlay}
                aria-label={
                  isPlaying
                    ? "Pause journey animation"
                    : "Play journey animation"
                }
                aria-pressed={isPlaying}
                className="no-bounce flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#122033] text-[#fffaf2] transition-colors hover:bg-[#d94b2b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d94b2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffdf8]"
              >
                {isPlaying ? (
                  <Pause className="size-4" aria-hidden="true" />
                ) : (
                  <Play
                    className="size-4 translate-x-[0.5px]"
                    aria-hidden="true"
                  />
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
