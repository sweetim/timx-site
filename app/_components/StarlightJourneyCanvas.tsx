"use client"

import type { MotionValue } from "motion/react"
import { useEffect, useRef } from "react"
import {
  computeStageCameraMetrics,
  type DoodleJourneyChapter,
  getChapterShaderStatesForProgress,
  getFinaleSurgeForProgress,
  getTwilightIntensityForProgress,
  type StageCameraMetrics,
  type ViewportGeometry,
} from "./journeyGeometry"

export type JourneyRendererState = "webgl2" | "svg-fallback"

export type StarlightJourneyCanvasProps = {
  geometry: ViewportGeometry
  chapters: DoodleJourneyChapter[]
  journeyProgress: MotionValue<number>
  sparkHorizontalPosition: MotionValue<number>
  sparkVerticalPosition: MotionValue<number>
  pointerNormalizedHorizontal: MotionValue<number>
  pointerNormalizedVertical: MotionValue<number>
  pointerStrength: MotionValue<number>
  cameraTranslateHorizontalPercent: MotionValue<number>
  cameraTranslateVerticalPercent: MotionValue<number>
  cameraScale: MotionValue<number>
  mobilePanVerticalOffsetPixels: MotionValue<number>
  pointerParallaxHorizontalPixels: MotionValue<number>
  pointerParallaxVerticalPixels: MotionValue<number>
  isMobileViewport: boolean
  isStageVisible: boolean
  prefersReducedMotion: boolean
  onRendererStateChange: (state: JourneyRendererState) => void
  onCameraFrame?: (metrics: StageCameraMetrics) => void
}

type StarlightMote = {
  horizontal: number
  vertical: number
  radius: number
  speed: number
  driftAmplitude: number
  phase: number
  isGold: boolean
  baseOpacity: number
}

type ShaderUniformLocations = {
  signedDistanceTexture: WebGLUniformLocation | null
  originalArtworkTexture: WebGLUniformLocation | null
  stageSize: WebGLUniformLocation | null
  canvasPixelSize: WebGLUniformLocation | null
  artworkCenter: WebGLUniformLocation | null
  artworkScaledSize: WebGLUniformLocation | null
  artworkAspectRatio: WebGLUniformLocation | null
  isMobileViewport: WebGLUniformLocation | null
  twilightIntensity: WebGLUniformLocation | null
  elapsedSeconds: WebGLUniformLocation | null
  finaleSurge: WebGLUniformLocation | null
  chapterEllipses: WebGLUniformLocation | null
  chapterOrigins: WebGLUniformLocation | null
  chapterHeat: WebGLUniformLocation | null
  chapterRevealProgress: WebGLUniformLocation | null
  roadHeadNormalized: WebGLUniformLocation | null
  roadSparkActive: WebGLUniformLocation | null
  pointerNormalized: WebGLUniformLocation | null
  pointerStrength: WebGLUniformLocation | null
}

const CHAPTER_SLOT_COUNT = 5
const ELLIPSES_PER_CHAPTER = 2
const TOTAL_ELLIPSE_SLOTS = CHAPTER_SLOT_COUNT * ELLIPSES_PER_CHAPTER
const MOTE_COUNT = 42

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

uniform sampler2D uSignedDistanceTexture;
uniform sampler2D uOriginalArtworkTexture;
uniform vec2 uStageSize;
uniform vec2 uCanvasPixelSize;
uniform vec2 uArtworkCenter;
uniform vec2 uArtworkScaledSize;
uniform float uArtworkAspectRatio;
uniform float uIsMobileViewport;
uniform float uTwilightIntensity;
uniform float uElapsedSeconds;
uniform float uFinaleSurge;
uniform vec4 uChapterEllipses[10];
uniform vec2 uChapterOrigins[5];
uniform float uChapterHeat[5];
uniform float uChapterRevealProgress[5];
uniform vec2 uRoadHeadNormalized;
uniform float uRoadSparkActive;
uniform vec2 uPointerNormalized;
uniform float uPointerStrength;

float hashTwoDimensional(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453123);
}

float valueNoise(vec2 point) {
  vec2 cell = floor(point);
  vec2 local = fract(point);
  vec2 curve = local * local * (3.0 - 2.0 * local);

  float bottomLeft = hashTwoDimensional(cell);
  float bottomRight = hashTwoDimensional(cell + vec2(1.0, 0.0));
  float topLeft = hashTwoDimensional(cell + vec2(0.0, 1.0));
  float topRight = hashTwoDimensional(cell + vec2(1.0, 1.0));

  return mix(
    mix(bottomLeft, bottomRight, curve.x),
    mix(topLeft, topRight, curve.x),
    curve.y
  );
}

float fractalNoise(vec2 point) {
  float value = 0.0;
  value += 0.62 * valueNoise(point);
  value += 0.38 * valueNoise(point * 2.13 + vec2(17.1, 9.2));
  return value;
}

void main() {
  vec2 normalizedWebgl = gl_FragCoord.xy / max(uCanvasPixelSize, vec2(1.0));
  vec2 screenNormalized = vec2(normalizedWebgl.x, 1.0 - normalizedWebgl.y);
  vec2 screenCss = screenNormalized * uStageSize;
  vec2 artworkCoordinate = 0.5 + (screenCss - uArtworkCenter) / max(uArtworkScaledSize, vec2(1.0));

  float insideArtwork =
    smoothstep(0.0, 0.008, artworkCoordinate.x)
    * smoothstep(0.0, 0.008, 1.0 - artworkCoordinate.x)
    * smoothstep(0.0, 0.008, artworkCoordinate.y)
    * smoothstep(0.0, 0.008, 1.0 - artworkCoordinate.y);

  vec2 clampedCoordinate = clamp(artworkCoordinate, 0.001, 0.999);
  vec3 signedDistanceSample = texture(uSignedDistanceTexture, clampedCoordinate).rgb;
  vec3 originalArtworkSample = texture(uOriginalArtworkTexture, clampedCoordinate).rgb;

  float tightSignedDistance = signedDistanceSample.r;
  float outerDistanceOriginalPixels = (1.0 - signedDistanceSample.g) * 24.0;
  float isAccentInk = smoothstep(0.32, 0.68, signedDistanceSample.b);

  float edgeWidth = clamp(
    length(vec2(dFdx(tightSignedDistance), dFdy(tightSignedDistance))) * 0.78,
    0.014,
    0.14
  );
  float inkCoverage = smoothstep(0.5 - edgeWidth, 0.5 + edgeWidth, tightSignedDistance) * insideArtwork;

  float tightHalo = exp(-outerDistanceOriginalPixels * 0.42) * insideArtwork;
  float wideEnvelope = smoothstep(0.0, 0.14, signedDistanceSample.g);
  float wideHalo = exp(-outerDistanceOriginalPixels * 0.145) * wideEnvelope * insideArtwork;
  float ambientPreGlow = exp(-outerDistanceOriginalPixels * 0.26) * wideEnvelope * insideArtwork;

  float noiseMedium = fractalNoise(clampedCoordinate * vec2(7.5 * uArtworkAspectRatio, 7.5) + vec2(uElapsedSeconds * 0.04, -uElapsedSeconds * 0.03));
  float noiseFine = valueNoise(clampedCoordinate * vec2(22.0 * uArtworkAspectRatio, 22.0) + vec2(-uElapsedSeconds * 0.09, uElapsedSeconds * 0.12));

  float chapterLit = 0.0;
  float chapterHeat = 0.0;
  float wavefrontFlare = 0.0;
  float washGlow = 0.0;

  for (int chapterIndex = 0; chapterIndex < 5; chapterIndex++) {
    float heatValue = uChapterHeat[chapterIndex];
    float revealValue = uChapterRevealProgress[chapterIndex];

    if (heatValue <= 0.001 && revealValue <= 0.001) {
      continue;
    }

    float membership = 0.0;
    for (int ellipseOffset = 0; ellipseOffset < 2; ellipseOffset++) {
      vec4 ellipse = uChapterEllipses[chapterIndex * 2 + ellipseOffset];
      if (ellipse.z <= 0.0 || ellipse.w <= 0.0) {
        continue;
      }
      vec2 delta = (artworkCoordinate - ellipse.xy) / ellipse.zw;
      float radialDistance = length(delta) + (noiseMedium - 0.5) * 0.12;
      float softMask = 1.0 - smoothstep(0.68, 1.38, radialDistance);
      membership = max(membership, softMask);
    }

    vec2 originDelta = (artworkCoordinate - uChapterOrigins[chapterIndex]) * vec2(max(uArtworkAspectRatio, 0.56), 1.0);
    float waveDistance = length(originDelta) + (noiseMedium - 0.5) * 0.22 + (noiseFine - 0.5) * 0.06;
    float revealRadius = revealValue * 0.72;
    float waveMask = mix(
      1.0 - smoothstep(revealRadius - 0.16, revealRadius + 0.04, waveDistance),
      1.0,
      smoothstep(0.92, 1.0, revealValue)
    );

    float localReveal = membership * waveMask;
    float edgeBand = exp(-pow((waveDistance - revealRadius) / 0.068, 2.0));
    float edgeActive = smoothstep(0.02, 0.2, revealValue) * (1.0 - smoothstep(0.9, 1.0, revealValue));

    chapterLit = max(chapterLit, localReveal);
    chapterHeat = max(chapterHeat, localReveal * heatValue);
    wavefrontFlare = max(wavefrontFlare, membership * edgeBand * edgeActive * heatValue);
    washGlow = max(washGlow, localReveal * (0.35 + 0.65 * heatValue));
  }

  vec2 sparkDelta = (artworkCoordinate - uRoadHeadNormalized) * vec2(uArtworkAspectRatio, 1.0);
  float sparkDistance = length(sparkDelta);
  float sparkInfluence = (1.0 - smoothstep(0.0, 0.145, sparkDistance)) * uRoadSparkActive * insideArtwork;

  vec2 pointerDelta = (artworkCoordinate - uPointerNormalized) * vec2(uArtworkAspectRatio, 1.0);
  float pointerDistance = length(pointerDelta);
  float pointerWarmth = (1.0 - smoothstep(0.0, 0.19, pointerDistance)) * uPointerStrength * 0.28 * insideArtwork;

  float shimmer = 0.94 + 0.06 * sin(uElapsedSeconds * 2.1 + noiseFine * 6.28318);

  // Seamless full-viewport twilight blueprint surface (no hard box edges)
  float twilightAxis = clamp(screenNormalized.x * 0.56 + (1.0 - screenNormalized.y) * 0.44, 0.0, 1.0);
  vec3 twilightBase = mix(vec3(0.039, 0.094, 0.184), vec3(0.098, 0.220, 0.396), twilightAxis);
  float screenAspectRatio = uStageSize.x / max(uStageSize.y, 1.0);
  float zenithDistance = length((screenNormalized - vec2(0.88, 0.08)) * vec2(screenAspectRatio * 0.85, 1.0));
  float zenithBloom = pow(1.0 - smoothstep(0.0, 0.98, zenithDistance), 1.85);
  twilightBase += vec3(0.24, 0.19, 0.11) * zenithBloom * 0.42;

  twilightBase += vec3(0.055, 0.14, 0.26) * washGlow * insideArtwork * 0.40;
  twilightBase += vec3(0.20, 0.15, 0.06) * uFinaleSurge * 0.12;

  vec2 centeredScreen = screenNormalized - vec2(0.5);
  float vignette = 1.0 - smoothstep(0.48, 0.96, length(centeredScreen * vec2(1.04, 1.0)));
  twilightBase *= mix(0.92, 1.0, vignette);

  float effectiveHeat = clamp(
    chapterHeat + wavefrontFlare * 0.92 + sparkInfluence * 0.85 + pointerWarmth + uFinaleSurge * 0.36,
    0.0,
    1.28
  );
  float glowStrength = pow(smoothstep(0.08, 1.0, effectiveHeat), 1.16) * shimmer * mix(1.0, 0.72, uFinaleSurge);

  vec3 dormantStrokeColor = vec3(0.45, 0.69, 0.93);
  vec3 visitedStrokeColor = vec3(0.82, 0.92, 1.0);
  vec3 activeGoldColor = vec3(0.99, 0.87, 0.56);
  vec3 incandescentCoreColor = vec3(1.0, 0.99, 0.93);

  vec3 outerGlowColor = mix(vec3(0.28, 0.70, 1.0), vec3(0.96, 0.76, 0.36), smoothstep(0.32, 0.98, effectiveHeat));
  vec3 innerGlowColor = mix(vec3(0.55, 0.84, 1.0), vec3(1.0, 0.87, 0.52), smoothstep(0.18, 0.78, effectiveHeat));

  vec3 twilightColor = twilightBase;
  twilightColor += outerGlowColor * wideHalo * glowStrength * 0.44;
  twilightColor += innerGlowColor * tightHalo * glowStrength * 0.66;
  twilightColor += vec3(0.38, 0.78, 1.0) * sparkInfluence * (1.0 - smoothstep(0.0, 0.145, sparkDistance)) * 0.08;

  float coreProgress = smoothstep(0.0, 0.42, chapterLit);
  vec3 strokeColor = mix(dormantStrokeColor, visitedStrokeColor, coreProgress);
  strokeColor = mix(strokeColor, activeGoldColor, smoothstep(0.35, 0.82, effectiveHeat));
  strokeColor = mix(strokeColor, incandescentCoreColor, smoothstep(0.76, 1.18, effectiveHeat));

  vec3 accentGlowColor = mix(vec3(0.98, 0.48, 0.34), vec3(1.0, 0.89, 0.72), smoothstep(0.55, 1.1, effectiveHeat));
  strokeColor = mix(strokeColor, accentGlowColor, isAccentInk * 0.92);

  float strokeOpacity = mix(0.19, 1.0, clamp(max(coreProgress, sparkInfluence * 0.8 + pointerWarmth * 0.65), 0.0, 1.0));
  twilightColor = mix(twilightColor, strokeColor, inkCoverage * strokeOpacity);

  float wakingEdge = smoothstep(0.0, 0.25, chapterHeat + sparkInfluence + wavefrontFlare) * (1.0 - coreProgress);
  twilightColor += vec3(0.40, 0.76, 1.0) * ambientPreGlow * wakingEdge * 0.30;

  // Original artwork palette for the Finale reveal (matching bg.webp / bg-mobile.webp)
  float skyAxis = clamp(screenNormalized.x * 0.58 + (1.0 - screenNormalized.y) * 0.42, 0.0, 1.0);
  vec3 desktopMarginLeft = vec3(0.580, 0.831, 0.961); // #94d4f5
  vec3 desktopMarginMid = vec3(0.796, 0.886, 0.945);  // #cbe2f1
  vec3 desktopMarginRight = vec3(0.965, 0.918, 0.871); // #f6eade
  vec3 desktopMargin = mix(
    mix(desktopMarginLeft, desktopMarginMid, smoothstep(0.0, 0.5, skyAxis)),
    desktopMarginRight,
    smoothstep(0.48, 1.0, skyAxis)
  );

  vec3 mobileMarginLeft = vec3(0.349, 0.702, 0.925); // #59b3ec
  vec3 mobileMarginMid = vec3(0.557, 0.788, 0.957);  // #8ec9f4
  vec3 mobileMarginRight = vec3(0.969, 0.812, 0.643); // #f7cfa4
  vec3 mobileMargin = mix(
    mix(mobileMarginLeft, mobileMarginMid, smoothstep(0.0, 0.52, skyAxis)),
    mobileMarginRight,
    smoothstep(0.5, 1.0, skyAxis)
  );
  vec3 originalMarginColor = mix(desktopMargin, mobileMargin, uIsMobileViewport);

  vec3 crispedOriginalArtwork = mix(
    originalArtworkSample,
    vec3(0.996, 0.998, 1.0),
    inkCoverage * (1.0 - isAccentInk) * 0.32
  );
  vec3 originalColor = mix(originalMarginColor, crispedOriginalArtwork, insideArtwork);

  float dawnPulse = uFinaleSurge * (1.0 - uTwilightIntensity * 0.35);
  vec3 composedColor = mix(originalColor, twilightColor, uTwilightIntensity);
  composedColor = mix(composedColor, vec3(1.0, 0.965, 0.88), dawnPulse * 0.08);

  fragmentColor = vec4(clamp(composedColor, 0.0, 1.0), 1.0);
}
`

function createSeededMotes(): StarlightMote[] {
  const motes: StarlightMote[] = []
  let seed = 13379
  const nextRandom = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let index = 0; index < MOTE_COUNT; index += 1) {
    motes.push({
      horizontal: nextRandom(),
      vertical: nextRandom(),
      radius: 0.9 + nextRandom() * 2.1,
      speed: 0.012 + nextRandom() * 0.022,
      driftAmplitude: 0.008 + nextRandom() * 0.018,
      phase: nextRandom() * Math.PI * 2,
      isGold: nextRandom() > 0.38,
      baseOpacity: 0.24 + nextRandom() * 0.52,
    })
  }
  return motes
}

function compileShader(
  webglContext: WebGL2RenderingContext,
  shaderType: number,
  source: string,
): WebGLShader | null {
  const shader = webglContext.createShader(shaderType)
  if (!shader) return null
  webglContext.shaderSource(shader, source)
  webglContext.compileShader(shader)
  const compiled = webglContext.getShaderParameter(
    shader,
    webglContext.COMPILE_STATUS,
  )
  if (!compiled) {
    webglContext.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(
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

  const linked = webglContext.getProgramParameter(
    shaderProgram,
    webglContext.LINK_STATUS,
  )
  if (!linked) {
    webglContext.deleteProgram(shaderProgram)
    return null
  }
  return shaderProgram
}

function uploadTexture(
  webglContext: WebGL2RenderingContext,
  image: HTMLImageElement,
): WebGLTexture | null {
  const texture = webglContext.createTexture()
  if (!texture) return null
  webglContext.bindTexture(webglContext.TEXTURE_2D, texture)
  webglContext.pixelStorei(webglContext.UNPACK_FLIP_Y_WEBGL, 0)
  webglContext.pixelStorei(webglContext.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0)
  webglContext.texParameteri(
    webglContext.TEXTURE_2D,
    webglContext.TEXTURE_WRAP_S,
    webglContext.CLAMP_TO_EDGE,
  )
  webglContext.texParameteri(
    webglContext.TEXTURE_2D,
    webglContext.TEXTURE_WRAP_T,
    webglContext.CLAMP_TO_EDGE,
  )
  webglContext.texParameteri(
    webglContext.TEXTURE_2D,
    webglContext.TEXTURE_MIN_FILTER,
    webglContext.LINEAR_MIPMAP_LINEAR,
  )
  webglContext.texParameteri(
    webglContext.TEXTURE_2D,
    webglContext.TEXTURE_MAG_FILTER,
    webglContext.LINEAR,
  )
  webglContext.texImage2D(
    webglContext.TEXTURE_2D,
    0,
    webglContext.RGBA,
    webglContext.RGBA,
    webglContext.UNSIGNED_BYTE,
    image,
  )
  webglContext.generateMipmap(webglContext.TEXTURE_2D)
  webglContext.bindTexture(webglContext.TEXTURE_2D, null)
  return texture
}

export default function StarlightJourneyCanvas({
  geometry,
  chapters,
  journeyProgress,
  sparkHorizontalPosition,
  sparkVerticalPosition,
  pointerNormalizedHorizontal,
  pointerNormalizedVertical,
  pointerStrength,
  cameraTranslateHorizontalPercent,
  cameraTranslateVerticalPercent,
  cameraScale,
  mobilePanVerticalOffsetPixels,
  pointerParallaxHorizontalPixels,
  pointerParallaxVerticalPixels,
  isMobileViewport,
  isStageVisible,
  prefersReducedMotion,
  onRendererStateChange,
  onCameraFrame,
}: StarlightJourneyCanvasProps) {
  const webglCanvasReference = useRef<HTMLCanvasElement>(null)
  const motesCanvasReference = useRef<HTMLCanvasElement>(null)
  const containerReference = useRef<HTMLDivElement>(null)

  const contextReference = useRef<WebGL2RenderingContext | null>(null)
  const programReference = useRef<WebGLProgram | null>(null)
  const vertexArrayReference = useRef<WebGLVertexArrayObject | null>(null)
  const vertexBufferReference = useRef<WebGLBuffer | null>(null)
  const signedDistanceTextureReference = useRef<WebGLTexture | null>(null)
  const originalArtworkTextureReference = useRef<WebGLTexture | null>(null)
  const uniformsReference = useRef<ShaderUniformLocations | null>(null)
  const motesReference = useRef<StarlightMote[]>(createSeededMotes())
  const isTextureReadyReference = useRef(false)
  const startTimestampReference = useRef<number>(0)
  const previousProgressReference = useRef<number>(journeyProgress.get())
  const renderReadyReference = useRef(false)
  const stageSizeReference = useRef({ widthPixels: 1, heightPixels: 1 })

  const geometryReference = useRef(geometry)
  const chaptersReference = useRef(chapters)
  const isMobileViewportReference = useRef(isMobileViewport)
  const onCameraFrameReference = useRef(onCameraFrame)

  useEffect(() => {
    geometryReference.current = geometry
    chaptersReference.current = chapters
    isMobileViewportReference.current = isMobileViewport
    onCameraFrameReference.current = onCameraFrame
  }, [geometry, chapters, isMobileViewport, onCameraFrame])

  const ellipseArrayReference = useRef(
    new Float32Array(TOTAL_ELLIPSE_SLOTS * 4),
  )
  const originArrayReference = useRef(new Float32Array(CHAPTER_SLOT_COUNT * 2))
  const heatArrayReference = useRef(new Float32Array(CHAPTER_SLOT_COUNT))
  const revealArrayReference = useRef(new Float32Array(CHAPTER_SLOT_COUNT))

  useEffect(() => {
    if (prefersReducedMotion) {
      onRendererStateChange("svg-fallback")
      return
    }

    const canvasElement = webglCanvasReference.current
    if (!canvasElement) {
      onRendererStateChange("svg-fallback")
      return
    }

    const webglContext = canvasElement.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    })

    if (!webglContext) {
      onRendererStateChange("svg-fallback")
      return
    }

    const shaderProgram = createProgram(webglContext)
    if (!shaderProgram) {
      onRendererStateChange("svg-fallback")
      return
    }

    const vertexArray = webglContext.createVertexArray()
    const vertexBuffer = webglContext.createBuffer()
    if (!vertexArray || !vertexBuffer) {
      if (vertexArray) webglContext.deleteVertexArray(vertexArray)
      if (vertexBuffer) webglContext.deleteBuffer(vertexBuffer)
      webglContext.deleteProgram(shaderProgram)
      onRendererStateChange("svg-fallback")
      return
    }

    webglContext.bindVertexArray(vertexArray)
    webglContext.bindBuffer(webglContext.ARRAY_BUFFER, vertexBuffer)
    webglContext.bufferData(
      webglContext.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      webglContext.STATIC_DRAW,
    )

    const positionAttribute = webglContext.getAttribLocation(
      shaderProgram,
      "vertexPosition",
    )
    webglContext.enableVertexAttribArray(positionAttribute)
    webglContext.vertexAttribPointer(
      positionAttribute,
      2,
      webglContext.FLOAT,
      false,
      0,
      0,
    )
    webglContext.bindVertexArray(null)

    const uniforms: ShaderUniformLocations = {
      signedDistanceTexture: webglContext.getUniformLocation(
        shaderProgram,
        "uSignedDistanceTexture",
      ),
      originalArtworkTexture: webglContext.getUniformLocation(
        shaderProgram,
        "uOriginalArtworkTexture",
      ),
      stageSize: webglContext.getUniformLocation(shaderProgram, "uStageSize"),
      canvasPixelSize: webglContext.getUniformLocation(
        shaderProgram,
        "uCanvasPixelSize",
      ),
      artworkCenter: webglContext.getUniformLocation(
        shaderProgram,
        "uArtworkCenter",
      ),
      artworkScaledSize: webglContext.getUniformLocation(
        shaderProgram,
        "uArtworkScaledSize",
      ),
      artworkAspectRatio: webglContext.getUniformLocation(
        shaderProgram,
        "uArtworkAspectRatio",
      ),
      isMobileViewport: webglContext.getUniformLocation(
        shaderProgram,
        "uIsMobileViewport",
      ),
      twilightIntensity: webglContext.getUniformLocation(
        shaderProgram,
        "uTwilightIntensity",
      ),
      elapsedSeconds: webglContext.getUniformLocation(
        shaderProgram,
        "uElapsedSeconds",
      ),
      finaleSurge: webglContext.getUniformLocation(
        shaderProgram,
        "uFinaleSurge",
      ),
      chapterEllipses: webglContext.getUniformLocation(
        shaderProgram,
        "uChapterEllipses[0]",
      ),
      chapterOrigins: webglContext.getUniformLocation(
        shaderProgram,
        "uChapterOrigins[0]",
      ),
      chapterHeat: webglContext.getUniformLocation(
        shaderProgram,
        "uChapterHeat[0]",
      ),
      chapterRevealProgress: webglContext.getUniformLocation(
        shaderProgram,
        "uChapterRevealProgress[0]",
      ),
      roadHeadNormalized: webglContext.getUniformLocation(
        shaderProgram,
        "uRoadHeadNormalized",
      ),
      roadSparkActive: webglContext.getUniformLocation(
        shaderProgram,
        "uRoadSparkActive",
      ),
      pointerNormalized: webglContext.getUniformLocation(
        shaderProgram,
        "uPointerNormalized",
      ),
      pointerStrength: webglContext.getUniformLocation(
        shaderProgram,
        "uPointerStrength",
      ),
    }

    contextReference.current = webglContext
    programReference.current = shaderProgram
    vertexArrayReference.current = vertexArray
    vertexBufferReference.current = vertexBuffer
    uniformsReference.current = uniforms
    startTimestampReference.current = performance.now()
    renderReadyReference.current = true

    const handleContextLost = (contextEvent: Event) => {
      contextEvent.preventDefault()
      renderReadyReference.current = false
      onRendererStateChange("svg-fallback")
    }

    canvasElement.addEventListener("webglcontextlost", handleContextLost)

    return () => {
      canvasElement.removeEventListener("webglcontextlost", handleContextLost)
      renderReadyReference.current = false
      isTextureReadyReference.current = false
      if (signedDistanceTextureReference.current) {
        webglContext.deleteTexture(signedDistanceTextureReference.current)
        signedDistanceTextureReference.current = null
      }
      if (originalArtworkTextureReference.current) {
        webglContext.deleteTexture(originalArtworkTextureReference.current)
        originalArtworkTextureReference.current = null
      }
      webglContext.deleteBuffer(vertexBuffer)
      webglContext.deleteVertexArray(vertexArray)
      webglContext.deleteProgram(shaderProgram)
      contextReference.current = null
      programReference.current = null
      vertexArrayReference.current = null
      vertexBufferReference.current = null
      uniformsReference.current = null
    }
  }, [onRendererStateChange, prefersReducedMotion])

  useEffect(() => {
    if (prefersReducedMotion) return
    const webglContext = contextReference.current
    if (!webglContext || !renderReadyReference.current) return

    let isCancelled = false
    let signedDistanceImage: HTMLImageElement | null = null
    let originalArtworkImage: HTMLImageElement | null = null

    isTextureReadyReference.current = false

    const finalizeTextures = () => {
      if (
        isCancelled
        || !contextReference.current
        || !signedDistanceImage
        || !originalArtworkImage
      ) {
        return
      }
      const activeContext = contextReference.current
      if (signedDistanceTextureReference.current) {
        activeContext.deleteTexture(signedDistanceTextureReference.current)
      }
      if (originalArtworkTextureReference.current) {
        activeContext.deleteTexture(originalArtworkTextureReference.current)
      }
      const signedDistanceTexture = uploadTexture(
        activeContext,
        signedDistanceImage,
      )
      const originalArtworkTexture = uploadTexture(
        activeContext,
        originalArtworkImage,
      )
      if (!signedDistanceTexture || !originalArtworkTexture) {
        if (signedDistanceTexture) {
          activeContext.deleteTexture(signedDistanceTexture)
        }
        if (originalArtworkTexture) {
          activeContext.deleteTexture(originalArtworkTexture)
        }
        onRendererStateChange("svg-fallback")
        return
      }
      signedDistanceTextureReference.current = signedDistanceTexture
      originalArtworkTextureReference.current = originalArtworkTexture
      isTextureReadyReference.current = true
      onRendererStateChange("webgl2")
    }

    const loadImage = (
      sourceUrl: string,
      onComplete: (loadedImage: HTMLImageElement) => void,
    ) => {
      const image = new window.Image()
      image.decoding = "async"
      image.onload = () => {
        if (!isCancelled) {
          onComplete(image)
        }
      }
      image.onerror = () => {
        if (!isCancelled) {
          onRendererStateChange("svg-fallback")
        }
      }
      image.src = sourceUrl
    }

    loadImage(geometry.signedDistanceFieldImageHref, (loadedImage) => {
      signedDistanceImage = loadedImage
      finalizeTextures()
    })
    loadImage(geometry.originalImageHref, (loadedImage) => {
      originalArtworkImage = loadedImage
      finalizeTextures()
    })

    return () => {
      isCancelled = true
    }
  }, [
    geometry.originalImageHref,
    geometry.signedDistanceFieldImageHref,
    onRendererStateChange,
    prefersReducedMotion,
  ])

  useEffect(() => {
    if (prefersReducedMotion) return
    const containerElement = containerReference.current
    const webglCanvas = webglCanvasReference.current
    const motesCanvas = motesCanvasReference.current
    if (!containerElement || !webglCanvas || !motesCanvas) return

    const updateCanvasDimensions = () => {
      const widthPixels = Math.max(1, containerElement.clientWidth)
      const heightPixels = Math.max(1, containerElement.clientHeight)
      stageSizeReference.current = { widthPixels, heightPixels }

      const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      const pixelWidth = Math.max(1, Math.round(widthPixels * devicePixelRatio))
      const pixelHeight = Math.max(
        1,
        Math.round(heightPixels * devicePixelRatio),
      )

      if (
        webglCanvas.width !== pixelWidth
        || webglCanvas.height !== pixelHeight
      ) {
        webglCanvas.width = pixelWidth
        webglCanvas.height = pixelHeight
      }
      if (
        motesCanvas.width !== pixelWidth
        || motesCanvas.height !== pixelHeight
      ) {
        motesCanvas.width = pixelWidth
        motesCanvas.height = pixelHeight
      }
    }

    updateCanvasDimensions()
    const resizeObserver = new ResizeObserver(updateCanvasDimensions)
    resizeObserver.observe(containerElement)
    return () => {
      resizeObserver.disconnect()
    }
  }, [prefersReducedMotion])

  useEffect(() => {
    if (prefersReducedMotion || !isStageVisible) return

    let animationFrameIdentifier = 0
    let lastTimestamp = performance.now()

    const renderFrame = (currentTimestamp: number) => {
      if (document.hidden) {
        animationFrameIdentifier = window.requestAnimationFrame(renderFrame)
        return
      }

      const deltaSeconds = Math.min(
        (currentTimestamp - lastTimestamp) / 1000,
        0.05,
      )
      lastTimestamp = currentTimestamp
      const elapsedSeconds =
        (currentTimestamp - startTimestampReference.current) / 1000

      const activeGeometry = geometryReference.current
      const activeChapters = chaptersReference.current
      const activeIsMobile = isMobileViewportReference.current
      const stageSize = stageSizeReference.current
      const currentProgress = journeyProgress.get()
      const progressVelocity =
        (currentProgress - previousProgressReference.current)
        / Math.max(deltaSeconds, 0.008)
      previousProgressReference.current = currentProgress

      const twilightIntensity = getTwilightIntensityForProgress(currentProgress)
      const finaleSurge = getFinaleSurgeForProgress(currentProgress)
      const chapterStates = getChapterShaderStatesForProgress(
        currentProgress,
        activeChapters,
      )

      const cameraMetrics = computeStageCameraMetrics({
        stageWidthPixels: stageSize.widthPixels,
        stageHeightPixels: stageSize.heightPixels,
        artworkWidth: activeGeometry.canvasWidth,
        artworkHeight: activeGeometry.canvasHeight,
        zoom: cameraScale.get(),
        horizontalShiftPercent: cameraTranslateHorizontalPercent.get(),
        verticalShiftPercent: cameraTranslateVerticalPercent.get(),
        mobilePanVerticalOffsetPixels: mobilePanVerticalOffsetPixels.get(),
        pointerParallaxHorizontalPixels: pointerParallaxHorizontalPixels.get(),
        pointerParallaxVerticalPixels: pointerParallaxVerticalPixels.get(),
        isMobileViewport: activeIsMobile,
      })

      const webglContext = contextReference.current
      const shaderProgram = programReference.current
      const vertexArray = vertexArrayReference.current
      const signedDistanceTexture = signedDistanceTextureReference.current
      const originalArtworkTexture = originalArtworkTextureReference.current
      const uniforms = uniformsReference.current
      const webglCanvas = webglCanvasReference.current

      if (
        webglContext
        && shaderProgram
        && vertexArray
        && signedDistanceTexture
        && originalArtworkTexture
        && uniforms
        && webglCanvas
        && isTextureReadyReference.current
      ) {
        const ellipseArray = ellipseArrayReference.current
        const originArray = originArrayReference.current
        const heatArray = heatArrayReference.current
        const revealArray = revealArrayReference.current

        ellipseArray.fill(-1)
        originArray.fill(0)
        heatArray.fill(0)
        revealArray.fill(0)

        const slotCount = Math.min(activeChapters.length, CHAPTER_SLOT_COUNT)
        for (
          let chapterIndex = 0;
          chapterIndex < slotCount;
          chapterIndex += 1
        ) {
          const chapter = activeChapters[chapterIndex]
          const chapterGeometry = activeGeometry.chapters[chapter.identifier]
          const shaderState = chapterStates[chapterIndex]

          originArray[chapterIndex * 2] = chapterGeometry.sweepOrigin.horizontal
          originArray[chapterIndex * 2 + 1] =
            chapterGeometry.sweepOrigin.vertical
          heatArray[chapterIndex] = shaderState?.heat ?? 0
          revealArray[chapterIndex] = shaderState?.revealProgress ?? 0

          for (
            let ellipseOffset = 0;
            ellipseOffset < ELLIPSES_PER_CHAPTER;
            ellipseOffset += 1
          ) {
            const ellipse = chapterGeometry.maskEllipses[ellipseOffset]
            const baseIndex =
              (chapterIndex * ELLIPSES_PER_CHAPTER + ellipseOffset) * 4
            if (!ellipse) {
              ellipseArray[baseIndex] = -1
              ellipseArray[baseIndex + 1] = -1
              ellipseArray[baseIndex + 2] = -1
              ellipseArray[baseIndex + 3] = -1
              continue
            }
            ellipseArray[baseIndex] =
              ellipse.horizontalCenter / activeGeometry.canvasWidth
            ellipseArray[baseIndex + 1] =
              ellipse.verticalCenter / activeGeometry.canvasHeight
            ellipseArray[baseIndex + 2] =
              ellipse.horizontalRadius / activeGeometry.canvasWidth
            ellipseArray[baseIndex + 3] =
              ellipse.verticalRadius / activeGeometry.canvasHeight
          }
        }

        const roadHeadHorizontal =
          sparkHorizontalPosition.get() / activeGeometry.canvasWidth
        const roadHeadVertical =
          sparkVerticalPosition.get() / activeGeometry.canvasHeight
        const roadSparkActive =
          currentProgress > 0.008 && currentProgress < 0.91 ? 1 : 0

        webglContext.viewport(0, 0, webglCanvas.width, webglCanvas.height)
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 API method, not a React hook
        webglContext.useProgram(shaderProgram)
        webglContext.bindVertexArray(vertexArray)

        webglContext.activeTexture(webglContext.TEXTURE0)
        webglContext.bindTexture(webglContext.TEXTURE_2D, signedDistanceTexture)
        webglContext.uniform1i(uniforms.signedDistanceTexture, 0)

        webglContext.activeTexture(webglContext.TEXTURE1)
        webglContext.bindTexture(
          webglContext.TEXTURE_2D,
          originalArtworkTexture,
        )
        webglContext.uniform1i(uniforms.originalArtworkTexture, 1)

        webglContext.uniform2f(
          uniforms.stageSize,
          stageSize.widthPixels,
          stageSize.heightPixels,
        )
        webglContext.uniform2f(
          uniforms.canvasPixelSize,
          webglCanvas.width,
          webglCanvas.height,
        )
        webglContext.uniform2f(
          uniforms.artworkCenter,
          cameraMetrics.centerHorizontalPixels,
          cameraMetrics.centerVerticalPixels,
        )
        webglContext.uniform2f(
          uniforms.artworkScaledSize,
          cameraMetrics.scaledWidthPixels,
          cameraMetrics.scaledHeightPixels,
        )
        webglContext.uniform1f(
          uniforms.artworkAspectRatio,
          activeGeometry.canvasWidth / Math.max(activeGeometry.canvasHeight, 1),
        )
        webglContext.uniform1f(
          uniforms.isMobileViewport,
          activeIsMobile ? 1 : 0,
        )
        webglContext.uniform1f(uniforms.twilightIntensity, twilightIntensity)
        webglContext.uniform1f(uniforms.elapsedSeconds, elapsedSeconds)
        webglContext.uniform1f(uniforms.finaleSurge, finaleSurge)
        webglContext.uniform4fv(uniforms.chapterEllipses, ellipseArray)
        webglContext.uniform2fv(uniforms.chapterOrigins, originArray)
        webglContext.uniform1fv(uniforms.chapterHeat, heatArray)
        webglContext.uniform1fv(uniforms.chapterRevealProgress, revealArray)
        webglContext.uniform2f(
          uniforms.roadHeadNormalized,
          roadHeadHorizontal,
          roadHeadVertical,
        )
        webglContext.uniform1f(uniforms.roadSparkActive, roadSparkActive)
        webglContext.uniform2f(
          uniforms.pointerNormalized,
          pointerNormalizedHorizontal.get(),
          pointerNormalizedVertical.get(),
        )
        webglContext.uniform1f(uniforms.pointerStrength, pointerStrength.get())

        webglContext.drawArrays(webglContext.TRIANGLES, 0, 6)
        webglContext.bindVertexArray(null)
        onCameraFrameReference.current?.(cameraMetrics)
      }

      const motesCanvas = motesCanvasReference.current
      const motesContext = motesCanvas?.getContext("2d")
      if (motesCanvas && motesContext) {
        const width = motesCanvas.width
        const height = motesCanvas.height
        motesContext.clearRect(0, 0, width, height)

        if (twilightIntensity > 0.04) {
          const velocityShift = Math.max(
            -0.45,
            Math.min(0.45, progressVelocity),
          )
          const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2)

          for (const mote of motesReference.current) {
            mote.vertical -=
              (mote.speed + Math.abs(velocityShift) * 0.08) * deltaSeconds
            mote.horizontal -= velocityShift * 0.03 * deltaSeconds
            if (mote.vertical < -0.05) {
              mote.vertical = 1.05
            }
            if (mote.horizontal < -0.05) {
              mote.horizontal = 1.05
            } else if (mote.horizontal > 1.05) {
              mote.horizontal = -0.05
            }

            const swayHorizontal =
              Math.sin(elapsedSeconds * 0.7 + mote.phase) * mote.driftAmplitude
            const screenHorizontal = (mote.horizontal + swayHorizontal) * width
            const screenVertical = mote.vertical * height
            const twinkle =
              0.68 + 0.32 * Math.sin(elapsedSeconds * 1.9 + mote.phase * 1.7)
            const alpha =
              mote.baseOpacity * twinkle * Math.min(1, twilightIntensity * 1.15)
            const scaledRadius = mote.radius * devicePixelRatio

            const glowGradient = motesContext.createRadialGradient(
              screenHorizontal,
              screenVertical,
              0,
              screenHorizontal,
              screenVertical,
              scaledRadius * 3.4,
            )
            if (mote.isGold) {
              glowGradient.addColorStop(
                0,
                `rgba(255, 245, 204, ${alpha.toFixed(3)})`,
              )
              glowGradient.addColorStop(
                0.35,
                `rgba(246, 202, 102, ${(alpha * 0.55).toFixed(3)})`,
              )
              glowGradient.addColorStop(1, "rgba(246, 202, 102, 0)")
            } else {
              glowGradient.addColorStop(
                0,
                `rgba(220, 243, 255, ${alpha.toFixed(3)})`,
              )
              glowGradient.addColorStop(
                0.35,
                `rgba(108, 200, 255, ${(alpha * 0.48).toFixed(3)})`,
              )
              glowGradient.addColorStop(1, "rgba(108, 200, 255, 0)")
            }

            motesContext.fillStyle = glowGradient
            motesContext.beginPath()
            motesContext.arc(
              screenHorizontal,
              screenVertical,
              scaledRadius * 3.4,
              0,
              Math.PI * 2,
            )
            motesContext.fill()
          }
        }
      }

      animationFrameIdentifier = window.requestAnimationFrame(renderFrame)
    }

    animationFrameIdentifier = window.requestAnimationFrame(renderFrame)
    return () => {
      window.cancelAnimationFrame(animationFrameIdentifier)
    }
  }, [
    cameraScale,
    cameraTranslateHorizontalPercent,
    cameraTranslateVerticalPercent,
    isStageVisible,
    journeyProgress,
    mobilePanVerticalOffsetPixels,
    pointerNormalizedHorizontal,
    pointerNormalizedVertical,
    pointerParallaxHorizontalPixels,
    pointerParallaxVerticalPixels,
    pointerStrength,
    prefersReducedMotion,
    sparkHorizontalPosition,
    sparkVerticalPosition,
  ])

  if (prefersReducedMotion) {
    return null
  }

  return (
    <div
      ref={containerReference}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <canvas
        ref={webglCanvasReference}
        className="block size-full"
      />
      <canvas
        ref={motesCanvasReference}
        className="pointer-events-none absolute inset-0 block size-full"
      />
    </div>
  )
}
