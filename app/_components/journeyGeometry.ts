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

export type RoadSegmentKind = "drawn" | "bridge"

export type RoadPathSegment = {
  kind: RoadSegmentKind
  pathData: string
}

export type StageCameraMetrics = {
  centerHorizontalPixels: number
  centerVerticalPixels: number
  scaledWidthPixels: number
  scaledHeightPixels: number
  fitWidthPixels: number
  fitHeightPixels: number
}

export type StageCameraInput = {
  stageWidthPixels: number
  stageHeightPixels: number
  artworkWidth: number
  artworkHeight: number
  zoom: number
  horizontalShiftPercent: number
  verticalShiftPercent: number
  mobilePanVerticalOffsetPixels: number
  pointerParallaxHorizontalPixels: number
  pointerParallaxVerticalPixels: number
  isMobileViewport: boolean
}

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
  signedDistanceFieldImageHref: string
  originalImageHref: string
  isMobileLayout: boolean
  canvasWidth: number
  canvasHeight: number
  blurStandardDeviation: number
  roadSegments: RoadPathSegment[]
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

function joinRoadSegmentPathData(segments: RoadPathSegment[]): string {
  return segments
    .map((segment, index) => {
      if (index === 0) return segment.pathData
      return segment.pathData.replace(
        /^M\s+-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?\s+/,
        "",
      )
    })
    .join(" ")
}

const DESKTOP_ROAD_SEGMENTS: RoadPathSegment[] = [
  {
    kind: "drawn",
    pathData:
      "M 110 434 C 86 452 110 470 152 484 C 206 500 278 494 348 487 C 394 482 402 504 428 516 C 464 530 524 524 558 508 C 580 496 580 476 558 468 C 536 458 530 434 534 406 C 536 388 546 374 556 362",
  },
  {
    kind: "bridge",
    pathData: "M 556 362 C 544 336 538 308 540 278 C 541 264 552 252 572 246",
  },
  {
    kind: "drawn",
    pathData:
      "M 572 246 C 540 256 546 274 596 280 C 655 288 715 270 766 274 C 796 276 818 296 850 304 C 894 314 926 318 952 340",
  },
  {
    kind: "bridge",
    pathData:
      "M 952 340 C 958 312 964 290 990 288 C 1020 286 1046 294 1058 316 C 1070 338 1080 346 1098 345",
  },
  {
    kind: "drawn",
    pathData:
      "M 1098 345 C 1080 338 1078 314 1110 300 C 1152 282 1236 288 1302 282 C 1348 278 1384 268 1380 250 C 1378 242 1372 238 1364 236",
  },
  {
    kind: "bridge",
    pathData:
      "M 1364 236 C 1384 268 1408 308 1465 309 C 1530 310 1618 298 1648 334 C 1666 356 1664 406 1630 416",
  },
  {
    kind: "drawn",
    pathData:
      "M 1630 416 C 1580 414 1528 418 1494 440 C 1474 452 1482 470 1498 480 C 1512 490 1498 510 1464 528 C 1428 548 1388 554 1366 556",
  },
  {
    kind: "bridge",
    pathData:
      "M 1366 556 C 1388 532 1384 494 1338 494 C 1235 494 1115 492 1044 496 C 1018 498 1004 526 962 534 C 895 544 770 538 660 536 C 565 534 495 516 420 516 C 340 516 270 516 238 534 C 228 540 222 548 220 558",
  },
  {
    kind: "bridge",
    pathData:
      "M 220 558 C 242 528 310 524 415 524 C 520 524 620 546 725 546 C 756 546 780 546 788 558 C 794 568 792 598 792 646 C 792 718 790 802 790 868 C 790 886 796 894 812 900",
  },
  {
    kind: "drawn",
    pathData:
      "M 812 900 C 848 922 912 928 985 925 C 1075 922 1175 936 1260 926",
  },
  {
    kind: "drawn",
    pathData:
      "M 1260 926 C 1318 906 1352 864 1368 824 C 1374 808 1378 796 1380 786",
  },
  {
    kind: "bridge",
    pathData:
      "M 1380 786 C 1412 778 1424 736 1460 726 C 1495 718 1538 724 1575 742",
  },
]

const MOBILE_ROAD_SEGMENTS: RoadPathSegment[] = [
  {
    kind: "drawn",
    pathData:
      "M 118 478 C 156 502 226 512 316 524 C 398 534 474 540 524 520 C 554 508 552 484 524 468 C 494 450 488 424 508 396 C 526 370 538 344 542 308",
  },
  {
    kind: "bridge",
    pathData: "M 542 308 C 542 288 548 272 560 278",
  },
  {
    kind: "drawn",
    pathData:
      "M 560 278 C 594 306 668 318 745 330 C 824 344 894 372 908 406 C 916 426 898 446 858 456",
  },
  {
    kind: "bridge",
    pathData:
      "M 858 456 C 906 462 926 478 926 524 C 926 594 928 678 924 742 C 922 772 890 778 835 776 C 755 774 670 776 622 762 C 602 756 598 732 582 728",
  },
  {
    kind: "drawn",
    pathData:
      "M 582 728 C 534 740 470 752 410 768 C 354 782 322 802 330 818 C 340 832 378 836 426 836",
  },
  {
    kind: "bridge",
    pathData:
      "M 426 836 C 468 874 522 906 588 906 C 655 906 720 874 800 868 C 858 864 895 864 910 866",
  },
  {
    kind: "drawn",
    pathData:
      "M 910 866 C 884 880 822 894 768 908 C 728 918 728 940 758 962 C 780 980 764 1006 714 1018 C 674 1028 636 1030 606 1028",
  },
  {
    kind: "bridge",
    pathData:
      "M 606 1028 C 578 1044 520 1046 440 1046 C 365 1046 290 1040 252 1052 C 232 1058 220 1070 216 1084",
  },
  {
    kind: "bridge",
    pathData:
      "M 216 1084 C 248 1056 315 1052 415 1052 C 535 1052 660 1042 775 1048 C 865 1052 916 1074 922 1138 C 928 1198 926 1255 908 1280 C 896 1296 882 1298 866 1300",
  },
  {
    kind: "drawn",
    pathData:
      "M 866 1300 C 858 1322 818 1338 758 1352 C 712 1362 690 1372 694 1390 C 698 1408 674 1422 642 1432 C 618 1440 612 1464 628 1484",
  },
  {
    kind: "bridge",
    pathData:
      "M 628 1484 C 638 1502 644 1528 634 1546 C 626 1560 618 1566 604 1572",
  },
  {
    kind: "drawn",
    pathData: "M 604 1572 C 584 1582 560 1588 534 1594",
  },
]

export const DESKTOP_GEOMETRY: ViewportGeometry = {
  imageHref: "/journey/doodle-ink-desktop.webp",
  signedDistanceFieldImageHref: "/journey/doodle-sdf-desktop.webp",
  originalImageHref: "/bg.webp",
  isMobileLayout: false,
  canvasWidth: 1672,
  canvasHeight: 941,
  blurStandardDeviation: 56,
  roadSegments: DESKTOP_ROAD_SEGMENTS,
  roadPathData: joinRoadSegmentPathData(DESKTOP_ROAD_SEGMENTS),
  roadTrailWidth: 8,
  roadCoreWidth: 2.2,
  beaconRadius: 10,
  entryCamera: {
    focusHorizontal: 0.25,
    focusVertical: 0.3,
    zoom: 1.48,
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
      roadProgress: 0.12,
      beacon: { horizontalPosition: 222, verticalPosition: 56 },
      sweepOrigin: { horizontal: 0.072, vertical: 0.228 },
      romanNumeral: "I",
      camera: {
        focusHorizontal: 0.25,
        focusVertical: 0.3,
        zoom: 1.56,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
      roadProgress: 0.223,
      beacon: { horizontalPosition: 730, verticalPosition: 66 },
      sweepOrigin: { horizontal: 0.329, vertical: 0.287 },
      romanNumeral: "II",
      camera: {
        focusHorizontal: 0.47,
        focusVertical: 0.34,
        zoom: 1.58,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
      roadProgress: 0.462,
      beacon: { horizontalPosition: 1152, verticalPosition: 60 },
      sweepOrigin: { horizontal: 0.592, vertical: 0.34 },
      romanNumeral: "III",
      camera: {
        focusHorizontal: 0.75,
        focusVertical: 0.34,
        zoom: 1.5,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
      roadProgress: 0.681,
      beacon: { horizontalPosition: 224, verticalPosition: 548 },
      sweepOrigin: { horizontal: 0.114, vertical: 0.608 },
      romanNumeral: "IV",
      camera: {
        focusHorizontal: 0.28,
        focusVertical: 0.72,
        zoom: 1.54,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
      roadProgress: 0.961,
      beacon: { horizontalPosition: 1018, verticalPosition: 598 },
      sweepOrigin: { horizontal: 0.526, vertical: 0.824 },
      romanNumeral: "V",
      camera: {
        focusHorizontal: 0.73,
        focusVertical: 0.74,
        zoom: 1.52,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
  signedDistanceFieldImageHref: "/journey/doodle-sdf-mobile.webp",
  originalImageHref: "/bg-mobile.webp",
  isMobileLayout: true,
  canvasWidth: 941,
  canvasHeight: 1672,
  blurStandardDeviation: 44,
  roadSegments: MOBILE_ROAD_SEGMENTS,
  roadPathData: joinRoadSegmentPathData(MOBILE_ROAD_SEGMENTS),
  roadTrailWidth: 8,
  roadCoreWidth: 2.0,
  beaconRadius: 9,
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
      roadProgress: 0.132,
      beacon: { horizontalPosition: 205, verticalPosition: 52 },
      sweepOrigin: { horizontal: 0.122, vertical: 0.132 },
      romanNumeral: "I",
      camera: {
        focusHorizontal: 0.34,
        focusVertical: 0.5,
        zoom: 1.0,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
      roadProgress: 0.231,
      beacon: { horizontalPosition: 745, verticalPosition: 106 },
      sweepOrigin: { horizontal: 0.56, vertical: 0.17 },
      romanNumeral: "II",
      camera: {
        focusHorizontal: 0.66,
        focusVertical: 0.5,
        zoom: 1.0,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
      roadProgress: 0.629,
      beacon: { horizontalPosition: 218, verticalPosition: 558 },
      sweepOrigin: { horizontal: 0.25, vertical: 0.36 },
      romanNumeral: "III",
      camera: {
        focusHorizontal: 0.5,
        focusVertical: 0.5,
        zoom: 1.0,
        rotateAroundXDegrees: 0,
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
      roadProgress: 0.709,
      beacon: { horizontalPosition: 215, verticalPosition: 1060 },
      sweepOrigin: { horizontal: 0.19, vertical: 0.69 },
      romanNumeral: "IV",
      camera: {
        focusHorizontal: 0.34,
        focusVertical: 0.5,
        zoom: 1.0,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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
      roadProgress: 0.965,
      beacon: { horizontalPosition: 785, verticalPosition: 1105 },
      sweepOrigin: { horizontal: 0.72, vertical: 0.84 },
      romanNumeral: "V",
      camera: {
        focusHorizontal: 0.66,
        focusVertical: 0.5,
        zoom: 1.0,
        rotateAroundXDegrees: 0,
        rotateAroundYDegrees: 0,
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

export function computeStageCameraMetrics(
  input: StageCameraInput,
): StageCameraMetrics {
  const safeStageWidth = Math.max(input.stageWidthPixels, 1)
  const safeStageHeight = Math.max(input.stageHeightPixels, 1)
  const safeArtworkWidth = Math.max(input.artworkWidth, 1)
  const safeArtworkHeight = Math.max(input.artworkHeight, 1)

  if (input.isMobileViewport) {
    const fitWidthPixels = Math.min(safeStageWidth, 448)
    const fitHeightPixels =
      fitWidthPixels * (safeArtworkHeight / safeArtworkWidth)
    return {
      centerHorizontalPixels: safeStageWidth * 0.5,
      centerVerticalPixels:
        fitHeightPixels * 0.5 + input.mobilePanVerticalOffsetPixels,
      scaledWidthPixels: fitWidthPixels * input.zoom,
      scaledHeightPixels: fitHeightPixels * input.zoom,
      fitWidthPixels,
      fitHeightPixels,
    }
  }

  const containScale = Math.min(
    safeStageWidth / safeArtworkWidth,
    safeStageHeight / safeArtworkHeight,
  )
  const fitWidthPixels = safeArtworkWidth * containScale
  const fitHeightPixels = safeArtworkHeight * containScale
  const scaledWidthPixels = fitWidthPixels * input.zoom
  const scaledHeightPixels = fitHeightPixels * input.zoom

  return {
    centerHorizontalPixels:
      safeStageWidth * 0.5
      + (input.horizontalShiftPercent / 100) * fitWidthPixels
      + input.pointerParallaxHorizontalPixels,
    centerVerticalPixels:
      safeStageHeight * 0.5
      + (input.verticalShiftPercent / 100) * fitHeightPixels
      + input.pointerParallaxVerticalPixels,
    scaledWidthPixels,
    scaledHeightPixels,
    fitWidthPixels,
    fitHeightPixels,
  }
}

export function computeSvgViewBox(
  metrics: StageCameraMetrics,
  stageWidthPixels: number,
  stageHeightPixels: number,
  artworkWidth: number,
  artworkHeight: number,
): string {
  const safeScaledWidth = Math.max(metrics.scaledWidthPixels, 1)
  const safeScaledHeight = Math.max(metrics.scaledHeightPixels, 1)
  const left =
    (0.5 - metrics.centerHorizontalPixels / safeScaledWidth) * artworkWidth
  const top =
    (0.5 - metrics.centerVerticalPixels / safeScaledHeight) * artworkHeight
  const width = (stageWidthPixels / safeScaledWidth) * artworkWidth
  const height = (stageHeightPixels / safeScaledHeight) * artworkHeight
  return `${left.toFixed(2)} ${top.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)}`
}

export function projectArtworkPointToStage(
  artworkHorizontal: number,
  artworkVertical: number,
  metrics: StageCameraMetrics,
  artworkWidth: number,
  artworkHeight: number,
): { horizontalPixels: number; verticalPixels: number } {
  const normalizedHorizontal = artworkHorizontal / Math.max(artworkWidth, 1)
  const normalizedVertical = artworkVertical / Math.max(artworkHeight, 1)
  return {
    horizontalPixels:
      metrics.centerHorizontalPixels
      + (normalizedHorizontal - 0.5) * metrics.scaledWidthPixels,
    verticalPixels:
      metrics.centerVerticalPixels
      + (normalizedVertical - 0.5) * metrics.scaledHeightPixels,
  }
}

export function projectStagePointToArtworkNormalized(
  stageHorizontalPixels: number,
  stageVerticalPixels: number,
  metrics: StageCameraMetrics,
): NormalizedPoint {
  return {
    horizontal:
      0.5
      + (stageHorizontalPixels - metrics.centerHorizontalPixels)
        / Math.max(metrics.scaledWidthPixels, 1),
    vertical:
      0.5
      + (stageVerticalPixels - metrics.centerVerticalPixels)
        / Math.max(metrics.scaledHeightPixels, 1),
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
  if (clampedProgress < 0.91) {
    return 1
  }
  return 1 - smoothStep(0.91, 0.975, clampedProgress)
}

export function getTrailOverlayOpacityForProgress(progress: number): number {
  return smoothStep(0.18, 0.86, getTwilightIntensityForProgress(progress))
}

export function getFinaleSurgeForProgress(progress: number): number {
  const clampedProgress = clampValue(progress, 0, 1)
  if (clampedProgress < 0.895 || clampedProgress > 0.97) {
    return 0
  }
  const rise = smoothStep(0.895, 0.925, clampedProgress)
  const fall = 1 - smoothStep(0.928, 0.97, clampedProgress)
  return Math.min(rise, fall)
}

export function getChapterShaderStatesForProgress(
  progress: number,
  chapters: DoodleJourneyChapter[],
): ChapterShaderState[] {
  const clampedProgress = clampValue(progress, 0, 1)
  const finaleSurge = getFinaleSurgeForProgress(clampedProgress)
  const finaleLift = smoothStep(0.895, 0.93, clampedProgress)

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

    if (
      chapterIndex !== 0
      && clampedProgress < startThreshold - 0.025
      && finaleLift <= 0.001
    ) {
      return { heat: 0, revealProgress: 0 }
    }

    let revealProgress = 0
    let heat = 0

    if (chapterIndex === 0 && clampedProgress <= targetProgress) {
      const openingRatio = smoothStep(
        0,
        Math.max(targetProgress, 0.001),
        clampedProgress,
      )
      revealProgress = interpolateValue(0.55, 1, openingRatio)
      heat = interpolateValue(0.78, 1, openingRatio)
    } else if (clampedProgress >= startThreshold - 0.025) {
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
