"use client"

import clsx from "clsx"
import { useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { match } from "ts-pattern"

export type CoastalContoursBackgroundProps = {
  className?: string
  staticTimeSeconds?: number
}

type CoastalRendererState = "webgl2" | "fallback"

type UniformLocations = {
  canvasPixelSize: WebGLUniformLocation | null
  stageSize: WebGLUniformLocation | null
  elapsedSeconds: WebGLUniformLocation | null
  scrollOffsetPixels: WebGLUniformLocation | null
  pointerPositionCss: WebGLUniformLocation | null
  pointerStrength: WebGLUniformLocation | null
  obstacleCount: WebGLUniformLocation | null
  obstacleBounds: WebGLUniformLocation | null
  obstacleRadii: WebGLUniformLocation | null
}

type PointerState = {
  targetHorizontal: number
  targetVertical: number
  currentHorizontal: number
  currentVertical: number
  isActive: boolean
  strength: number
}

const DEFAULT_STATIC_TIME_SECONDS = 6.4
const MAXIMUM_DEVICE_PIXEL_RATIO = 2
const MAXIMUM_BACKING_DIMENSION = 4096
const MAXIMUM_FRAME_DELTA_SECONDS = 0.05
const MAXIMUM_OBSTACLE_COUNT = 8
const OBSTACLE_ATTRIBUTE_SELECTOR = "[data-coastal-obstacle]"
const DEFAULT_OBSTACLE_RADIUS_PIXELS = 16
const INTERSECTION_ROOT_MARGIN = "120px 0px"
const POINTER_POSITION_SMOOTHING = 10
const POINTER_STRENGTH_RISE_RATE = 7
const POINTER_STRENGTH_FALL_RATE = 3.5

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec2 vertexPosition;

void main() {
  gl_Position = vec4(vertexPosition, 0.0, 1.0);
}
`

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

out vec4 fragmentColor;

const int MAXIMUM_OBSTACLE_COUNT = 8;

uniform vec2 uCanvasPixelSize;
uniform vec2 uStageSize;
uniform float uElapsedSeconds;
uniform float uScrollOffsetPixels;
uniform vec2 uPointerPositionCss;
uniform float uPointerStrength;
uniform int uObstacleCount;
uniform vec4 uObstacleBounds[8];
uniform float uObstacleRadii[8];

vec3 permutePolynomial(vec3 values) {
  return mod(((values * 34.0) + 1.0) * values, 289.0);
}

// Isotropic C2 2D simplex noise for smooth organic coastlines with zero grid faceting.
float simplexNoiseTwoDimensional(vec2 coordinates) {
  const vec4 cornerConstants = vec4(
    0.211324865405187,
    0.366025403784439,
    -0.577350269189626,
    0.024390243902439
  );

  vec2 cellOrigin = floor(coordinates + dot(coordinates, cornerConstants.yy));
  vec2 firstOffset = coordinates - cellOrigin + dot(cellOrigin, cornerConstants.xx);

  vec2 secondCorner = (firstOffset.x > firstOffset.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 otherOffsets = firstOffset.xyxy + cornerConstants.xxzz;
  otherOffsets.xy -= secondCorner;

  cellOrigin = mod(cellOrigin, 289.0);
  vec3 permutationValues = permutePolynomial(
    permutePolynomial(cellOrigin.y + vec3(0.0, secondCorner.y, 1.0))
    + cellOrigin.x
    + vec3(0.0, secondCorner.x, 1.0)
  );

  vec3 falloff = max(
    0.5 - vec3(
      dot(firstOffset, firstOffset),
      dot(otherOffsets.xy, otherOffsets.xy),
      dot(otherOffsets.zw, otherOffsets.zw)
    ),
    0.0
  );
  falloff = falloff * falloff;
  falloff = falloff * falloff;

  vec3 angleSample = 2.0 * fract(permutationValues * cornerConstants.www) - 1.0;
  vec3 radialHeight = abs(angleSample) - 0.5;
  vec3 roundedAngle = floor(angleSample + 0.5);
  vec3 gradientX = angleSample - roundedAngle;

  falloff *= 1.79284291400159 - 0.85373472095314 * (gradientX * gradientX + radialHeight * radialHeight);

  vec3 gradients = vec3(
    gradientX.x * firstOffset.x + radialHeight.x * firstOffset.y,
    gradientX.y * otherOffsets.x + radialHeight.y * otherOffsets.y,
    gradientX.z * otherOffsets.z + radialHeight.z * otherOffsets.w
  );

  return 130.0 * dot(falloff, gradients);
}

float hashGrain(vec2 pixelCoordinates) {
  vec3 folded = fract(vec3(pixelCoordinates.xyx) * 0.1031);
  folded += dot(folded, folded.yzx + 33.33);
  return fract((folded.x + folded.y) * folded.z);
}

float evaluateGaussianLobe(vec2 point, vec2 center, vec2 radii) {
  vec2 delta = (point - center) / radii;
  return exp(-dot(delta, delta));
}

float signedDistanceRoundedBox(
  vec2 samplePoint,
  vec2 boxCenter,
  vec2 halfExtents,
  float cornerRadius
) {
  vec2 shiftedDistance = abs(samplePoint - boxCenter) - halfExtents + vec2(cornerRadius);
  return length(max(shiftedDistance, vec2(0.0)))
    + min(max(shiftedDistance.x, shiftedDistance.y), 0.0)
    - cornerRadius;
}

float smoothMinimumPolynomial(
  float firstDistance,
  float secondDistance,
  float blendRadius
) {
  float interpolation = clamp(
    0.5 + 0.5 * (secondDistance - firstDistance) / blendRadius,
    0.0,
    1.0
  );
  return mix(secondDistance, firstDistance, interpolation)
    - blendRadius * interpolation * (1.0 - interpolation);
}

vec2 evaluateObstacleDistances(vec2 screenPositionCss) {
  float nearestDistance = 100000.0;
  float blendedDistance = 100000.0;

  for (int obstacleIndex = 0; obstacleIndex < MAXIMUM_OBSTACLE_COUNT; obstacleIndex++) {
    if (obstacleIndex >= uObstacleCount) break;
    vec4 bounds = uObstacleBounds[obstacleIndex];
    float distanceToBox = signedDistanceRoundedBox(
      screenPositionCss,
      bounds.xy,
      bounds.zw,
      uObstacleRadii[obstacleIndex]
    );
    if (obstacleIndex == 0) {
      nearestDistance = distanceToBox;
      blendedDistance = distanceToBox;
    } else {
      nearestDistance = min(nearestDistance, distanceToBox);
      blendedDistance = smoothMinimumPolynomial(blendedDistance, distanceToBox, 28.0);
    }
  }

  return vec2(nearestDistance, blendedDistance);
}

float evaluateCoastalHeight(
  vec2 screenPositionCss,
  vec2 screenNormalized,
  vec2 worldPosition,
  vec2 primaryDrift,
  float blendedObstacleDistance
) {
  vec2 secondaryDrift = vec2(-uElapsedSeconds * 0.019, uElapsedSeconds * 0.027);

  float warpHorizontal = simplexNoiseTwoDimensional(worldPosition * 0.52 + primaryDrift);
  float warpVertical = simplexNoiseTwoDimensional(worldPosition * 0.52 + vec2(5.2, 1.3) + secondaryDrift);
  vec2 warpedPosition = worldPosition + vec2(warpHorizontal, warpVertical) * 0.42;

  float noiseRelief =
    simplexNoiseTwoDimensional(warpedPosition * 0.56 + primaryDrift * 0.5) * 0.58
    + simplexNoiseTwoDimensional(warpedPosition * 1.18 + vec2(12.4, 7.1) - secondaryDrift * 0.65) * 0.28
    + simplexNoiseTwoDimensional(warpedPosition * 2.25 + vec2(3.7, 19.3) + primaryDrift * 0.9) * 0.14;

  // Frame the content with subtle coastal headlands and a calm central basin.
  float stageAspect = clamp(uStageSize.x / max(uStageSize.y, 1.0), 0.72, 1.65);
  vec2 aspectPoint = vec2((screenNormalized.x - 0.5) * stageAspect, screenNormalized.y);
  float leftHeadland = evaluateGaussianLobe(aspectPoint, vec2(-0.44 * stageAspect, 0.30), vec2(0.32, 0.26)) * 0.34;
  float rightHeadland = evaluateGaussianLobe(aspectPoint, vec2(0.44 * stageAspect, 0.58), vec2(0.34, 0.29)) * 0.38;
  float upperRightShoal = evaluateGaussianLobe(aspectPoint, vec2(0.34 * stageAspect, 0.14), vec2(0.28, 0.18)) * 0.26;
  float lowerLeftHeadland = evaluateGaussianLobe(aspectPoint, vec2(-0.38 * stageAspect, 0.80), vec2(0.30, 0.22)) * 0.28;
  float centralBasin = evaluateGaussianLobe(aspectPoint, vec2(0.0, 0.44), vec2(0.48, 0.34)) * -0.28;

  // Raise an organic coastal shelf around marked cards so contours bend around them.
  float obstacleIslandShelf = 0.0;
  if (uObstacleCount > 0) {
    float shelfNoiseWarp =
      simplexNoiseTwoDimensional(worldPosition * 2.1 + primaryDrift * 1.4)
      * 14.0
      * smoothstep(0.0, 42.0, max(blendedObstacleDistance, 0.0));
    obstacleIslandShelf = exp(-max(blendedObstacleDistance + shelfNoiseWarp, 0.0) / 78.0) * 0.44;
  }

  float tidalShift =
    sin(uElapsedSeconds * 0.42) * 0.065
    + sin(uElapsedSeconds * 0.19 + 1.4) * 0.035;

  // Smooth desktop pointer depression with delicate concentric tide ripple.
  vec2 pointerDelta = screenPositionCss - uPointerPositionCss;
  float pointerDistance = length(pointerDelta);
  float pointerEnvelope = exp(-(pointerDistance * pointerDistance) / (2.0 * 112.0 * 112.0));
  float pointerRipple = sin(pointerDistance * 0.055 - uElapsedSeconds * 2.4) * 0.018;
  float pointerDeflection = (-0.092 + pointerRipple) * pointerEnvelope * uPointerStrength;

  return noiseRelief * 0.46
    + leftHeadland
    + rightHeadland
    + upperRightShoal
    + lowerLeftHeadland
    + centralBasin
    + obstacleIslandShelf
    + tidalShift
    + pointerDeflection;
}

void main() {
  vec2 normalizedWebgl = gl_FragCoord.xy / max(uCanvasPixelSize, vec2(1.0));
  vec2 screenNormalized = vec2(normalizedWebgl.x, 1.0 - normalizedWebgl.y);
  vec2 screenPositionCss = screenNormalized * uStageSize;

  // Aspect-invariant world coordinates prevent contour stretching across breakpoints.
  vec2 worldPosition = (screenPositionCss + vec2(0.0, uScrollOffsetPixels * 0.08)) / 440.0;
  vec2 primaryDrift = vec2(uElapsedSeconds * 0.024, -uElapsedSeconds * 0.017);

  vec2 obstacleDistances = evaluateObstacleDistances(screenPositionCss);
  float nearestObstacleDistance = obstacleDistances.x;
  float blendedObstacleDistance = obstacleDistances.y;
  float outsideObstacleDistance = max(nearestObstacleDistance, 0.0);

  float coastalHeight = evaluateCoastalHeight(
    screenPositionCss,
    screenNormalized,
    worldPosition,
    primaryDrift,
    blendedObstacleDistance
  );
  float heightDerivative = max(fwidth(coastalHeight), 0.00025);

  const float shorelineLevel = 0.04;
  const float minorSpacing = 0.105;
  const float majorSpacing = minorSpacing * 4.0;

  // Base gradient: coastal sky-mist fading smoothly into warm sunlit parchment.
  vec3 skyMistColor = vec3(0.9216, 0.9490, 0.9686);       // #ebf2f7
  vec3 warmParchmentColor = vec3(0.9490, 0.9255, 0.8824); // #f2ece1
  vec3 sunlitSandColor = vec3(0.9608, 0.9373, 0.8941);    // #f5efe4

  float upperMix = smoothstep(0.0, 0.24, screenNormalized.y);
  float lowerMix = smoothstep(0.24, 1.0, screenNormalized.y);
  vec3 surfaceColor = mix(skyMistColor, warmParchmentColor, upperMix);
  surfaceColor = mix(surfaceColor, sunlitSandColor, lowerMix);

  // Seamless top and bottom feathering so contours dissolve into neighboring sections.
  float topFeather = smoothstep(0.0, 0.09, screenNormalized.y);
  float bottomFeather = smoothstep(1.0, 0.89, screenNormalized.y);
  float verticalFeather = topFeather * bottomFeather;

  // Gentle readability attenuation across the central card column on wider viewports,
  // lifted near card borders so breaking waves stay crisp in the channels.
  float desktopFactor = smoothstep(680.0, 1024.0, uStageSize.x);
  float centerBand =
    smoothstep(0.14, 0.30, screenNormalized.x)
    * (1.0 - smoothstep(0.70, 0.86, screenNormalized.x));
  float centerAttenuation = 1.0 - (centerBand * 0.26 * desktopFactor);
  if (uObstacleCount > 0) {
    float obstaclePresence = 1.0 - smoothstep(20.0, 145.0, outsideObstacleDistance);
    centerAttenuation = mix(centerAttenuation, 1.0, obstaclePresence);
  }
  float lineVisibility = verticalFeather * centerAttenuation;

  // Subtle bathymetric cerulean wash in sea troughs and soft warm dune tint on high ridges.
  float seaDepth = shorelineLevel - coastalHeight;
  float shallowWashMask = smoothstep(-0.01, 0.22, seaDepth) * verticalFeather;
  vec3 shallowCeruleanColor = vec3(0.7686, 0.8863, 0.9608); // #c4e2f5
  surfaceColor = mix(surfaceColor, shallowCeruleanColor, shallowWashMask * 0.24);

  float upperDuneMask = smoothstep(0.32, 0.62, coastalHeight) * verticalFeather;
  vec3 warmDuneColor = vec3(0.9255, 0.8784, 0.8000);
  surfaceColor = mix(surfaceColor, warmDuneColor, upperDuneMask * 0.28);

  // Minor bathymetry and terrain contours with exact screen-space anti-aliasing.
  float minorPhase = (coastalHeight - shorelineLevel) / minorSpacing;
  float minorDerivative = max(fwidth(minorPhase), 0.0005);
  float minorDistancePixels = abs(fract(minorPhase + 0.5) - 0.5) / minorDerivative;
  float minorLine = smoothstep(0.95, 0.12, minorDistancePixels);

  // Index contours every 4th band.
  float majorPhase = (coastalHeight - shorelineLevel) / majorSpacing;
  float majorDerivative = max(fwidth(majorPhase), 0.0005);
  float majorDistancePixels = abs(fract(majorPhase + 0.5) - 0.5) / majorDerivative;
  float majorLine = smoothstep(1.28, 0.25, majorDistancePixels);

  // Suppress generic minor lines inside the clustered shallow shoreline ripple band.
  float insideRippleBand =
    smoothstep(-0.015, 0.01, seaDepth)
    * (1.0 - smoothstep(0.165, 0.21, seaDepth));
  float minorWeight = minorLine * (1.0 - insideRippleBand * 0.88) * (1.0 - majorLine * 0.72);

  float isSeaward = smoothstep(-0.01, 0.02, seaDepth);
  vec3 slateContourColor = vec3(0.1686, 0.4784, 0.7216); // #2b7ab8
  vec3 navyInkColor = vec3(0.0706, 0.1255, 0.2000);      // #122033
  vec3 terracottaColor = vec3(0.8510, 0.2941, 0.1686);   // #d94b2b

  vec3 minorStrokeColor = mix(navyInkColor, slateContourColor, isSeaward);
  float minorAlpha = mix(0.062, 0.088, isSeaward) * minorWeight * lineVisibility;
  surfaceColor = mix(surfaceColor, minorStrokeColor, minorAlpha);

  vec3 majorStrokeColor = mix(navyInkColor, slateContourColor, isSeaward);
  float majorAlpha = mix(0.128, 0.158, isSeaward) * majorLine * lineVisibility;
  surfaceColor = mix(surfaceColor, majorStrokeColor, majorAlpha);

  // Clustered shoreline tideline ripples gently breathing along the coastal edge.
  float rippleSwell =
    sin(uElapsedSeconds * 0.65 - seaDepth * 14.0) * 0.0042
    * smoothstep(0.0, 0.02, seaDepth)
    * (1.0 - smoothstep(0.22, 0.29, seaDepth));
  float rippledDepth = seaDepth + rippleSwell;

  float shorelineLineZero = smoothstep(1.32, 0.20, abs(rippledDepth) / heightDerivative);
  float shorelineLineOne = smoothstep(1.16, 0.18, abs(rippledDepth - 0.038) / heightDerivative);
  float shorelineLineTwo = smoothstep(1.04, 0.16, abs(rippledDepth - 0.088) / heightDerivative);
  float shorelineLineThree = smoothstep(0.95, 0.14, abs(rippledDepth - 0.155) / heightDerivative);

  vec3 shorelineCerulean = vec3(0.17, 0.49, 0.75);
  float shorelineAlpha =
    max(
      max(shorelineLineZero * 0.24, shorelineLineOne * 0.175),
      max(shorelineLineTwo * 0.135, shorelineLineThree * 0.10)
    ) * lineVisibility;

  // Delicate cream foam edge hugging just seaward of the primary shoreline contour.
  float foamPixelOffset = (rippledDepth / heightDerivative) - 1.5;
  float foamHighlight = exp(-(foamPixelOffset * foamPixelOffset) / 1.8) * 0.46 * lineVisibility;
  surfaceColor = mix(surfaceColor, vec3(0.992, 0.988, 0.976), foamHighlight);
  surfaceColor = mix(surfaceColor, shorelineCerulean, shorelineAlpha);

  // Radiating breaking tidelines and surf foam dispersing outward from obstacle cards.
  if (uObstacleCount > 0) {
    float outsideMask = smoothstep(-1.5, 2.0, nearestObstacleDistance);
    float surfWashMask = exp(-outsideObstacleDistance / 42.0) * outsideMask * verticalFeather;
    vec3 surfWashColor = vec3(0.7255, 0.8667, 0.9569); // #b9ddf4
    surfaceColor = mix(surfaceColor, surfWashColor, surfWashMask * 0.26);

    float edgeOrganicPhase =
      simplexNoiseTwoDimensional(worldPosition * 2.2 + vec2(uElapsedSeconds * 0.07, -uElapsedSeconds * 0.05)) * 0.42
      + simplexNoiseTwoDimensional(worldPosition * 4.5 + vec2(-uElapsedSeconds * 0.09, uElapsedSeconds * 0.06)) * 0.18;

    float waveDistancePixels = max(
      outsideObstacleDistance + edgeOrganicPhase * 13.0 * smoothstep(0.0, 32.0, outsideObstacleDistance),
      0.0
    );

    float stretchedDistance = pow(max(waveDistancePixels / 128.0, 0.0001), 0.86) * 3.8;
    float wavePhase = stretchedDistance - uElapsedSeconds * 0.34 + edgeOrganicPhase * 0.55;
    float wavePhaseDerivative = max(fwidth(wavePhase), 0.0005);

    float crestSignedPixels = (fract(wavePhase + 0.5) - 0.5) / wavePhaseDerivative;
    float primaryCrestLine = smoothstep(1.35, 0.18, abs(crestSignedPixels));

    float secondarySignedPixels = (fract(wavePhase + 0.82) - 0.5) / wavePhaseDerivative;
    float secondaryRippleLine = smoothstep(0.95, 0.15, abs(secondarySignedPixels));

    float radialEnvelope =
      smoothstep(0.0, 5.0, outsideObstacleDistance)
      * pow(max(1.0 - smoothstep(4.0, 128.0, waveDistancePixels), 0.0001), 1.45)
      * outsideMask
      * lineVisibility;
    float organicCadence = 0.70 + 0.30 * sin(uElapsedSeconds * 0.85 + edgeOrganicPhase * 5.0);
    float breakingWaveStrength = radialEnvelope * organicCadence;

    // Soft ivory surf foam just seaward of each advancing breaking crest.
    float crestFoamOffset = crestSignedPixels - 1.5;
    float crestFoamHighlight =
      exp(-(crestFoamOffset * crestFoamOffset) / 2.2) * breakingWaveStrength * 0.42;
    surfaceColor = mix(surfaceColor, vec3(0.992, 0.984, 0.965), crestFoamHighlight);

    vec3 breakingCerulean = vec3(0.15, 0.47, 0.74);
    float breakingCrestAlpha = primaryCrestLine * breakingWaveStrength * 0.26;
    float trailingRippleAlpha = secondaryRippleLine * breakingWaveStrength * 0.13;
    surfaceColor = mix(surfaceColor, breakingCerulean, max(breakingCrestAlpha, trailingRippleAlpha));

    // Delicate surf-foam collar hugging the rounded edge of each card.
    float collarDistance =
      outsideObstacleDistance + edgeOrganicPhase * 2.2 * smoothstep(0.0, 12.0, outsideObstacleDistance);
    float collarSwell = 0.72 + 0.28 * sin(uElapsedSeconds * 0.92 + edgeOrganicPhase * 5.2);
    float foamCollarMask =
      smoothstep(0.0, 2.0, outsideObstacleDistance)
      * (1.0 - smoothstep(2.0, 13.0, collarDistance))
      * collarSwell
      * verticalFeather;
    surfaceColor = mix(surfaceColor, vec3(0.992, 0.984, 0.965), foamCollarMask * 0.44);
  }

  // Single fine terracotta contour accent along an upper terrain ridge.
  float ridgeDistancePixels = abs(coastalHeight - 0.36) / heightDerivative;
  float ridgeLine = smoothstep(1.18, 0.18, ridgeDistancePixels);
  surfaceColor = mix(surfaceColor, terracottaColor, ridgeLine * 0.13 * lineVisibility);

  // Subtle monochrome paper grain to eliminate gradient banding.
  float grainOffset = (hashGrain(gl_FragCoord.xy) - 0.5) * 0.014;
  surfaceColor = clamp(surfaceColor + vec3(grainOffset), 0.0, 1.0);

  fragmentColor = vec4(surfaceColor, 1.0);
}
`

function compileShader(
  webglContext: WebGL2RenderingContext,
  shaderType: number,
  sourceCode: string,
): WebGLShader | null {
  const shader = webglContext.createShader(shaderType)
  if (!shader) return null
  webglContext.shaderSource(shader, sourceCode)
  webglContext.compileShader(shader)
  if (!webglContext.getShaderParameter(shader, webglContext.COMPILE_STATUS)) {
    webglContext.deleteShader(shader)
    return null
  }
  return shader
}

function createContourProgram(
  webglContext: WebGL2RenderingContext,
): WebGLProgram | null {
  const vertexShader = compileShader(
    webglContext,
    webglContext.VERTEX_SHADER,
    VERTEX_SHADER_SOURCE,
  )
  const fragmentShader = compileShader(
    webglContext,
    webglContext.FRAGMENT_SHADER,
    FRAGMENT_SHADER_SOURCE,
  )
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) webglContext.deleteShader(vertexShader)
    if (fragmentShader) webglContext.deleteShader(fragmentShader)
    return null
  }

  const shaderProgram = webglContext.createProgram()
  if (!shaderProgram) {
    webglContext.deleteShader(vertexShader)
    webglContext.deleteShader(fragmentShader)
    return null
  }

  webglContext.attachShader(shaderProgram, vertexShader)
  webglContext.attachShader(shaderProgram, fragmentShader)
  webglContext.linkProgram(shaderProgram)
  webglContext.deleteShader(vertexShader)
  webglContext.deleteShader(fragmentShader)

  if (
    !webglContext.getProgramParameter(shaderProgram, webglContext.LINK_STATUS)
  ) {
    webglContext.deleteProgram(shaderProgram)
    return null
  }

  return shaderProgram
}

function CoastalContoursFallbackSvg() {
  return (
    <svg
      className="absolute inset-0 block size-full opacity-85"
      viewBox="0 0 1440 960"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="coastal-contours-fallback-mask-gradient"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop
            offset="0%"
            stopColor="#ffffff"
            stopOpacity="0"
          />
          <stop
            offset="12%"
            stopColor="#ffffff"
            stopOpacity="1"
          />
          <stop
            offset="88%"
            stopColor="#ffffff"
            stopOpacity="1"
          />
          <stop
            offset="100%"
            stopColor="#ffffff"
            stopOpacity="0"
          />
        </linearGradient>
        <mask id="coastal-contours-fallback-mask">
          <rect
            width="1440"
            height="960"
            fill="url(#coastal-contours-fallback-mask-gradient)"
          />
        </mask>
      </defs>
      <g mask="url(#coastal-contours-fallback-mask)">
        <path
          d="M-60 220 C120 180 260 260 280 360 C300 460 150 560 -60 540"
          stroke="#2b7ab8"
          strokeOpacity="0.18"
          strokeWidth="1.25"
        />
        <path
          d="M-60 265 C90 230 205 290 225 365 C245 440 120 515 -60 498"
          stroke="#2b7ab8"
          strokeOpacity="0.13"
          strokeWidth="1"
        />
        <path
          d="M-60 315 C60 285 150 325 162 372 C174 420 90 468 -60 452"
          stroke="#122033"
          strokeOpacity="0.09"
          strokeWidth="0.9"
        />
        <path
          d="M1500 320 C1310 340 1165 445 1175 595 C1185 745 1330 820 1500 790"
          stroke="#2b7ab8"
          strokeOpacity="0.2"
          strokeWidth="1.3"
        />
        <path
          d="M1500 375 C1345 395 1230 475 1240 595 C1250 715 1360 770 1500 740"
          stroke="#2b7ab8"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <path
          d="M1500 435 C1385 450 1295 510 1305 595 C1315 680 1395 720 1500 692"
          stroke="#d94b2b"
          strokeOpacity="0.13"
          strokeWidth="1.15"
        />
        <path
          d="M920 -20 C990 120 1160 190 1360 140 C1420 125 1465 95 1500 60"
          stroke="#2b7ab8"
          strokeOpacity="0.16"
          strokeWidth="1.1"
        />
        <path
          d="M-60 740 C130 690 310 730 390 850 C430 910 445 950 460 980"
          stroke="#122033"
          strokeOpacity="0.09"
          strokeWidth="1"
        />
      </g>
    </svg>
  )
}

export default function CoastalContoursBackground({
  className,
  staticTimeSeconds,
}: CoastalContoursBackgroundProps) {
  const prefersReducedMotion = useReducedMotion()
  const shouldRenderStatic =
    Boolean(prefersReducedMotion) || staticTimeSeconds !== undefined
  const fixedTimeSeconds = staticTimeSeconds ?? DEFAULT_STATIC_TIME_SECONDS

  const [rendererState, setRendererState] =
    useState<CoastalRendererState>("webgl2")
  const containerReference = useRef<HTMLDivElement>(null)
  const canvasReference = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (rendererState !== "webgl2") return

    const containerElement = containerReference.current
    const canvasElement = canvasReference.current
    if (!containerElement || !canvasElement) return

    const webglContext = canvasElement.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    })

    if (!webglContext) {
      setRendererState("fallback")
      return
    }

    const shaderProgram = createContourProgram(webglContext)
    if (!shaderProgram) {
      setRendererState("fallback")
      return
    }

    const vertexArray = webglContext.createVertexArray()
    const vertexBuffer = webglContext.createBuffer()
    if (!vertexArray || !vertexBuffer) {
      if (vertexArray) webglContext.deleteVertexArray(vertexArray)
      if (vertexBuffer) webglContext.deleteBuffer(vertexBuffer)
      webglContext.deleteProgram(shaderProgram)
      setRendererState("fallback")
      return
    }

    webglContext.bindVertexArray(vertexArray)
    webglContext.bindBuffer(webglContext.ARRAY_BUFFER, vertexBuffer)
    webglContext.bufferData(
      webglContext.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      webglContext.STATIC_DRAW,
    )

    const vertexPositionAttribute = webglContext.getAttribLocation(
      shaderProgram,
      "vertexPosition",
    )
    webglContext.enableVertexAttribArray(vertexPositionAttribute)
    webglContext.vertexAttribPointer(
      vertexPositionAttribute,
      2,
      webglContext.FLOAT,
      false,
      0,
      0,
    )

    const uniformLocations: UniformLocations = {
      canvasPixelSize: webglContext.getUniformLocation(
        shaderProgram,
        "uCanvasPixelSize",
      ),
      stageSize: webglContext.getUniformLocation(shaderProgram, "uStageSize"),
      elapsedSeconds: webglContext.getUniformLocation(
        shaderProgram,
        "uElapsedSeconds",
      ),
      scrollOffsetPixels: webglContext.getUniformLocation(
        shaderProgram,
        "uScrollOffsetPixels",
      ),
      pointerPositionCss: webglContext.getUniformLocation(
        shaderProgram,
        "uPointerPositionCss",
      ),
      pointerStrength: webglContext.getUniformLocation(
        shaderProgram,
        "uPointerStrength",
      ),
      obstacleCount: webglContext.getUniformLocation(
        shaderProgram,
        "uObstacleCount",
      ),
      obstacleBounds: webglContext.getUniformLocation(
        shaderProgram,
        "uObstacleBounds[0]",
      ),
      obstacleRadii: webglContext.getUniformLocation(
        shaderProgram,
        "uObstacleRadii[0]",
      ),
    }

    const reportedRenderbufferLimit = Number(
      webglContext.getParameter(webglContext.MAX_RENDERBUFFER_SIZE)
        || MAXIMUM_BACKING_DIMENSION,
    )
    const maximumBackingDimension = Math.min(
      Number.isFinite(reportedRenderbufferLimit)
        && reportedRenderbufferLimit > 0
        ? reportedRenderbufferLimit
        : MAXIMUM_BACKING_DIMENSION,
      MAXIMUM_BACKING_DIMENSION,
    )

    let sectionWidth = 1
    let sectionHeight = 1
    let backingPixelWidth = 1
    let backingPixelHeight = 1
    let elapsedSeconds = fixedTimeSeconds
    let lastFrameTimestamp: number | null = null
    let animationFrameIdentifier: number | null = null
    let isVisibleInViewport = true
    let isContextLost = false
    let isDisposed = false
    let obstacleCount = 0

    const obstacleBoundsArray = new Float32Array(MAXIMUM_OBSTACLE_COUNT * 4)
    const obstacleRadiiArray = new Float32Array(MAXIMUM_OBSTACLE_COUNT)
    const interactionSurface = containerElement.parentElement
    const obstacleElements = interactionSurface
      ? Array.from(
          interactionSurface.querySelectorAll<HTMLElement>(
            OBSTACLE_ATTRIBUTE_SELECTOR,
          ),
        ).slice(0, MAXIMUM_OBSTACLE_COUNT)
      : []

    const measureObstacles = () => {
      if (!interactionSurface || obstacleElements.length === 0) {
        obstacleCount = 0
        return
      }

      obstacleBoundsArray.fill(0)
      obstacleRadiiArray.fill(0)

      const containerRectangle = containerElement.getBoundingClientRect()
      let measuredCount = 0

      for (const obstacleElement of obstacleElements) {
        // Walk offsetParent chain to stay locked to settled layout coordinates even while
        // CinematicBandReveal animates CSS transforms on ancestor wrappers.
        let offsetHorizontal = 0
        let offsetVertical = 0
        let currentElement: HTMLElement | null = obstacleElement
        let reachedSurface = false

        while (currentElement) {
          if (currentElement === interactionSurface) {
            reachedSurface = true
            break
          }
          offsetHorizontal += currentElement.offsetLeft
          offsetVertical += currentElement.offsetTop
          const parentElement: Element | null = currentElement.offsetParent
          if (!(parentElement instanceof HTMLElement)) break
          if (parentElement !== interactionSurface) {
            offsetHorizontal += parentElement.clientLeft
            offsetVertical += parentElement.clientTop
          }
          currentElement = parentElement
        }

        let boxLeft = offsetHorizontal
        let boxTop = offsetVertical
        let boxWidth = obstacleElement.offsetWidth
        let boxHeight = obstacleElement.offsetHeight

        if (!reachedSurface) {
          const obstacleRectangle = obstacleElement.getBoundingClientRect()
          boxLeft = obstacleRectangle.left - containerRectangle.left
          boxTop = obstacleRectangle.top - containerRectangle.top
          boxWidth = obstacleRectangle.width
          boxHeight = obstacleRectangle.height
        }

        if (boxWidth <= 0 || boxHeight <= 0) continue

        const halfWidth = boxWidth * 0.5
        const halfHeight = boxHeight * 0.5
        const computedBorderRadius = Number.parseFloat(
          window.getComputedStyle(obstacleElement).borderTopLeftRadius,
        )
        const resolvedRadius = Number.isFinite(computedBorderRadius)
          ? computedBorderRadius
          : DEFAULT_OBSTACLE_RADIUS_PIXELS
        const clampedRadius = Math.max(
          0,
          Math.min(resolvedRadius, halfWidth, halfHeight),
        )

        const baseOffset = measuredCount * 4
        obstacleBoundsArray[baseOffset] = boxLeft + halfWidth
        obstacleBoundsArray[baseOffset + 1] = boxTop + halfHeight
        obstacleBoundsArray[baseOffset + 2] = halfWidth
        obstacleBoundsArray[baseOffset + 3] = halfHeight
        obstacleRadiiArray[measuredCount] = clampedRadius
        measuredCount += 1
      }

      obstacleCount = measuredCount
    }

    const pointerState: PointerState = {
      targetHorizontal: 0,
      targetVertical: 0,
      currentHorizontal: 0,
      currentVertical: 0,
      isActive: false,
      strength: 0,
    }

    const renderFrame = () => {
      if (isDisposed || isContextLost) return
      webglContext.viewport(0, 0, backingPixelWidth, backingPixelHeight)
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 API method, not a React hook
      webglContext.useProgram(shaderProgram)
      webglContext.bindVertexArray(vertexArray)

      webglContext.uniform2f(
        uniformLocations.canvasPixelSize,
        backingPixelWidth,
        backingPixelHeight,
      )
      webglContext.uniform2f(
        uniformLocations.stageSize,
        sectionWidth,
        sectionHeight,
      )
      webglContext.uniform1f(
        uniformLocations.elapsedSeconds,
        shouldRenderStatic ? fixedTimeSeconds : elapsedSeconds,
      )
      webglContext.uniform1f(
        uniformLocations.scrollOffsetPixels,
        window.scrollY,
      )
      webglContext.uniform2f(
        uniformLocations.pointerPositionCss,
        pointerState.currentHorizontal,
        pointerState.currentVertical,
      )
      webglContext.uniform1f(
        uniformLocations.pointerStrength,
        shouldRenderStatic ? 0 : pointerState.strength,
      )
      webglContext.uniform1i(uniformLocations.obstacleCount, obstacleCount)
      webglContext.uniform4fv(
        uniformLocations.obstacleBounds,
        obstacleBoundsArray,
      )
      webglContext.uniform1fv(
        uniformLocations.obstacleRadii,
        obstacleRadiiArray,
      )

      webglContext.drawArrays(webglContext.TRIANGLES, 0, 3)
    }

    const updateCanvasSize = () => {
      const boundingRectangle = containerElement.getBoundingClientRect()
      sectionWidth = Math.max(1, Math.round(boundingRectangle.width))
      sectionHeight = Math.max(1, Math.round(boundingRectangle.height))
      const largestDimension = Math.max(sectionWidth, sectionHeight, 1)
      const effectivePixelRatio = Math.min(
        window.devicePixelRatio || 1,
        MAXIMUM_DEVICE_PIXEL_RATIO,
        maximumBackingDimension / largestDimension,
      )
      backingPixelWidth = Math.max(
        1,
        Math.round(sectionWidth * effectivePixelRatio),
      )
      backingPixelHeight = Math.max(
        1,
        Math.round(sectionHeight * effectivePixelRatio),
      )
      if (
        canvasElement.width !== backingPixelWidth
        || canvasElement.height !== backingPixelHeight
      ) {
        canvasElement.width = backingPixelWidth
        canvasElement.height = backingPixelHeight
      }
      measureObstacles()
      renderFrame()
    }

    const stepAnimation = (timestamp: number) => {
      animationFrameIdentifier = null
      if (
        isDisposed
        || isContextLost
        || shouldRenderStatic
        || !isVisibleInViewport
      ) {
        return
      }

      if (lastFrameTimestamp === null) {
        lastFrameTimestamp = timestamp
      }
      const deltaSeconds = Math.min(
        Math.max((timestamp - lastFrameTimestamp) / 1000, 0),
        MAXIMUM_FRAME_DELTA_SECONDS,
      )
      lastFrameTimestamp = timestamp
      elapsedSeconds += deltaSeconds

      const positionBlend = Math.min(
        1,
        deltaSeconds * POINTER_POSITION_SMOOTHING,
      )
      pointerState.currentHorizontal +=
        (pointerState.targetHorizontal - pointerState.currentHorizontal)
        * positionBlend
      pointerState.currentVertical +=
        (pointerState.targetVertical - pointerState.currentVertical)
        * positionBlend

      const targetStrength = pointerState.isActive ? 1 : 0
      const strengthRate = pointerState.isActive
        ? POINTER_STRENGTH_RISE_RATE
        : POINTER_STRENGTH_FALL_RATE
      pointerState.strength +=
        (targetStrength - pointerState.strength)
        * Math.min(1, deltaSeconds * strengthRate)

      renderFrame()
      animationFrameIdentifier = window.requestAnimationFrame(stepAnimation)
    }

    const startAnimationIfAllowed = () => {
      if (
        isDisposed
        || isContextLost
        || shouldRenderStatic
        || !isVisibleInViewport
        || animationFrameIdentifier !== null
      ) {
        return
      }
      lastFrameTimestamp = null
      animationFrameIdentifier = window.requestAnimationFrame(stepAnimation)
    }

    const stopAnimation = () => {
      if (animationFrameIdentifier !== null) {
        window.cancelAnimationFrame(animationFrameIdentifier)
        animationFrameIdentifier = null
      }
      lastFrameTimestamp = null
    }

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasSize()
    })
    resizeObserver.observe(containerElement)
    for (const obstacleElement of obstacleElements) {
      resizeObserver.observe(obstacleElement)
    }

    document.fonts?.ready.then(() => {
      if (isDisposed || isContextLost) return
      measureObstacles()
      renderFrame()
    })

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        isVisibleInViewport = entry.isIntersecting
        if (isVisibleInViewport) {
          measureObstacles()
          renderFrame()
          startAnimationIfAllowed()
        } else {
          stopAnimation()
        }
      },
      { threshold: 0, rootMargin: INTERSECTION_ROOT_MARGIN },
    )
    intersectionObserver.observe(containerElement)

    const handlePointerMove = (pointerEvent: PointerEvent) => {
      if (shouldRenderStatic || pointerEvent.pointerType !== "mouse") return
      const boundingRectangle = containerElement.getBoundingClientRect()
      const localHorizontal = pointerEvent.clientX - boundingRectangle.left
      const localVertical = pointerEvent.clientY - boundingRectangle.top
      if (pointerState.strength < 0.01) {
        pointerState.currentHorizontal = localHorizontal
        pointerState.currentVertical = localVertical
      }
      pointerState.targetHorizontal = localHorizontal
      pointerState.targetVertical = localVertical
      pointerState.isActive = true
    }

    const handlePointerLeave = () => {
      pointerState.isActive = false
    }

    const handleScroll = () => {
      if (shouldRenderStatic && isVisibleInViewport) {
        renderFrame()
      }
    }

    const handleContextLost = (contextEvent: Event) => {
      contextEvent.preventDefault()
      isContextLost = true
      stopAnimation()
      setRendererState("fallback")
    }

    if (interactionSurface && !shouldRenderStatic) {
      interactionSurface.addEventListener("pointermove", handlePointerMove)
      interactionSurface.addEventListener("pointerleave", handlePointerLeave)
    }
    window.addEventListener("scroll", handleScroll, { passive: true })
    canvasElement.addEventListener("webglcontextlost", handleContextLost)

    updateCanvasSize()
    startAnimationIfAllowed()

    return () => {
      isDisposed = true
      stopAnimation()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      if (interactionSurface && !shouldRenderStatic) {
        interactionSurface.removeEventListener("pointermove", handlePointerMove)
        interactionSurface.removeEventListener(
          "pointerleave",
          handlePointerLeave,
        )
      }
      window.removeEventListener("scroll", handleScroll)
      canvasElement.removeEventListener("webglcontextlost", handleContextLost)
      webglContext.deleteBuffer(vertexBuffer)
      webglContext.deleteVertexArray(vertexArray)
      webglContext.deleteProgram(shaderProgram)
    }
  }, [fixedTimeSeconds, rendererState, shouldRenderStatic])

  return (
    <div
      ref={containerReference}
      className={clsx(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-linear-to-b from-[#ebf2f7] via-[#f2ece1] to-[#f5efe4]",
        className,
      )}
      aria-hidden="true"
    >
      {match(rendererState)
        .with("webgl2", () => (
          <canvas
            ref={canvasReference}
            className="absolute inset-0 block size-full"
          />
        ))
        .with("fallback", () => <CoastalContoursFallbackSvg />)
        .exhaustive()}
    </div>
  )
}
