"use client"

import clsx from "clsx"
import { ArrowDownRight, ArrowUpRight, Pause, Play } from "lucide-react"
import {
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
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { match } from "ts-pattern"
import {
  clampValue,
  DESKTOP_GEOMETRY,
  type DoodleJourneyActionLink,
  type DoodleJourneyChapter,
  type DoodleJourneyChapterIdentifier,
  type DoodleJourneyImageFit,
  FINALE_PROGRESS_THRESHOLD,
  getCameraPoseForProgress,
  getCameraTranslationPercentages,
  getChapterIndexForProgress,
  getDirectorCutElapsedRatioForProgress,
  getDirectorCutProgressForElapsedRatio,
  getMobilePanRatioForJourneyProgress,
  getRoadProgressForJourneyProgress,
  getTargetProgressForChapter,
  getTwilightIntensityForProgress,
  type LightingState,
  MOBILE_GEOMETRY,
  SHORT_PERIOD_LABELS,
  type ViewportGeometry,
} from "./journeyGeometry"
import StarlightJourneyCanvas, {
  type JourneyRendererState,
} from "./StarlightJourneyCanvas"

export type {
  DoodleJourneyActionLink,
  DoodleJourneyChapter,
  DoodleJourneyChapterIdentifier,
  DoodleJourneyImageFit,
}

export type DoodleJourneyProps = {
  chapters: DoodleJourneyChapter[]
  skipTargetIdentifier?: string
  initialActiveChapterIndex?: number
  initialProgress?: number
  disableScrollPinning?: boolean
}

const CINEMATIC_EASE = [0.16, 1, 0.3, 1] as const
const ROAD_SPRING_CONFIG = {
  stiffness: 110,
  damping: 24,
  mass: 0.45,
} as const
const CAMERA_SPRING_CONFIG = {
  stiffness: 78,
  damping: 24,
  mass: 0.8,
} as const
const COMPASS_SPRING_CONFIG = {
  stiffness: 90,
  damping: 20,
  mass: 0.5,
} as const
const POINTER_SPRING_CONFIG = {
  stiffness: 120,
  damping: 22,
  mass: 0.4,
} as const
const AUTO_PLAY_DURATION_MILLISECONDS = 15000
const TWILIGHT_THEME_THRESHOLD = 0.48

const STUDIO_PAPER_BACKGROUND =
  "radial-gradient(64% 52% at 88% 12%, rgba(255, 224, 174, 0.34), transparent 68%), radial-gradient(54% 46% at 14% 88%, rgba(249, 232, 205, 0.38), transparent 72%), linear-gradient(180deg, #fffaf2 0%, #fcf5e9 52%, #fffaf2 100%)"

const STARLIGHT_TWILIGHT_BACKGROUND =
  "radial-gradient(60% 56% at 88% 8%, rgba(244, 198, 120, 0.16), transparent 68%), radial-gradient(58% 54% at 12% 92%, rgba(36, 94, 166, 0.24), transparent 72%), linear-gradient(145deg, #0a182e 0%, #112747 52%, #193861 100%)"

const subscribeToHydration = () => () => {}
const getClientMountedSnapshot = () => true
const getServerMountedSnapshot = () => false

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
  initialProgress: explicitInitialProgress,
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

  const hasMounted = useSyncExternalStore(
    subscribeToHydration,
    getClientMountedSnapshot,
    getServerMountedSnapshot,
  )
  const rawPrefersReducedMotion = useReducedMotion()
  const prefersReducedMotion = hasMounted && Boolean(rawPrefersReducedMotion)
  const shouldPinScroll = !disableScrollPinning && !prefersReducedMotion

  const [isMobileViewport, setIsMobileViewport] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isStageVisible, setIsStageVisible] = useState(true)
  const [rendererState, setRendererState] =
    useState<JourneyRendererState>("webgl2")

  const clampedInitialIndex = clampValue(
    initialActiveChapterIndex,
    0,
    Math.max(0, chapters.length - 1),
  )

  const resolvedInitialProgress = prefersReducedMotion
    ? 1
    : explicitInitialProgress !== undefined
      ? clampValue(explicitInitialProgress, 0, 1)
      : disableScrollPinning
        ? getTargetProgressForChapter(clampedInitialIndex, chapters.length)
        : 0

  const initialChapterIndex =
    explicitInitialProgress !== undefined
      ? getChapterIndexForProgress(resolvedInitialProgress, chapters.length)
      : clampedInitialIndex
  const initialIsFinale =
    resolvedInitialProgress >= FINALE_PROGRESS_THRESHOLD
    && !prefersReducedMotion
  const initialTwilightIntensity = prefersReducedMotion
    ? 0
    : getTwilightIntensityForProgress(resolvedInitialProgress)
  const initialIsTwilightTheme =
    initialTwilightIntensity >= TWILIGHT_THEME_THRESHOLD
  const lastIsTwilightThemeReference = useRef(initialIsTwilightTheme)
  const effectiveRendererState: JourneyRendererState = prefersReducedMotion
    ? "svg-fallback"
    : rendererState

  const [activeChapterIndex, setActiveChapterIndex] =
    useState(initialChapterIndex)
  const [isFinale, setIsFinale] = useState(initialIsFinale)
  const [isTwilightTheme, setIsTwilightTheme] = useState(initialIsTwilightTheme)
  const shouldShowFinale = isFinale || Boolean(prefersReducedMotion)

  const journeyProgress = useMotionValue(resolvedInitialProgress)
  const twilightOverlayOpacity = useMotionValue(initialTwilightIntensity)
  const rawRoadProgress = useMotionValue(
    prefersReducedMotion
      ? 1
      : getRoadProgressForJourneyProgress(
          resolvedInitialProgress,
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

  const initialCameraPose = getCameraPoseForProgress(
    resolvedInitialProgress,
    chapters,
    DESKTOP_GEOMETRY,
  )
  const initialCameraTranslation =
    getCameraTranslationPercentages(initialCameraPose)

  const rawCameraTranslateHorizontal = useMotionValue(
    prefersReducedMotion ? 0 : initialCameraTranslation.horizontalPercent,
  )
  const rawCameraTranslateVertical = useMotionValue(
    prefersReducedMotion ? 0 : initialCameraTranslation.verticalPercent,
  )
  const rawCameraScale = useMotionValue(
    prefersReducedMotion ? 1 : initialCameraPose.zoom,
  )
  const rawCameraRotateX = useMotionValue(
    prefersReducedMotion ? 0 : initialCameraPose.rotateAroundXDegrees,
  )
  const rawCameraRotateY = useMotionValue(
    prefersReducedMotion ? 0 : initialCameraPose.rotateAroundYDegrees,
  )

  const smoothCameraTranslateHorizontal = useSpring(
    rawCameraTranslateHorizontal,
    CAMERA_SPRING_CONFIG,
  )
  const smoothCameraTranslateVertical = useSpring(
    rawCameraTranslateVertical,
    CAMERA_SPRING_CONFIG,
  )
  const smoothCameraScale = useSpring(rawCameraScale, CAMERA_SPRING_CONFIG)
  const smoothCameraRotateX = useSpring(rawCameraRotateX, CAMERA_SPRING_CONFIG)
  const smoothCameraRotateY = useSpring(rawCameraRotateY, CAMERA_SPRING_CONFIG)

  const rawCompassHeadingDegrees = useMotionValue(0)
  const smoothCompassHeadingDegrees = useSpring(
    rawCompassHeadingDegrees,
    COMPASS_SPRING_CONFIG,
  )

  const rawPointerNormalizedHorizontal = useMotionValue(0.5)
  const rawPointerNormalizedVertical = useMotionValue(0.5)
  const rawPointerStrength = useMotionValue(0)
  const smoothPointerStrength = useSpring(
    rawPointerStrength,
    POINTER_SPRING_CONFIG,
  )

  const sparkHorizontalPosition = useMotionValue(0)
  const sparkVerticalPosition = useMotionValue(0)
  const sparkOpacity = useMotionValue(prefersReducedMotion ? 0 : 1)

  const pointerTiltXReference = useRef(0)
  const pointerTiltYReference = useRef(0)
  const cameraBaseRotateXReference = useRef(
    prefersReducedMotion ? 0 : initialCameraPose.rotateAroundXDegrees,
  )
  const cameraBaseRotateYReference = useRef(
    prefersReducedMotion ? 0 : initialCameraPose.rotateAroundYDegrees,
  )

  const geometry = isMobileViewport ? MOBILE_GEOMETRY : DESKTOP_GEOMETRY
  const activeChapter = chapters[activeChapterIndex] ?? chapters[0]
  const activeChapterGeometry = activeChapter
    ? geometry.chapters[activeChapter.identifier]
    : undefined

  const { scrollYProgress } = useScroll({
    target: sectionReference,
    offset: ["start start", "end end"],
  })

  const handleRendererStateChange = useCallback(
    (nextState: JourneyRendererState) => {
      setRendererState(nextState)
    },
    [],
  )

  const updateCameraPose = useCallback(
    (progressValue: number, activeGeometry: ViewportGeometry) => {
      if (prefersReducedMotion) {
        rawCameraTranslateHorizontal.set(0)
        rawCameraTranslateVertical.set(0)
        rawCameraScale.set(1)
        rawCameraRotateX.set(0)
        rawCameraRotateY.set(0)
        return
      }
      const cameraPose = getCameraPoseForProgress(
        progressValue,
        chapters,
        activeGeometry,
      )
      cameraBaseRotateXReference.current = cameraPose.rotateAroundXDegrees
      cameraBaseRotateYReference.current = cameraPose.rotateAroundYDegrees

      if (isMobileViewport) {
        rawCameraTranslateHorizontal.set(0)
        rawCameraTranslateVertical.set(0)
        rawCameraScale.set(cameraPose.zoom)
        rawCameraRotateX.set(cameraPose.rotateAroundXDegrees)
        rawCameraRotateY.set(cameraPose.rotateAroundYDegrees)
        return
      }

      const translation = getCameraTranslationPercentages(cameraPose)
      rawCameraTranslateHorizontal.set(translation.horizontalPercent)
      rawCameraTranslateVertical.set(translation.verticalPercent)
      rawCameraScale.set(cameraPose.zoom)
      rawCameraRotateX.set(
        cameraPose.rotateAroundXDegrees + pointerTiltXReference.current,
      )
      rawCameraRotateY.set(
        cameraPose.rotateAroundYDegrees + pointerTiltYReference.current,
      )
    },
    [
      chapters,
      isMobileViewport,
      prefersReducedMotion,
      rawCameraRotateX,
      rawCameraRotateY,
      rawCameraScale,
      rawCameraTranslateHorizontal,
      rawCameraTranslateVertical,
    ],
  )

  const updateSparkAndCompass = useCallback(
    (progressValue: number) => {
      const pathElement = roadPathReference.current
      if (!pathElement) return
      const totalLength = pathElement.getTotalLength()
      if (!Number.isFinite(totalLength) || totalLength <= 0) return
      const clampedProgress = clampValue(progressValue, 0, 1)
      const currentDistance = clampedProgress * totalLength
      const point = pathElement.getPointAtLength(currentDistance)
      sparkHorizontalPosition.set(point.x)
      sparkVerticalPosition.set(point.y)

      const sampleStep = Math.min(8, totalLength * 0.01)
      const previousPoint = pathElement.getPointAtLength(
        Math.max(0, currentDistance - sampleStep),
      )
      const nextPoint = pathElement.getPointAtLength(
        Math.min(totalLength, currentDistance + sampleStep),
      )
      const tangentDegrees =
        (Math.atan2(
          nextPoint.y - previousPoint.y,
          nextPoint.x - previousPoint.x,
        )
          * 180)
        / Math.PI
      rawCompassHeadingDegrees.set(tangentDegrees + 90)

      const shouldShowSpark =
        !prefersReducedMotion
        && clampedProgress > 0.008
        && clampedProgress < 0.992
      sparkOpacity.set(shouldShowSpark ? 1 : 0)
    },
    [
      prefersReducedMotion,
      rawCompassHeadingDegrees,
      sparkHorizontalPosition,
      sparkOpacity,
      sparkVerticalPosition,
    ],
  )

  const applyProgressState = useCallback(
    (progressValue: number, activeGeometry: ViewportGeometry) => {
      const clampedProgress = clampValue(progressValue, 0, 1)
      journeyProgress.set(clampedProgress)

      const nextTwilightIntensity = prefersReducedMotion
        ? 0
        : getTwilightIntensityForProgress(clampedProgress)
      twilightOverlayOpacity.set(nextTwilightIntensity)
      const nextIsTwilightTheme =
        nextTwilightIntensity >= TWILIGHT_THEME_THRESHOLD
      if (nextIsTwilightTheme !== lastIsTwilightThemeReference.current) {
        lastIsTwilightThemeReference.current = nextIsTwilightTheme
        setIsTwilightTheme(nextIsTwilightTheme)
      }

      const nextRoadProgress = getRoadProgressForJourneyProgress(
        clampedProgress,
        chapters,
        activeGeometry,
      )
      rawRoadProgress.set(nextRoadProgress)
      updateCameraPose(clampedProgress, activeGeometry)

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
      twilightOverlayOpacity,
      updateCameraPose,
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
    for (const chapter of chapters) {
      const preloadImage = new window.Image()
      preloadImage.src = chapter.imageUrl
    }
  }, [chapters])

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
    const sectionElement = sectionReference.current
    if (!sectionElement || typeof IntersectionObserver === "undefined") return
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0]
        if (!firstEntry) return
        setIsStageVisible(firstEntry.isIntersecting)
      },
      { rootMargin: "120px 0px" },
    )
    intersectionObserver.observe(sectionElement)
    return () => {
      intersectionObserver.disconnect()
    }
  }, [])

  useEffect(() => {
    if (prefersReducedMotion) {
      twilightOverlayOpacity.set(0)
      lastIsTwilightThemeReference.current = false
    }
  }, [prefersReducedMotion, twilightOverlayOpacity])

  useEffect(() => {
    const nextGeometry = isMobileViewport ? MOBILE_GEOMETRY : DESKTOP_GEOMETRY
    const currentProgress = prefersReducedMotion ? 1 : journeyProgress.get()
    const nextRoadProgress = getRoadProgressForJourneyProgress(
      currentProgress,
      chapters,
      nextGeometry,
    )
    rawRoadProgress.set(nextRoadProgress)
    updateSparkAndCompass(nextRoadProgress)
    updateCameraPose(currentProgress, nextGeometry)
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
    updateCameraPose,
    updateSparkAndCompass,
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
    updateSparkAndCompass(smoothRoadProgress.get())
    const unsubscribe = smoothRoadProgress.on("change", (latestProgress) => {
      updateSparkAndCompass(latestProgress)
    })
    return unsubscribe
  }, [
    prefersReducedMotion,
    rawRoadProgress,
    smoothRoadProgress,
    sparkOpacity,
    updateSparkAndCompass,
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
    const targetProgress =
      explicitInitialProgress !== undefined
        ? clampValue(explicitInitialProgress, 0, 1)
        : getTargetProgressForChapter(clampedInitialIndex, chapters.length)
    journeyProgress.set(targetProgress)
    twilightOverlayOpacity.set(getTwilightIntensityForProgress(targetProgress))
    const nextRoadProgress = getRoadProgressForJourneyProgress(
      targetProgress,
      chapters,
      geometry,
    )
    rawRoadProgress.set(nextRoadProgress)
    updateCameraPose(targetProgress, geometry)
    updateSparkAndCompass(nextRoadProgress)
  }, [
    chapters,
    clampedInitialIndex,
    explicitInitialProgress,
    geometry,
    journeyProgress,
    prefersReducedMotion,
    rawRoadProgress,
    shouldPinScroll,
    twilightOverlayOpacity,
    updateCameraPose,
    updateSparkAndCompass,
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

    const currentProgress =
      journeyProgress.get() >= 0.98 ? 0 : journeyProgress.get()
    const startElapsedRatio =
      getDirectorCutElapsedRatioForProgress(currentProgress)
    const remainingRatio = Math.max(1 - startElapsedRatio, 0.05)
    const durationMilliseconds =
      AUTO_PLAY_DURATION_MILLISECONDS * remainingRatio
    const startTimestamp = performance.now()

    isPlayingReference.current = true
    setIsPlaying(true)

    const advanceFrame = (currentTimestamp: number) => {
      if (!isPlayingReference.current) return
      const elapsedFraction = clampValue(
        (currentTimestamp - startTimestamp) / durationMilliseconds,
        0,
        1,
      )
      const directorElapsedRatio =
        startElapsedRatio + (1 - startElapsedRatio) * elapsedFraction
      const nextProgress =
        getDirectorCutProgressForElapsedRatio(directorElapsedRatio)
      applyProgressState(nextProgress, geometry)
      if (shouldPinScroll) {
        scrollWindowToProgress(nextProgress)
      }
      if (elapsedFraction < 1) {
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

  const handleStagePointerMove = useCallback(
    (pointerEvent: PointerEvent<HTMLDivElement>) => {
      if (
        prefersReducedMotion
        || isMobileViewport
        || pointerEvent.pointerType !== "mouse"
      ) {
        return
      }
      const boundingRectangle =
        pointerEvent.currentTarget.getBoundingClientRect()
      const normalizedHorizontal = clampValue(
        (pointerEvent.clientX - boundingRectangle.left)
          / Math.max(boundingRectangle.width, 1),
        0,
        1,
      )
      const normalizedVertical = clampValue(
        (pointerEvent.clientY - boundingRectangle.top)
          / Math.max(boundingRectangle.height, 1),
        0,
        1,
      )
      rawPointerNormalizedHorizontal.set(normalizedHorizontal)
      rawPointerNormalizedVertical.set(normalizedVertical)
      rawPointerStrength.set(1)

      pointerTiltYReference.current = (normalizedHorizontal - 0.5) * 2.4
      pointerTiltXReference.current = (0.5 - normalizedVertical) * 2.0
      rawCameraRotateX.set(
        cameraBaseRotateXReference.current + pointerTiltXReference.current,
      )
      rawCameraRotateY.set(
        cameraBaseRotateYReference.current + pointerTiltYReference.current,
      )
    },
    [
      isMobileViewport,
      prefersReducedMotion,
      rawCameraRotateX,
      rawCameraRotateY,
      rawPointerNormalizedHorizontal,
      rawPointerNormalizedVertical,
      rawPointerStrength,
    ],
  )

  const handleStagePointerLeave = useCallback(() => {
    rawPointerStrength.set(0)
    pointerTiltXReference.current = 0
    pointerTiltYReference.current = 0
    rawCameraRotateX.set(cameraBaseRotateXReference.current)
    rawCameraRotateY.set(cameraBaseRotateYReference.current)
  }, [rawCameraRotateX, rawCameraRotateY, rawPointerStrength])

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
  const displayedRomanNumeral = isFinaleCardVisible
    ? "I–V"
    : (activeChapterGeometry?.romanNumeral ?? "I")
  const displayedPeriodText = isFinaleCardVisible
    ? "2008–Present"
    : activeChapter?.periodLabel
  const displayedTitle = isFinaleCardVisible
    ? "The Full Journey"
    : activeChapter?.title
  const displayedSummary = isFinaleCardVisible
    ? "From university soccer robots to public-road delivery fleets, global GenAI platforms, and indie browser tools."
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

  const shouldRenderSvgInkLayers =
    effectiveRendererState === "svg-fallback" || Boolean(prefersReducedMotion)
  const useDarkChrome = isTwilightTheme && !prefersReducedMotion

  const cameraHorizontalPercent = useMotionValue("0%")
  const cameraVerticalPercent = useMotionValue("0%")

  useEffect(() => {
    const unsubscribeHorizontal = smoothCameraTranslateHorizontal.on(
      "change",
      (latestValue) => {
        cameraHorizontalPercent.set(`${latestValue.toFixed(3)}%`)
      },
    )
    const unsubscribeVertical = smoothCameraTranslateVertical.on(
      "change",
      (latestValue) => {
        cameraVerticalPercent.set(`${latestValue.toFixed(3)}%`)
      },
    )
    cameraHorizontalPercent.set(
      `${smoothCameraTranslateHorizontal.get().toFixed(3)}%`,
    )
    cameraVerticalPercent.set(
      `${smoothCameraTranslateVertical.get().toFixed(3)}%`,
    )
    return () => {
      unsubscribeHorizontal()
      unsubscribeVertical()
    }
  }, [
    cameraHorizontalPercent,
    cameraVerticalPercent,
    smoothCameraTranslateHorizontal,
    smoothCameraTranslateVertical,
  ])

  return (
    <section
      id="journey"
      ref={sectionReference}
      aria-labelledby="journey-heading"
      data-journey-renderer={effectiveRendererState}
      onKeyDown={handleSectionKeyDown}
      className={clsx(
        "relative w-full border-t border-[#122033]/10",
        shouldPinScroll ? "min-h-[540dvh]" : "min-h-dvh",
      )}
    >
      <div
        className="sticky top-0 flex h-dvh w-full flex-col justify-between overflow-hidden"
        style={{ background: STUDIO_PAPER_BACKGROUND }}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background: STARLIGHT_TWILIGHT_BACKGROUND,
            opacity: twilightOverlayOpacity,
          }}
        />

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 hidden h-20 bg-linear-to-b from-[#071223]/75 to-transparent md:block"
          style={{ opacity: twilightOverlayOpacity }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden h-24 bg-linear-to-t from-[#071223]/78 to-transparent md:block"
          style={{ opacity: twilightOverlayOpacity }}
        />

        <div className="pointer-events-none relative z-30 flex w-full items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
          <h2
            id="journey-heading"
            className={clsx(
              "pointer-events-auto font-display text-lg font-bold tracking-[-0.02em] transition-colors duration-150 sm:text-xl",
              useDarkChrome ? "text-[#f4f8fc]" : "text-[#122033]",
            )}
          >
            The Journey
          </h2>

          <div className="pointer-events-auto flex items-center gap-3">
            <a
              href={`#${skipTargetIdentifier}`}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                useDarkChrome
                  ? "border-[#93c5fd]/28 bg-[#0c1d35]/86 text-[#eef5fc] hover:border-[#f6cf78]/65 hover:text-[#fde6a8] focus-visible:ring-[#f6cf78] focus-visible:ring-offset-[#0c1d35]"
                  : "border-[#122033]/14 bg-[#fffdf8]/94 text-[#122033] hover:border-[#d94b2b]/45 hover:text-[#b5381d] focus-visible:ring-[#d94b2b] focus-visible:ring-offset-[#fffaf2]",
              )}
            >
              <span>Skip to work</span>
              <ArrowDownRight
                className="size-3.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        <div
          aria-hidden="true"
          className={clsx(
            "pointer-events-none absolute top-20 right-7 z-30 hidden size-12 items-center justify-center rounded-full border backdrop-blur-xs transition-colors duration-150 md:flex",
            useDarkChrome
              ? "border-[#93c5fd]/26 bg-[#0b1b32]/65 text-[#d6e9ff]"
              : "border-[#122033]/14 bg-[#fffdf8]/75 text-[#344a63]",
          )}
        >
          <motion.svg
            viewBox="0 0 48 48"
            className="size-10"
            style={
              prefersReducedMotion
                ? undefined
                : { rotate: smoothCompassHeadingDegrees }
            }
          >
            <circle
              cx="24"
              cy="24"
              r="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.4"
            />
            <line
              x1="24"
              y1="3"
              x2="24"
              y2="9"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.65"
            />
            <line
              x1="24"
              y1="39"
              x2="24"
              y2="45"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <line
              x1="3"
              y1="24"
              x2="9"
              y2="24"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <line
              x1="39"
              y1="24"
              x2="45"
              y2="24"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <polygon
              points="24,7 27.2,24 24,20.5 20.8,24"
              fill={useDarkChrome ? "#f6cf78" : "#d94b2b"}
            />
            <polygon
              points="24,41 26.8,24 24,27.5 21.2,24"
              fill="currentColor"
              opacity="0.42"
            />
            <circle
              cx="24"
              cy="24"
              r="2.2"
              fill={useDarkChrome ? "#fff8dc" : "#122033"}
            />
          </motion.svg>
        </div>

        <div
          ref={mobileViewportReference}
          className={clsx(
            "relative z-10 flex min-h-0 flex-1 justify-center overflow-hidden",
            isMobileViewport
              ? prefersReducedMotion
                ? "w-full items-start overflow-y-auto px-0.5 py-0.5"
                : "w-full items-start overflow-hidden px-0.5 py-0.5"
              : "items-center px-3 py-1.5 sm:px-6 sm:py-3",
          )}
          style={{ perspective: "1400px" }}
        >
          {isMobileViewport && !prefersReducedMotion && (
            <>
              <div
                aria-hidden="true"
                className={clsx(
                  "pointer-events-none absolute inset-x-0 top-0 z-20 h-6 bg-linear-to-b to-transparent transition-colors duration-500",
                  useDarkChrome ? "from-[#0c1d35]" : "from-[#fffaf2]",
                )}
              />
              <div
                aria-hidden="true"
                className={clsx(
                  "pointer-events-none absolute inset-x-0 bottom-0 z-20 h-8 bg-linear-to-t to-transparent transition-colors duration-500",
                  useDarkChrome ? "from-[#0c1d35]" : "from-[#fffaf2]",
                )}
              />
            </>
          )}

          <motion.div
            ref={mobileCanvasReference}
            onPointerMove={
              prefersReducedMotion ? undefined : handleStagePointerMove
            }
            onPointerLeave={
              prefersReducedMotion ? undefined : handleStagePointerLeave
            }
            style={
              isMobileViewport && !prefersReducedMotion
                ? {
                    y: smoothMobilePanVerticalOffset,
                    scale: smoothCameraScale,
                    rotateX: smoothCameraRotateX,
                    rotateY: smoothCameraRotateY,
                  }
                : !prefersReducedMotion
                  ? {
                      x: cameraHorizontalPercent,
                      y: cameraVerticalPercent,
                      scale: smoothCameraScale,
                      rotateX: smoothCameraRotateX,
                      rotateY: smoothCameraRotateY,
                      transformStyle: "preserve-3d",
                    }
                  : undefined
            }
            className={clsx(
              "relative will-change-transform",
              isMobileViewport
                ? "aspect-[941/1672] w-full max-w-md shrink-0"
                : "aspect-[1672/941] h-full max-h-full max-w-full",
            )}
          >
            <StarlightJourneyCanvas
              geometry={geometry}
              chapters={chapters}
              journeyProgress={journeyProgress}
              sparkHorizontalPosition={sparkHorizontalPosition}
              sparkVerticalPosition={sparkVerticalPosition}
              pointerNormalizedHorizontal={rawPointerNormalizedHorizontal}
              pointerNormalizedVertical={rawPointerNormalizedVertical}
              pointerStrength={smoothPointerStrength}
              isStageVisible={isStageVisible}
              prefersReducedMotion={Boolean(prefersReducedMotion)}
              onRendererStateChange={handleRendererStateChange}
            />

            <svg
              viewBox={`0 0 ${geometry.canvasWidth} ${geometry.canvasHeight}`}
              className="pointer-events-none relative z-10 block size-full"
              role="img"
              aria-label="Illustrated career timeline from 2008 to present drawn with luminous starlight blueprint lines and a glowing road trail highlighting each milestone"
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
                  x="-25%"
                  y="-25%"
                  width="150%"
                  height="150%"
                >
                  <feGaussianBlur
                    stdDeviation="5"
                    result="blurredTrail"
                  />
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
                  <stop
                    offset="0%"
                    stopColor={useDarkChrome ? "#6cc8ff" : "#e6a234"}
                  />
                  <stop
                    offset="54%"
                    stopColor={useDarkChrome ? "#f6cf78" : "#d94b2b"}
                  />
                  <stop
                    offset="100%"
                    stopColor={useDarkChrome ? "#fff7d6" : "#b5381d"}
                  />
                </linearGradient>

                {shouldRenderSvgInkLayers && (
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
                            {chapterGeometry.maskEllipses.map((ellipse) => (
                              <ellipse
                                key={`${chapter.identifier}-${ellipse.horizontalCenter}-${ellipse.verticalCenter}`}
                                cx={ellipse.horizontalCenter}
                                cy={ellipse.verticalCenter}
                                rx={ellipse.horizontalRadius}
                                ry={ellipse.verticalRadius}
                                fill="#ffffff"
                              />
                            ))}
                          </motion.g>
                        )
                      })}
                    </g>
                  </mask>
                )}
              </defs>

              {shouldRenderSvgInkLayers && (
                <>
                  <g
                    filter={`url(#${blurFilterIdentifier})`}
                    style={{ pointerEvents: "none" }}
                  >
                    {chapters.map((chapter, chapterIndex) => {
                      const chapterGeometry =
                        geometry.chapters[chapter.identifier]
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
                          {chapterGeometry.maskEllipses.map((ellipse) => (
                            <ellipse
                              key={`wash-${chapter.identifier}-${ellipse.horizontalCenter}-${ellipse.verticalCenter}`}
                              cx={ellipse.horizontalCenter}
                              cy={ellipse.verticalCenter}
                              rx={ellipse.horizontalRadius}
                              ry={ellipse.verticalRadius}
                              fill="#fad498"
                            />
                          ))}
                        </motion.g>
                      )
                    })}
                  </g>

                  <image
                    href={geometry.imageHref}
                    width={geometry.canvasWidth}
                    height={geometry.canvasHeight}
                    opacity={0.14}
                  />

                  <image
                    href={geometry.imageHref}
                    width={geometry.canvasWidth}
                    height={geometry.canvasHeight}
                    mask={`url(#${maskIdentifier})`}
                  />
                </>
              )}

              <path
                d={geometry.roadPathData}
                fill="none"
                stroke={
                  useDarkChrome
                    ? "rgba(154, 199, 245, 0.22)"
                    : "rgba(18, 32, 51, 0.14)"
                }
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
                  opacity: useDarkChrome ? 0.92 : 0.88,
                }}
              />

              <motion.path
                d={geometry.roadPathData}
                fill="none"
                stroke={useDarkChrome ? "#fffdf4" : "#fffaf2"}
                strokeWidth={geometry.roadCoreWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  pathLength: prefersReducedMotion ? 1 : smoothRoadProgress,
                  opacity: 0.92,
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
                  r={geometry.beaconRadius * 2.5}
                  fill={useDarkChrome ? "#6cc8ff" : "#e6a234"}
                  opacity={useDarkChrome ? 0.28 : 0.3}
                />
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 1.45}
                  fill="#f6cf78"
                  opacity={0.58}
                />
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 0.78}
                  fill={useDarkChrome ? "#fffdf4" : "#d94b2b"}
                  stroke={useDarkChrome ? "#6cc8ff" : "#fffaf2"}
                  strokeWidth={2.2}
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
                (chapterGeometry.beacon.horizontalPosition
                  / geometry.canvasWidth)
                * 100
              const topPercentage =
                (chapterGeometry.beacon.verticalPosition
                  / geometry.canvasHeight)
                * 100
              const isActiveBeacon =
                lightingState === "active"
                || (lightingState === "finale"
                  && chapterIndex === activeChapterIndex)

              return (
                <button
                  key={chapter.identifier}
                  type="button"
                  onClick={() => selectChapter(chapterIndex)}
                  aria-label={`Jump to ${chapter.periodLabel}: ${chapter.title}`}
                  aria-pressed={chapterIndex === activeChapterIndex}
                  className={clsx(
                    "no-bounce group absolute z-20 flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                    useDarkChrome
                      ? "focus-visible:ring-[#f6cf78] focus-visible:ring-offset-[#0c1d35]"
                      : "focus-visible:ring-[#d94b2b] focus-visible:ring-offset-[#fffaf2]",
                  )}
                  style={{
                    left: `${leftPercentage}%`,
                    top: `${topPercentage}%`,
                  }}
                >
                  {isActiveBeacon && !prefersReducedMotion && (
                    <span
                      aria-hidden="true"
                      className={clsx(
                        "starlight-beacon-ripple pointer-events-none absolute size-4 rounded-full border",
                        useDarkChrome
                          ? "border-[#fde6a8]"
                          : "border-[#d94b2b]/80",
                      )}
                    />
                  )}
                  <span
                    className={clsx(
                      "block rounded-full border-2 transition-transform duration-200 ease-out group-hover:scale-125",
                      useDarkChrome
                        ? match(lightingState)
                            .with(
                              "active",
                              () =>
                                "size-4 border-[#6cc8ff] bg-[#fffdf2] ring-4 ring-[#f6cf78]/40",
                            )
                            .with("finale", () =>
                              chapterIndex === activeChapterIndex
                                ? "size-4 border-[#6cc8ff] bg-[#fffdf2] ring-4 ring-[#f6cf78]/40"
                                : "size-3 border-[#fff8dc] bg-[#f6cf78]",
                            )
                            .with(
                              "visited",
                              () => "size-3 border-[#e2f2ff] bg-[#6cc8ff]",
                            )
                            .with(
                              "upcoming",
                              () => "size-2.5 border-[#93c5fd]/45 bg-[#1a3456]",
                            )
                            .exhaustive()
                        : match(lightingState)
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

        {activeChapter && (
          <motion.aside
            key={isFinaleCardVisible ? "finale" : activeChapter.identifier}
            aria-live="polite"
            initial={prefersReducedMotion ? false : { opacity: 0.45, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: CINEMATIC_EASE }}
            className={clsx(
              "z-30 mx-2.5 mb-1.5 flex items-stretch overflow-hidden rounded-2xl border backdrop-blur-md transition-colors duration-150 md:absolute md:bottom-20 md:mx-0 md:mb-0 md:w-132",
              useDarkChrome
                ? "border-[#93c5fd]/26 bg-[#0c1d35]/90"
                : "border-[#122033]/14 bg-[#fffdf8]/95",
              captionAlignmentClasses,
            )}
          >
            <div
              className={clsx(
                "relative w-24 shrink-0 overflow-hidden border-r md:w-44",
                useDarkChrome
                  ? "border-[#93c5fd]/18 bg-linear-to-b from-[#173257] to-[#0e223d]"
                  : "border-[#122033]/8 bg-linear-to-b from-[#fbf1e1] to-[#f4e4cb]",
              )}
            >
              <Image
                src={displayedImageUrl}
                alt={displayedImageAlt}
                fill
                loading="eager"
                sizes="(max-width: 767px) 96px, 176px"
                className={mediaImageClasses}
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between p-2.5 md:p-4">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <h3
                    className={clsx(
                      "font-display text-base font-bold tracking-[-0.02em] md:text-lg",
                      useDarkChrome
                        ? "starlight-inscribe-title text-[#fdfbf4]"
                        : "text-[#122033]",
                    )}
                  >
                    {displayedTitle}
                  </h3>
                  <span
                    className={clsx(
                      "shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                      useDarkChrome
                        ? "border-[#f6cf78]/35 bg-[#e6a234]/16 text-[#fde6a8]"
                        : "border-[#d94b2b]/22 bg-[#d94b2b]/10 text-[#b5381d]",
                    )}
                  >
                    <span className="font-inscription font-semibold">
                      {displayedRomanNumeral}
                    </span>{" "}
                    · {displayedPeriodText}
                  </span>
                </div>
                <p
                  className={clsx(
                    "mt-1.5 text-pretty text-xs leading-5 md:text-[13px] md:leading-5",
                    useDarkChrome ? "text-[#c8ddf5]" : "text-[#344a63]",
                  )}
                >
                  {displayedSummary}
                </p>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <ul className="flex flex-wrap gap-1.5">
                  {displayedHighlights.map((highlight) => (
                    <li
                      key={highlight}
                      className={clsx(
                        "rounded-full border px-2 py-0.5 text-[10px] font-medium md:text-[11px]",
                        useDarkChrome
                          ? "border-[#93c5fd]/20 bg-[#163052]/85 text-[#d8e9fa]"
                          : "border-[#122033]/10 bg-[#f6eee0] text-[#243952]",
                      )}
                    >
                      {highlight}
                    </li>
                  ))}
                </ul>

                {displayedActionLink
                  && (displayedActionLink.href.startsWith("#") ? (
                    <a
                      href={displayedActionLink.href}
                      className={clsx(
                        "inline-flex shrink-0 items-center gap-1 rounded text-xs font-semibold underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2",
                        useDarkChrome
                          ? "text-[#ffd985] hover:text-[#ffffff] focus-visible:ring-[#f6cf78]"
                          : "text-[#b5381d] hover:text-[#122033] focus-visible:ring-[#d94b2b]",
                      )}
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
                      className={clsx(
                        "inline-flex shrink-0 items-center gap-1 rounded text-xs font-semibold underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2",
                        useDarkChrome
                          ? "text-[#ffd985] hover:text-[#ffffff] focus-visible:ring-[#f6cf78]"
                          : "text-[#b5381d] hover:text-[#122033] focus-visible:ring-[#d94b2b]",
                      )}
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

        <div className="relative z-30 flex justify-center px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:pb-5">
          <div
            role="toolbar"
            aria-label="Journey timeline controls"
            className={clsx(
              "flex max-w-full items-center gap-1 rounded-full border p-1.5 backdrop-blur-md transition-colors duration-150",
              useDarkChrome
                ? "border-[#93c5fd]/24 bg-[#0c1d35]/88"
                : "border-[#122033]/14 bg-[#fffdf8]/95",
            )}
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
                className={clsx(
                  "no-bounce flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                  useDarkChrome
                    ? "bg-[#f6cf78] text-[#0c1d35] hover:bg-[#fff2c2] focus-visible:ring-[#f6cf78] focus-visible:ring-offset-[#0c1d35]"
                    : "bg-[#122033] text-[#fffaf2] hover:bg-[#d94b2b] focus-visible:ring-[#d94b2b] focus-visible:ring-offset-[#fffdf8]",
                )}
              >
                {isPlaying ? (
                  <Pause
                    className="size-4"
                    aria-hidden="true"
                  />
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
                      "no-bounce shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                      useDarkChrome
                        ? isSelected
                          ? "bg-[#f6cf78]/20 text-[#fde6a8] focus-visible:ring-[#f6cf78] focus-visible:ring-offset-[#0c1d35]"
                          : "text-[#bfd5ee] hover:bg-[#93c5fd]/12 hover:text-[#fdfbf4] focus-visible:ring-[#f6cf78] focus-visible:ring-offset-[#0c1d35]"
                        : isSelected
                          ? "bg-[#d94b2b]/14 text-[#b5381d] focus-visible:ring-[#d94b2b] focus-visible:ring-offset-[#fffdf8]"
                          : "text-[#344a63] hover:bg-[#122033]/6 hover:text-[#122033] focus-visible:ring-[#d94b2b] focus-visible:ring-offset-[#fffdf8]",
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
