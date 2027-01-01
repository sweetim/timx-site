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

export type MaskEllipseGeometry = {
  horizontalCenter: number
  verticalCenter: number
  horizontalRadius: number
  verticalRadius: number
}

export type BeaconCoordinates = {
  horizontalPosition: number
  verticalPosition: number
}

export type NormalizedPoint = {
  horizontal: number
  vertical: number
}

export type CaptionPlacement = "bottom-left" | "bottom-right"

export type CameraKeyframe = {
  focusHorizontal: number
  focusVertical: number
  zoom: number
  rotateAroundXDegrees: number
  rotateAroundYDegrees: number
}

export type CameraPose = CameraKeyframe

export type ChapterLayoutGeometry = {
  roadProgress: number
  beacon: BeaconCoordinates
  sweepOrigin: NormalizedPoint
  maskEllipses: MaskEllipseGeometry[]
  captionPlacement: CaptionPlacement
  camera: CameraKeyframe
  romanNumeral: string
}

export type ViewportGeometry = {
  imageHref: string
  canvasWidth: number
  canvasHeight: number
  blurStandardDeviation: number
  roadPathData: string
  roadTrailWidth: number
  roadCoreWidth: number
  beaconRadius: number
  entryCamera: CameraKeyframe
  finaleCamera: CameraKeyframe
  chapters: Record<DoodleJourneyChapterIdentifier, ChapterLayoutGeometry>
}

export type LightingState = "finale" | "active" | "visited" | "upcoming"

export type ChapterShaderState = {
  heat: number
  revealProgress: number
}

export const CHAPTER_PROGRESS_THRESHOLDS = [0, 0.19, 0.37, 0.56, 0.74] as const
export const CHAPTER_TARGET_PROGRESS = [0.11, 0.28, 0.47, 0.65, 0.82] as const
export const FINALE_PROGRESS_THRESHOLD = 0.9

export const SHORT_PERIOD_LABELS: Record<
  DoodleJourneyChapterIdentifier,
  string
> = {
  foundations: "'08",
  "embedded-mobility": "'12",
  "robotics-scale": "'17",
  "indie-experiments": "'24",
  "enterprise-genai": "'25",
}

export const MOBILE_CHAPTER_PAN_RATIOS: Record<
  DoodleJourneyChapterIdentifier,
  number
> = {
  foundations: 0.0,
  "embedded-mobility": 0.08,
  "robotics-scale": 0.48,
  "indie-experiments": 0.9,
  "enterprise-genai": 1.0,
}

export const DESKTOP_GEOMETRY: ViewportGeometry = {
  imageHref: "/journey/doodle-ink-desktop.webp",
  canvasWidth: 1672,
  canvasHeight: 941,
  blurStandardDeviation: 56,
  roadPathData:
    "M 120 215 C 185 210 250 225 268 258 C 282 285 110 385 110 452 C 110 508 320 518 475 505 C 555 498 572 458 538 418 C 508 382 522 280 578 262 C 662 235 765 280 935 325 C 1030 350 1070 308 1145 310 C 1255 314 1375 292 1470 312 C 1548 328 1558 432 1495 492 C 1410 562 1130 538 840 538 C 570 538 320 538 190 572 C 125 590 215 735 365 765 C 510 795 620 825 735 825 C 835 825 890 770 985 775 C 1095 782 1170 895 1280 892 C 1365 890 1370 805 1445 778 C 1495 760 1530 740 1552 708",
  roadTrailWidth: 10,
  roadCoreWidth: 2.4,
  beaconRadius: 11,
  entryCamera: {
    focusHorizontal: 0.5,
    focusVertical: 0.5,
    zoom: 1.04,
    rotateAroundXDegrees: 1.2,
    rotateAroundYDegrees: 0,
  },
  finaleCamera: {
    focusHorizontal: 0.5,
    focusVertical: 0.5,
    zoom: 1.0,
    rotateAroundXDegrees: 0,
    rotateAroundYDegrees: 0,
  },
  chapters: {
    foundations: {
      roadProgress: 0.15,
      beacon: { horizontalPosition: 222, verticalPosition: 56 },
      sweepOrigin: { horizontal: 0.072, vertical: 0.228 },
      romanNumeral: "I",
      camera: {
        focusHorizontal: 0.25,
        focusVertical: 0.3,
        zoom: 1.56,
        rotateAroundXDegrees: 2.6,
        rotateAroundYDegrees: -2.8,
      },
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
      sweepOrigin: { horizontal: 0.329, vertical: 0.287 },
      romanNumeral: "II",
      camera: {
        focusHorizontal: 0.47,
        focusVertical: 0.34,
        zoom: 1.58,
        rotateAroundXDegrees: 2.2,
        rotateAroundYDegrees: 0.4,
      },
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
      sweepOrigin: { horizontal: 0.592, vertical: 0.34 },
      romanNumeral: "III",
      camera: {
        focusHorizontal: 0.75,
        focusVertical: 0.34,
        zoom: 1.5,
        rotateAroundXDegrees: 3.0,
        rotateAroundYDegrees: 2.8,
      },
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
      sweepOrigin: { horizontal: 0.114, vertical: 0.608 },
      romanNumeral: "IV",
      camera: {
        focusHorizontal: 0.28,
        focusVertical: 0.72,
        zoom: 1.54,
        rotateAroundXDegrees: -2.0,
        rotateAroundYDegrees: -2.6,
      },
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
      sweepOrigin: { horizontal: 0.526, vertical: 0.824 },
      romanNumeral: "V",
      camera: {
        focusHorizontal: 0.73,
        focusVertical: 0.74,
        zoom: 1.52,
        rotateAroundXDegrees: -1.8,
        rotateAroundYDegrees: 2.6,
      },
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

export const MOBILE_GEOMETRY: ViewportGeometry = {
  imageHref: "/journey/doodle-ink-mobile.webp",
  canvasWidth: 941,
  canvasHeight: 1672,
  blurStandardDeviation: 44,
  roadPathData:
    "M 115 220 C 195 225 220 260 265 260 C 200 340 95 425 125 480 C 185 520 350 520 455 515 C 540 510 580 475 545 430 C 515 385 540 295 645 285 C 765 275 885 335 880 415 C 875 495 755 535 660 555 C 540 580 440 735 355 775 C 290 805 425 835 585 860 C 720 882 805 925 775 995 C 745 1060 565 1055 430 1065 C 295 1075 185 1095 180 1150 C 175 1235 315 1355 425 1385 C 320 1445 160 1495 170 1550 C 185 1605 340 1605 465 1590 C 575 1575 635 1515 685 1410 C 725 1330 795 1445 845 1510",
  roadTrailWidth: 9,
  roadCoreWidth: 2.2,
  beaconRadius: 10,
  entryCamera: {
    focusHorizontal: 0.5,
    focusVertical: 0.5,
    zoom: 1.0,
    rotateAroundXDegrees: 0,
    rotateAroundYDegrees: 0,
  },
  finaleCamera: {
    focusHorizontal: 0.5,
    focusVertical: 0.5,
    zoom: 1.0,
    rotateAroundXDegrees: 0,
    rotateAroundYDegrees: 0,
  },
  chapters: {
    foundations: {
      roadProgress: 0.16,
      beacon: { horizontalPosition: 205, verticalPosition: 52 },
      sweepOrigin: { horizontal: 0.122, vertical: 0.132 },
      romanNumeral: "I",
      camera: {
        focusHorizontal: 0.34,
        focusVertical: 0.5,
        zoom: 1.08,
        rotateAroundXDegrees: 1.0,
        rotateAroundYDegrees: -1.0,
      },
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
      sweepOrigin: { horizontal: 0.56, vertical: 0.17 },
      romanNumeral: "II",
      camera: {
        focusHorizontal: 0.66,
        focusVertical: 0.5,
        zoom: 1.08,
        rotateAroundXDegrees: 1.0,
        rotateAroundYDegrees: 1.0,
      },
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
      sweepOrigin: { horizontal: 0.25, vertical: 0.36 },
      romanNumeral: "III",
      camera: {
        focusHorizontal: 0.5,
        focusVertical: 0.5,
        zoom: 1.06,
        rotateAroundXDegrees: 0.8,
        rotateAroundYDegrees: 0,
      },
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
      sweepOrigin: { horizontal: 0.19, vertical: 0.69 },
      romanNumeral: "IV",
      camera: {
        focusHorizontal: 0.34,
        focusVertical: 0.5,
        zoom: 1.08,
        rotateAroundXDegrees: -0.8,
        rotateAroundYDegrees: -1.0,
      },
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
      sweepOrigin: { horizontal: 0.72, vertical: 0.84 },
      romanNumeral: "V",
      camera: {
        focusHorizontal: 0.66,
        focusVertical: 0.5,
        zoom: 1.08,
        rotateAroundXDegrees: -0.8,
        rotateAroundYDegrees: 1.0,
      },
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

export function clampValue(
  value: number,
  minimum: number,
  maximum: number,
): number {
  return Math.min(maximum, Math.max(minimum, value))
}

export function smoothStep(
  edgeStart: number,
  edgeEnd: number,
  value: number,
): number {
  const span = Math.max(edgeEnd - edgeStart, 0.0001)
  const normalized = clampValue((value - edgeStart) / span, 0, 1)
  return normalized * normalized * (3 - 2 * normalized)
}

function interpolateValue(
  startValue: number,
  endValue: number,
  ratio: number,
): number {
  return startValue + (endValue - startValue) * ratio
}

function interpolateCameraPose(
  startPose: CameraKeyframe,
  endPose: CameraKeyframe,
  ratio: number,
): CameraPose {
  const easedRatio = ratio * ratio * (3 - 2 * ratio)
  return {
    focusHorizontal: interpolateValue(
      startPose.focusHorizontal,
      endPose.focusHorizontal,
      easedRatio,
    ),
    focusVertical: interpolateValue(
      startPose.focusVertical,
      endPose.focusVertical,
      easedRatio,
    ),
    zoom: interpolateValue(startPose.zoom, endPose.zoom, easedRatio),
    rotateAroundXDegrees: interpolateValue(
      startPose.rotateAroundXDegrees,
      endPose.rotateAroundXDegrees,
      easedRatio,
    ),
    rotateAroundYDegrees: interpolateValue(
      startPose.rotateAroundYDegrees,
      endPose.rotateAroundYDegrees,
      easedRatio,
    ),
  }
}

export function getChapterIndexForProgress(
  progress: number,
  chapterCount: number,
): number {
  if (chapterCount <= 1) return 0
  let resolvedIndex = 0
  for (let index = 0; index < chapterCount; index += 1) {
    const threshold =
      CHAPTER_PROGRESS_THRESHOLDS[index] ?? index / Math.max(chapterCount, 1)
    if (progress >= threshold) {
      resolvedIndex = index
    }
  }
  return resolvedIndex
}

export function getTargetProgressForChapter(
  chapterIndex: number,
  chapterCount: number,
): number {
  const clampedIndex = clampValue(
    chapterIndex,
    0,
    Math.max(0, chapterCount - 1),
  )
  return (
    CHAPTER_TARGET_PROGRESS[clampedIndex]
    ?? (clampedIndex + 0.5) / Math.max(chapterCount, 1)
  )
}

export function getRoadProgressForJourneyProgress(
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
    const targetRoad =
      geometry.chapters[chapters[index].identifier].roadProgress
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

export function getMobilePanRatioForJourneyProgress(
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

export function getTwilightIntensityForProgress(progress: number): number {
  const clampedProgress = clampValue(progress, 0, 1)
  if (clampedProgress <= 0.065) {
    return smoothStep(0.005, 0.065, clampedProgress)
  }
  if (clampedProgress >= 0.93) {
    return 1 - smoothStep(0.93, 0.99, clampedProgress)
  }
  return 1
}

export function getFinaleSurgeForProgress(progress: number): number {
  const clampedProgress = clampValue(progress, 0, 1)
  if (clampedProgress < 0.89 || clampedProgress > 0.97) {
    return 0
  }
  const rise = smoothStep(0.89, 0.922, clampedProgress)
  const fall = 1 - smoothStep(0.925, 0.97, clampedProgress)
  return Math.min(rise, fall)
}

export function getChapterShaderStatesForProgress(
  progress: number,
  chapters: DoodleJourneyChapter[],
): ChapterShaderState[] {
  const clampedProgress = clampValue(progress, 0, 1)
  const finaleSurge = getFinaleSurgeForProgress(clampedProgress)
  const finaleLift = smoothStep(0.89, 0.925, clampedProgress)

  return chapters.map((_chapter, chapterIndex) => {
    const startThreshold =
      CHAPTER_PROGRESS_THRESHOLDS[chapterIndex]
      ?? chapterIndex / Math.max(chapters.length, 1)
    const nextThreshold =
      CHAPTER_PROGRESS_THRESHOLDS[chapterIndex + 1] ?? FINALE_PROGRESS_THRESHOLD
    const targetProgress = getTargetProgressForChapter(
      chapterIndex,
      chapters.length,
    )

    if (clampedProgress < startThreshold - 0.025 && finaleLift <= 0.001) {
      return { heat: 0, revealProgress: 0 }
    }

    let revealProgress = 0
    let heat = 0

    if (clampedProgress >= startThreshold - 0.025) {
      const revealSpan = Math.max(
        targetProgress - (startThreshold - 0.025),
        0.08,
      )
      const rawReveal = clampValue(
        (clampedProgress - (startThreshold - 0.025)) / revealSpan,
        0,
        1,
      )
      revealProgress = interpolateValue(0.15, 1, smoothStep(0, 1, rawReveal))

      if (clampedProgress <= nextThreshold) {
        const ignition = smoothStep(
          startThreshold - 0.025,
          startThreshold + 0.055,
          clampedProgress,
        )
        heat = interpolateValue(0.28, 1, ignition)
      } else {
        const coolingRatio = smoothStep(
          nextThreshold,
          nextThreshold + 0.09,
          clampedProgress,
        )
        heat = interpolateValue(1, 0.38, coolingRatio)
        revealProgress = 1
      }
    }

    if (finaleLift > 0) {
      revealProgress = Math.max(revealProgress, finaleLift)
      heat = Math.max(heat, 0.38 + 0.62 * finaleSurge)
    }

    return {
      heat: clampValue(heat, 0, 1),
      revealProgress: clampValue(revealProgress, 0, 1),
    }
  })
}

export function getCameraPoseForProgress(
  progress: number,
  chapters: DoodleJourneyChapter[],
  geometry: ViewportGeometry,
): CameraPose {
  const clampedProgress = clampValue(progress, 0, 1)
  if (chapters.length === 0) return geometry.finaleCamera

  const stops: Array<{ progress: number; pose: CameraKeyframe }> = [
    { progress: 0, pose: geometry.entryCamera },
    ...chapters.map((chapter, chapterIndex) => ({
      progress: getTargetProgressForChapter(chapterIndex, chapters.length),
      pose: geometry.chapters[chapter.identifier].camera,
    })),
    { progress: 0.945, pose: geometry.finaleCamera },
    { progress: 1, pose: geometry.finaleCamera },
  ]

  for (let index = 0; index < stops.length - 1; index += 1) {
    const startStop = stops[index]
    const endStop = stops[index + 1]
    if (clampedProgress <= endStop.progress) {
      const span = Math.max(endStop.progress - startStop.progress, 0.0001)
      const localRatio = clampValue(
        (clampedProgress - startStop.progress) / span,
        0,
        1,
      )
      return interpolateCameraPose(startStop.pose, endStop.pose, localRatio)
    }
  }

  return geometry.finaleCamera
}

export function getCameraTranslationPercentages(pose: CameraPose): {
  horizontalPercent: number
  verticalPercent: number
} {
  const maximumSafeShiftFraction = Math.max((pose.zoom - 1) / 2, 0) * 0.96
  const desiredHorizontalShift = (0.5 - pose.focusHorizontal) * pose.zoom
  const desiredVerticalShift = (0.5 - pose.focusVertical) * pose.zoom
  return {
    horizontalPercent:
      clampValue(
        desiredHorizontalShift,
        -maximumSafeShiftFraction,
        maximumSafeShiftFraction,
      ) * 100,
    verticalPercent:
      clampValue(
        desiredVerticalShift,
        -maximumSafeShiftFraction,
        maximumSafeShiftFraction,
      ) * 100,
  }
}

type DirectorCutSegment = {
  elapsedStart: number
  elapsedEnd: number
  progressStart: number
  progressEnd: number
  easingMode: "ease-in-out" | "linear-dwell" | "ease-out"
}

const DIRECTOR_CUT_SEGMENTS: DirectorCutSegment[] = [
  {
    elapsedStart: 0.0,
    elapsedEnd: 0.075,
    progressStart: 0.0,
    progressEnd: 0.095,
    easingMode: "ease-in-out",
  },
  {
    elapsedStart: 0.075,
    elapsedEnd: 0.165,
    progressStart: 0.095,
    progressEnd: 0.125,
    easingMode: "linear-dwell",
  },
  {
    elapsedStart: 0.165,
    elapsedEnd: 0.24,
    progressStart: 0.125,
    progressEnd: 0.265,
    easingMode: "ease-in-out",
  },
  {
    elapsedStart: 0.24,
    elapsedEnd: 0.33,
    progressStart: 0.265,
    progressEnd: 0.295,
    easingMode: "linear-dwell",
  },
  {
    elapsedStart: 0.33,
    elapsedEnd: 0.41,
    progressStart: 0.295,
    progressEnd: 0.455,
    easingMode: "ease-in-out",
  },
  {
    elapsedStart: 0.41,
    elapsedEnd: 0.5,
    progressStart: 0.455,
    progressEnd: 0.485,
    easingMode: "linear-dwell",
  },
  {
    elapsedStart: 0.5,
    elapsedEnd: 0.58,
    progressStart: 0.485,
    progressEnd: 0.635,
    easingMode: "ease-in-out",
  },
  {
    elapsedStart: 0.58,
    elapsedEnd: 0.67,
    progressStart: 0.635,
    progressEnd: 0.665,
    easingMode: "linear-dwell",
  },
  {
    elapsedStart: 0.67,
    elapsedEnd: 0.745,
    progressStart: 0.665,
    progressEnd: 0.805,
    easingMode: "ease-in-out",
  },
  {
    elapsedStart: 0.745,
    elapsedEnd: 0.835,
    progressStart: 0.805,
    progressEnd: 0.835,
    easingMode: "linear-dwell",
  },
  {
    elapsedStart: 0.835,
    elapsedEnd: 1.0,
    progressStart: 0.835,
    progressEnd: 1.0,
    easingMode: "ease-out",
  },
]

export function getDirectorCutProgressForElapsedRatio(
  elapsedRatio: number,
): number {
  const clampedElapsed = clampValue(elapsedRatio, 0, 1)
  for (const segment of DIRECTOR_CUT_SEGMENTS) {
    if (clampedElapsed <= segment.elapsedEnd) {
      const span = Math.max(segment.elapsedEnd - segment.elapsedStart, 0.0001)
      const localRatio = (clampedElapsed - segment.elapsedStart) / span
      const easedRatio = match(segment.easingMode)
        .with("linear-dwell", () => localRatio)
        .with("ease-out", () => 1 - (1 - localRatio) * (1 - localRatio))
        .with(
          "ease-in-out",
          () => localRatio * localRatio * (3 - 2 * localRatio),
        )
        .exhaustive()
      return interpolateValue(
        segment.progressStart,
        segment.progressEnd,
        easedRatio,
      )
    }
  }
  return 1
}

export function getDirectorCutElapsedRatioForProgress(
  targetProgress: number,
): number {
  const clampedProgress = clampValue(targetProgress, 0, 1)
  for (const segment of DIRECTOR_CUT_SEGMENTS) {
    if (clampedProgress <= segment.progressEnd) {
      const span = Math.max(segment.progressEnd - segment.progressStart, 0.0001)
      const linearFraction = clampValue(
        (clampedProgress - segment.progressStart) / span,
        0,
        1,
      )
      return interpolateValue(
        segment.elapsedStart,
        segment.elapsedEnd,
        linearFraction,
      )
    }
  }
  return 1
}
