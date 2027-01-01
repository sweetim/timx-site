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
  computeStageCameraMetrics,
  computeSvgViewBox,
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
  getTrailOverlayOpacityForProgress,
  getTwilightIntensityForProgress,
  type LightingState,
  MOBILE_GEOMETRY,
  projectArtworkPointToStage,
  projectStagePointToArtworkNormalized,
  SHORT_PERIOD_LABELS,
  type StageCameraMetrics,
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

type SegmentProgressRange = {
  startRatio: number
  endRatio: number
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
const POINTER_PARALLAX_AMPLITUDE_PIXELS = 8

const ORIGINAL_SKY_DESKTOP_BACKGROUND =
  "linear-gradient(125deg, #94d4f5 0%, #cbe2f1 52%, #f6eade 100%)"

const ORIGINAL_SKY_MOBILE_BACKGROUND =
  "linear-gradient(135deg, #59b3ec 0%, #8ec9f4 54%, #f7cfa4 100%)"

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
  const stageViewportReference = useRef<HTMLDivElement>(null)
  const overlaySvgReference = useRef<SVGSVGElement>(null)
  const roadPathReference = useRef<SVGPathElement>(null)
  const drawnGlowPathReferences = useRef<Array<SVGPathElement | null>>([])
  const drawnCorePathReferences = useRef<Array<SVGPathElement | null>>([])
  const bridgeMaskPathReferences = useRef<Array<SVGPathElement | null>>([])
  const bridgeVisiblePathReferences = useRef<Array<SVGPathElement | null>>([])
  const beaconButtonReferences = useRef<Array<HTMLButtonElement | null>>([])
  const segmentRangesReference = useRef<SegmentProgressRange[]>([])
  const stageSizeReference = useRef({ widthPixels: 1, heightPixels: 1 })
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
  const initialTrailOverlayOpacity = prefersReducedMotion
    ? 0
    : getTrailOverlayOpacityForProgress(resolvedInitialProgress)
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
  const trailOverlayOpacity = useMotionValue(initialTrailOverlayOpacity)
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

  const smoothCameraTranslateHorizontal = useSpring(
    rawCameraTranslateHorizontal,
    CAMERA_SPRING_CONFIG,
  )
  const smoothCameraTranslateVertical = useSpring(
    rawCameraTranslateVertical,
    CAMERA_SPRING_CONFIG,
  )
  const smoothCameraScale = useSpring(rawCameraScale, CAMERA_SPRING_CONFIG)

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

  const rawPointerParallaxHorizontal = useMotionValue(0)
  const rawPointerParallaxVertical = useMotionValue(0)
  const smoothPointerParallaxHorizontal = useSpring(
    rawPointerParallaxHorizontal,
    POINTER_SPRING_CONFIG,
  )
  const smoothPointerParallaxVertical = useSpring(
    rawPointerParallaxVertical,
    POINTER_SPRING_CONFIG,
  )

  const sparkHorizontalPosition = useMotionValue(0)
  const sparkVerticalPosition = useMotionValue(0)
  const sparkOpacity = useMotionValue(prefersReducedMotion ? 0 : 1)

  const geometry = isMobileViewport ? MOBILE_GEOMETRY : DESKTOP_GEOMETRY
  const geometryReference = useRef(geometry)
  const isMobileViewportReference = useRef(isMobileViewport)
  const prefersReducedMotionReference = useRef(prefersReducedMotion)

  useEffect(() => {
    geometryReference.current = geometry
    isMobileViewportReference.current = isMobileViewport
    prefersReducedMotionReference.current = prefersReducedMotion
  }, [geometry, isMobileViewport, prefersReducedMotion])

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

  const getCurrentCameraMetrics = useCallback(() => {
    const activeGeometry = geometryReference.current
    const activeIsMobile = isMobileViewportReference.current
    const stageSize = stageSizeReference.current
    return computeStageCameraMetrics({
      stageWidthPixels: stageSize.widthPixels,
      stageHeightPixels: stageSize.heightPixels,
      artworkWidth: activeGeometry.canvasWidth,
      artworkHeight: activeGeometry.canvasHeight,
      zoom: smoothCameraScale.get(),
      horizontalShiftPercent: smoothCameraTranslateHorizontal.get(),
      verticalShiftPercent: smoothCameraTranslateVertical.get(),
      mobilePanVerticalOffsetPixels: smoothMobilePanVerticalOffset.get(),
      pointerParallaxHorizontalPixels: smoothPointerParallaxHorizontal.get(),
      pointerParallaxVerticalPixels: smoothPointerParallaxVertical.get(),
      isMobileViewport: activeIsMobile,
    })
  }, [
    smoothCameraScale,
    smoothCameraTranslateHorizontal,
    smoothCameraTranslateVertical,
    smoothMobilePanVerticalOffset,
    smoothPointerParallaxHorizontal,
    smoothPointerParallaxVertical,
  ])

  const syncStageProjectionWithMetrics = useCallback(
    (metrics: StageCameraMetrics) => {
      const activeGeometry = geometryReference.current
      const stageSize = stageSizeReference.current

      const svgElement = overlaySvgReference.current
      if (svgElement) {
        svgElement.setAttribute(
          "viewBox",
          computeSvgViewBox(
            metrics,
            stageSize.widthPixels,
            stageSize.heightPixels,
            activeGeometry.canvasWidth,
            activeGeometry.canvasHeight,
          ),
        )
      }

      for (
        let chapterIndex = 0;
        chapterIndex < chapters.length;
        chapterIndex += 1
      ) {
        const buttonElement = beaconButtonReferences.current[chapterIndex]
        const chapter = chapters[chapterIndex]
        if (!buttonElement || !chapter) continue
        const chapterGeometry = activeGeometry.chapters[chapter.identifier]
        const projected = projectArtworkPointToStage(
          chapterGeometry.beacon.horizontalPosition,
          chapterGeometry.beacon.verticalPosition,
          metrics,
          activeGeometry.canvasWidth,
          activeGeometry.canvasHeight,
        )
        buttonElement.style.transform = `translate3d(${projected.horizontalPixels.toFixed(2)}px, ${projected.verticalPixels.toFixed(2)}px, 0) translate(-50%, -50%)`
      }
    },
    [chapters],
  )

  const syncStageProjection = useCallback(() => {
    syncStageProjectionWithMetrics(getCurrentCameraMetrics())
  }, [getCurrentCameraMetrics, syncStageProjectionWithMetrics])

  const updateCameraPose = useCallback(
    (progressValue: number, activeGeometry: ViewportGeometry) => {
      if (prefersReducedMotion) {
        rawCameraTranslateHorizontal.set(0)
        rawCameraTranslateVertical.set(0)
        rawCameraScale.set(1)
        return
      }
      const cameraPose = getCameraPoseForProgress(
        progressValue,
        chapters,
        activeGeometry,
      )

      if (isMobileViewport) {
        rawCameraTranslateHorizontal.set(0)
        rawCameraTranslateVertical.set(0)
        rawCameraScale.set(1)
        return
      }

      const translation = getCameraTranslationPercentages(cameraPose)
      rawCameraTranslateHorizontal.set(translation.horizontalPercent)
      rawCameraTranslateVertical.set(translation.verticalPercent)
      rawCameraScale.set(cameraPose.zoom)
    },
    [
      chapters,
      isMobileViewport,
      prefersReducedMotion,
      rawCameraScale,
      rawCameraTranslateHorizontal,
      rawCameraTranslateVertical,
    ],
  )

  const measureRoadSegments = useCallback(() => {
    const activeGeometry = geometryReference.current
    const segmentCount = activeGeometry.roadSegments.length
    const lengths: number[] = []
    let totalLength = 0

    for (let index = 0; index < segmentCount; index += 1) {
      const segment = activeGeometry.roadSegments[index]
      const pathElement =
        segment.kind === "drawn"
          ? drawnGlowPathReferences.current[index]
          : bridgeMaskPathReferences.current[index]
      const measuredLength = pathElement?.getTotalLength() ?? 0
      const safeLength =
        Number.isFinite(measuredLength) && measuredLength > 0
          ? measuredLength
          : 0
      lengths.push(safeLength)
      totalLength += safeLength
    }

    const safeTotal = Math.max(totalLength, 1)
    let accumulated = 0
    segmentRangesReference.current = lengths.map((segmentLength) => {
      const startRatio = accumulated / safeTotal
      accumulated += segmentLength
      const endRatio = accumulated / safeTotal
      return { startRatio, endRatio }
    })
  }, [])

  const updateRoadSegmentsProgress = useCallback((overallProgress: number) => {
    const activeGeometry = geometryReference.current
    const clampedProgress = clampValue(overallProgress, 0, 1)
    const ranges = segmentRangesReference.current

    for (
      let index = 0;
      index < activeGeometry.roadSegments.length;
      index += 1
    ) {
      const segment = activeGeometry.roadSegments[index]
      const range = ranges[index]
      if (!range) continue
      const span = Math.max(range.endRatio - range.startRatio, 0.0001)
      const localProgress = clampValue(
        (clampedProgress - range.startRatio) / span,
        0,
        1,
      )
      const dashOffset = (1 - localProgress).toFixed(5)
      const segmentOpacity = localProgress > 0.002 ? "1" : "0"

      if (segment.kind === "drawn") {
        const glowPath = drawnGlowPathReferences.current[index]
        const corePath = drawnCorePathReferences.current[index]
        if (glowPath) {
          glowPath.style.strokeDashoffset = dashOffset
          glowPath.style.opacity = segmentOpacity
        }
        if (corePath) {
          corePath.style.strokeDashoffset = dashOffset
          corePath.style.opacity = segmentOpacity
        }
      } else {
        const maskPath = bridgeMaskPathReferences.current[index]
        const visibleBridgePath = bridgeVisiblePathReferences.current[index]
        if (maskPath) {
          maskPath.style.strokeDashoffset = dashOffset
        }
        if (visibleBridgePath) {
          visibleBridgePath.style.opacity = localProgress > 0.002 ? "0.44" : "0"
        }
      }
    }
  }, [])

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
        !prefersReducedMotionReference.current
        && clampedProgress > 0.008
        && clampedProgress < 0.992
      sparkOpacity.set(shouldShowSpark ? 1 : 0)
    },
    [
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
      trailOverlayOpacity.set(
        prefersReducedMotion
          ? 0
          : getTrailOverlayOpacityForProgress(clampedProgress),
      )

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
      trailOverlayOpacity,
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
      trailOverlayOpacity.set(0)
      lastIsTwilightThemeReference.current = false
    }
  }, [prefersReducedMotion, trailOverlayOpacity, twilightOverlayOpacity])

  useEffect(() => {
    const viewportElement = stageViewportReference.current
    if (!viewportElement) return

    const updateStageSize = () => {
      const widthPixels = Math.max(1, viewportElement.clientWidth)
      const heightPixels = Math.max(1, viewportElement.clientHeight)
      stageSizeReference.current = { widthPixels, heightPixels }

      if (isMobileViewport && !prefersReducedMotion) {
        const fitWidthPixels = Math.min(widthPixels, 448)
        const fitHeightPixels =
          fitWidthPixels
          * (geometryReference.current.canvasHeight
            / Math.max(geometryReference.current.canvasWidth, 1))
        const overflowHeight = Math.max(0, fitHeightPixels - heightPixels)
        maximumMobilePanOffsetReference.current = overflowHeight
        const panRatio = getMobilePanRatioForJourneyProgress(
          journeyProgress.get(),
          chapters,
        )
        rawMobilePanVerticalOffset.set(-panRatio * overflowHeight)
      } else {
        maximumMobilePanOffsetReference.current = 0
        rawMobilePanVerticalOffset.set(0)
      }

      syncStageProjection()
    }

    updateStageSize()
    const resizeObserver = new ResizeObserver(updateStageSize)
    resizeObserver.observe(viewportElement)
    return () => {
      resizeObserver.disconnect()
    }
  }, [
    chapters,
    isMobileViewport,
    journeyProgress,
    prefersReducedMotion,
    rawMobilePanVerticalOffset,
    syncStageProjection,
  ])

  useEffect(() => {
    const nextGeometry = isMobileViewport ? MOBILE_GEOMETRY : DESKTOP_GEOMETRY
    geometryReference.current = nextGeometry
    measureRoadSegments()

    const currentProgress = prefersReducedMotion ? 1 : journeyProgress.get()
    const nextRoadProgress = getRoadProgressForJourneyProgress(
      currentProgress,
      chapters,
      nextGeometry,
    )
    rawRoadProgress.set(nextRoadProgress)
    updateRoadSegmentsProgress(prefersReducedMotion ? 1 : nextRoadProgress)
    updateSparkAndCompass(nextRoadProgress)
    updateCameraPose(currentProgress, nextGeometry)

    if (isMobileViewport && !prefersReducedMotion) {
      const stageSize = stageSizeReference.current
      const fitWidthPixels = Math.min(stageSize.widthPixels, 448)
      const fitHeightPixels =
        fitWidthPixels
        * (nextGeometry.canvasHeight / Math.max(nextGeometry.canvasWidth, 1))
      const overflowHeight = Math.max(
        0,
        fitHeightPixels - stageSize.heightPixels,
      )
      maximumMobilePanOffsetReference.current = overflowHeight
      const panRatio = getMobilePanRatioForJourneyProgress(
        currentProgress,
        chapters,
      )
      rawMobilePanVerticalOffset.set(-panRatio * overflowHeight)
    } else {
      maximumMobilePanOffsetReference.current = 0
      rawMobilePanVerticalOffset.set(0)
    }

    syncStageProjection()
  }, [
    chapters,
    isMobileViewport,
    journeyProgress,
    measureRoadSegments,
    prefersReducedMotion,
    rawMobilePanVerticalOffset,
    rawRoadProgress,
    syncStageProjection,
    updateCameraPose,
    updateRoadSegmentsProgress,
    updateSparkAndCompass,
  ])

  useEffect(() => {
    const unsubscribers = [
      smoothCameraTranslateHorizontal.on("change", syncStageProjection),
      smoothCameraTranslateVertical.on("change", syncStageProjection),
      smoothCameraScale.on("change", syncStageProjection),
      smoothMobilePanVerticalOffset.on("change", syncStageProjection),
      smoothPointerParallaxHorizontal.on("change", syncStageProjection),
      smoothPointerParallaxVertical.on("change", syncStageProjection),
    ]
    syncStageProjection()
    return () => {
      for (const unsubscribe of unsubscribers) {
        unsubscribe()
      }
    }
  }, [
    smoothCameraScale,
    smoothCameraTranslateHorizontal,
    smoothCameraTranslateVertical,
    smoothMobilePanVerticalOffset,
    smoothPointerParallaxHorizontal,
    smoothPointerParallaxVertical,
    syncStageProjection,
  ])

  useEffect(() => {
    if (prefersReducedMotion) {
      rawRoadProgress.set(1)
      updateRoadSegmentsProgress(1)
      sparkOpacity.set(0)
      return
    }
    const currentSmoothRoad = smoothRoadProgress.get()
    updateRoadSegmentsProgress(currentSmoothRoad)
    updateSparkAndCompass(currentSmoothRoad)
    const unsubscribe = smoothRoadProgress.on("change", (latestProgress) => {
      updateRoadSegmentsProgress(latestProgress)
      updateSparkAndCompass(latestProgress)
    })
    return unsubscribe
  }, [
    prefersReducedMotion,
    rawRoadProgress,
    smoothRoadProgress,
    sparkOpacity,
    updateRoadSegmentsProgress,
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
    trailOverlayOpacity.set(getTrailOverlayOpacityForProgress(targetProgress))
    const nextIsTwilightTheme =
      getTwilightIntensityForProgress(targetProgress)
      >= TWILIGHT_THEME_THRESHOLD
    lastIsTwilightThemeReference.current = nextIsTwilightTheme
    const nextRoadProgress = getRoadProgressForJourneyProgress(
      targetProgress,
      chapters,
      geometry,
    )
    rawRoadProgress.set(nextRoadProgress)
    updateCameraPose(targetProgress, geometry)
    updateRoadSegmentsProgress(nextRoadProgress)
    updateSparkAndCompass(nextRoadProgress)
    syncStageProjection()
  }, [
    chapters,
    clampedInitialIndex,
    explicitInitialProgress,
    geometry,
    journeyProgress,
    prefersReducedMotion,
    rawRoadProgress,
    shouldPinScroll,
    syncStageProjection,
    trailOverlayOpacity,
    twilightOverlayOpacity,
    updateCameraPose,
    updateRoadSegmentsProgress,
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
      const stageHorizontal = pointerEvent.clientX - boundingRectangle.left
      const stageVertical = pointerEvent.clientY - boundingRectangle.top
      const normalizedScreenHorizontal = clampValue(
        stageHorizontal / Math.max(boundingRectangle.width, 1),
        0,
        1,
      )
      const normalizedScreenVertical = clampValue(
        stageVertical / Math.max(boundingRectangle.height, 1),
        0,
        1,
      )

      const metrics = getCurrentCameraMetrics()
      const artworkPoint = projectStagePointToArtworkNormalized(
        stageHorizontal,
        stageVertical,
        metrics,
      )
      rawPointerNormalizedHorizontal.set(
        clampValue(artworkPoint.horizontal, 0, 1),
      )
      rawPointerNormalizedVertical.set(clampValue(artworkPoint.vertical, 0, 1))
      rawPointerStrength.set(1)

      rawPointerParallaxHorizontal.set(
        (0.5 - normalizedScreenHorizontal)
          * 2
          * POINTER_PARALLAX_AMPLITUDE_PIXELS,
      )
      rawPointerParallaxVertical.set(
        (0.5 - normalizedScreenVertical)
          * 2
          * POINTER_PARALLAX_AMPLITUDE_PIXELS,
      )
    },
    [
      getCurrentCameraMetrics,
      isMobileViewport,
      prefersReducedMotion,
      rawPointerNormalizedHorizontal,
      rawPointerNormalizedVertical,
      rawPointerParallaxHorizontal,
      rawPointerParallaxVertical,
      rawPointerStrength,
    ],
  )

  const handleStagePointerLeave = useCallback(() => {
    rawPointerStrength.set(0)
    rawPointerParallaxHorizontal.set(0)
    rawPointerParallaxVertical.set(0)
  }, [
    rawPointerParallaxHorizontal,
    rawPointerParallaxVertical,
    rawPointerStrength,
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
  const originalSkyBackground = isMobileViewport
    ? ORIGINAL_SKY_MOBILE_BACKGROUND
    : ORIGINAL_SKY_DESKTOP_BACKGROUND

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
        style={{ background: originalSkyBackground }}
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
                  : "border-[#122033]/16 bg-[#fffdf8]/92 text-[#122033] hover:border-[#d94b2b]/45 hover:text-[#b5381d] focus-visible:ring-[#d94b2b] focus-visible:ring-offset-[#cbe2f1]",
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

        <motion.div
          aria-hidden="true"
          style={{ opacity: prefersReducedMotion ? 0 : trailOverlayOpacity }}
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
        </motion.div>

        <div
          ref={stageViewportReference}
          onPointerMove={
            prefersReducedMotion ? undefined : handleStagePointerMove
          }
          onPointerLeave={
            prefersReducedMotion ? undefined : handleStagePointerLeave
          }
          className={clsx(
            "z-10 overflow-hidden",
            isMobileViewport
              ? prefersReducedMotion
                ? "relative min-h-0 w-full flex-1 overflow-y-auto"
                : "relative min-h-0 w-full flex-1"
              : "absolute inset-0",
          )}
        >
          {isMobileViewport && !prefersReducedMotion && (
            <>
              <div
                aria-hidden="true"
                className={clsx(
                  "pointer-events-none absolute inset-x-0 top-0 z-20 h-6 bg-linear-to-b to-transparent transition-colors duration-500",
                  useDarkChrome ? "from-[#0c1d35]" : "from-[#59b3ec]/80",
                )}
              />
              <div
                aria-hidden="true"
                className={clsx(
                  "pointer-events-none absolute inset-x-0 bottom-0 z-20 h-8 bg-linear-to-t to-transparent transition-colors duration-500",
                  useDarkChrome ? "from-[#0c1d35]" : "from-[#8ec9f4]/70",
                )}
              />
            </>
          )}

          <StarlightJourneyCanvas
            geometry={geometry}
            chapters={chapters}
            journeyProgress={journeyProgress}
            sparkHorizontalPosition={sparkHorizontalPosition}
            sparkVerticalPosition={sparkVerticalPosition}
            pointerNormalizedHorizontal={rawPointerNormalizedHorizontal}
            pointerNormalizedVertical={rawPointerNormalizedVertical}
            pointerStrength={smoothPointerStrength}
            cameraTranslateHorizontalPercent={smoothCameraTranslateHorizontal}
            cameraTranslateVerticalPercent={smoothCameraTranslateVertical}
            cameraScale={smoothCameraScale}
            mobilePanVerticalOffsetPixels={smoothMobilePanVerticalOffset}
            pointerParallaxHorizontalPixels={smoothPointerParallaxHorizontal}
            pointerParallaxVerticalPixels={smoothPointerParallaxVertical}
            isMobileViewport={isMobileViewport}
            isStageVisible={isStageVisible}
            prefersReducedMotion={Boolean(prefersReducedMotion)}
            onRendererStateChange={handleRendererStateChange}
            onCameraFrame={syncStageProjectionWithMetrics}
          />

          <svg
            ref={overlaySvgReference}
            viewBox={`0 0 ${geometry.canvasWidth} ${geometry.canvasHeight}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-10 block size-full"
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
                <feGaussianBlur stdDeviation={geometry.blurStandardDeviation} />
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
                  stopColor="#6cc8ff"
                />
                <stop
                  offset="54%"
                  stopColor="#f6cf78"
                />
                <stop
                  offset="100%"
                  stopColor="#fff7d6"
                />
              </linearGradient>

              {shouldRenderSvgInkLayers && !shouldShowFinale && (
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

              {geometry.roadSegments.map((segment, index) => {
                if (segment.kind !== "bridge") return null
                const bridgeMaskIdentifier = `bridge-mask-${uniqueIdentifier}-${geometry.isMobileLayout ? "mobile" : "desktop"}-${index}`
                return (
                  <mask
                    key={bridgeMaskIdentifier}
                    id={bridgeMaskIdentifier}
                  >
                    <path
                      ref={(element) => {
                        bridgeMaskPathReferences.current[index] = element
                      }}
                      d={segment.pathData}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                      strokeDasharray="1 2"
                      strokeDashoffset={1}
                    />
                  </mask>
                )
              })}
            </defs>

            {shouldRenderSvgInkLayers && shouldShowFinale && (
              <image
                href={geometry.originalImageHref}
                width={geometry.canvasWidth}
                height={geometry.canvasHeight}
              />
            )}

            {shouldRenderSvgInkLayers && !shouldShowFinale && (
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
              ref={roadPathReference}
              d={geometry.roadPathData}
              fill="none"
              stroke="transparent"
              strokeWidth={1}
            />

            <motion.g
              style={{
                opacity: prefersReducedMotion ? 0 : trailOverlayOpacity,
              }}
            >
              {geometry.roadSegments.map((segment, index) => {
                const segmentKey = `${geometry.isMobileLayout ? "mobile" : "desktop"}-${segment.kind}-${index}`
                if (segment.kind === "bridge") {
                  const bridgeMaskIdentifier = `bridge-mask-${uniqueIdentifier}-${geometry.isMobileLayout ? "mobile" : "desktop"}-${index}`
                  return (
                    <g key={segmentKey}>
                      <path
                        d={segment.pathData}
                        fill="none"
                        stroke="rgba(154, 199, 245, 0.14)"
                        strokeWidth={1.6}
                        strokeDasharray="4 12"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        ref={(element) => {
                          bridgeVisiblePathReferences.current[index] = element
                        }}
                        d={segment.pathData}
                        fill="none"
                        stroke="#b8dcff"
                        strokeWidth={2.2}
                        strokeDasharray="4 10"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        mask={`url(#${bridgeMaskIdentifier})`}
                        style={{ opacity: 0 }}
                      />
                    </g>
                  )
                }

                return (
                  <g key={segmentKey}>
                    <path
                      d={segment.pathData}
                      fill="none"
                      stroke="rgba(154, 199, 245, 0.2)"
                      strokeWidth={geometry.roadCoreWidth}
                      strokeDasharray="6 10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      ref={(element) => {
                        drawnGlowPathReferences.current[index] = element
                      }}
                      d={segment.pathData}
                      fill="none"
                      stroke={`url(#${trailGradientIdentifier})`}
                      strokeWidth={geometry.roadTrailWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter={`url(#${trailGlowFilterIdentifier})`}
                      pathLength={1}
                      strokeDasharray="1 2"
                      strokeDashoffset={1}
                      style={{ opacity: 0 }}
                    />
                    <path
                      ref={(element) => {
                        drawnCorePathReferences.current[index] = element
                      }}
                      d={segment.pathData}
                      fill="none"
                      stroke="#fffdf4"
                      strokeWidth={geometry.roadCoreWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                      strokeDasharray="1 2"
                      strokeDashoffset={1}
                      style={{ opacity: 0 }}
                    />
                  </g>
                )
              })}

              <motion.g
                style={{
                  opacity: sparkOpacity,
                  pointerEvents: "none",
                }}
              >
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 2.4}
                  fill="#6cc8ff"
                  opacity={0.28}
                />
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 1.4}
                  fill="#f6cf78"
                  opacity={0.58}
                />
                <motion.circle
                  cx={sparkHorizontalPosition}
                  cy={sparkVerticalPosition}
                  r={geometry.beaconRadius * 0.72}
                  fill="#fffdf4"
                  stroke="#6cc8ff"
                  strokeWidth={2}
                />
              </motion.g>
            </motion.g>
          </svg>

          <div className="pointer-events-none absolute inset-0 z-20">
            {chapters.map((chapter, chapterIndex) => {
              const lightingState = getLightingState(
                chapterIndex,
                activeChapterIndex,
                shouldShowFinale,
              )
              const isActiveBeacon =
                lightingState === "active"
                || (lightingState === "finale"
                  && chapterIndex === activeChapterIndex)

              return (
                <button
                  key={chapter.identifier}
                  ref={(element) => {
                    beaconButtonReferences.current[chapterIndex] = element
                  }}
                  type="button"
                  onClick={() => selectChapter(chapterIndex)}
                  aria-label={`Jump to ${chapter.periodLabel}: ${chapter.title}`}
                  aria-pressed={chapterIndex === activeChapterIndex}
                  className={clsx(
                    "no-bounce group pointer-events-auto absolute top-0 left-0 flex size-8 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                    useDarkChrome
                      ? "focus-visible:ring-[#f6cf78] focus-visible:ring-offset-[#0c1d35]"
                      : "focus-visible:ring-[#d94b2b] focus-visible:ring-offset-[#cbe2f1]",
                  )}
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
          </div>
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
