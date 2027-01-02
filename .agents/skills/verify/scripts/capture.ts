import { execFileSync } from "node:child_process"
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { type Browser, chromium, type Page } from "playwright-core"
import { match } from "ts-pattern"

export type WebglRendererMode = "auto" | "hardware" | "software"

export type ViewportPreset = "desktop" | "mobile" | "mobile-landscape"

export type ViewportSize = {
  width: number
  height: number
}

export type BrowserLaunchOptions = {
  executablePath?: string
  webglMode?: WebglRendererMode
}

export type CollectedPageError = {
  source: "console" | "pageerror"
  label: string
  text: string
}

export type PageErrorCollector = {
  errors: CollectedPageError[]
  attach: (page: Page, label: string) => void
}

export type StaticServerHandle = {
  url: string
  port: number
  close: () => Promise<void>
}

export type SettleOptions = {
  waitSelector?: string
  scrollToSelector?: string
  waitMilliseconds?: number
  animationFrames?: number
}

export type GifEncodeOptions = {
  framesPattern: string
  outputPath: string
  framesPerSecond: number
  width?: number
  maxColors?: number
}

type CaptureCommand = "screenshot" | "gif"

type ParsedCommandOptions = {
  command: CaptureCommand
  url?: string
  storybookDirectory?: string
  storyIdentifier?: string
  outputPath: string
  viewport: ViewportSize
  scale: number
  reducedMotion: boolean
  webglMode: WebglRendererMode
  waitSelector?: string
  scrollToSelector?: string
  clickSelector?: string
  waitMilliseconds: number
  fullPage: boolean
  allowConsoleErrors: boolean
  frameCount: number
  framesPerSecond: number
  intervalMilliseconds: number
  width: number
  maxColors: number
}

const MIME_TYPES_BY_EXTENSION: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".map": "application/json; charset=utf-8",
}

const HARDWARE_RENDER_DEVICE = "/dev/dri/renderD128"

function findCachedPlaywrightChromium(): string | undefined {
  const cacheDirectory = path.join(os.homedir(), ".cache", "ms-playwright")
  if (!existsSync(cacheDirectory)) {
    return undefined
  }
  const chromiumDirectories = readdirSync(cacheDirectory)
    .filter((entry) => entry.startsWith("chromium-"))
    .sort()
    .reverse()
  for (const chromiumDirectory of chromiumDirectories) {
    const fullChromiumDirectory = path.join(cacheDirectory, chromiumDirectory)
    if (!statSync(fullChromiumDirectory).isDirectory()) {
      continue
    }
    const platformDirectories = readdirSync(fullChromiumDirectory).filter(
      (entry) => entry.startsWith("chrome-linux"),
    )
    for (const platformDirectory of platformDirectories) {
      const candidatePath = path.join(
        fullChromiumDirectory,
        platformDirectory,
        "chrome",
      )
      if (existsSync(candidatePath)) {
        return candidatePath
      }
    }
  }
  return undefined
}

export function resolveChromiumExecutablePath(explicitPath?: string): string {
  const candidates = [
    explicitPath,
    process.env.PLAYWRIGHT_CHROMIUM_PATH,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    findCachedPlaywrightChromium(),
  ]
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) {
      return candidate
    }
  }
  throw new Error(
    "Unable to find a Chromium executable. Set PLAYWRIGHT_CHROMIUM_PATH or install /usr/bin/chromium.",
  )
}

export function resolveChromiumLaunchArguments(
  webglMode: WebglRendererMode,
): string[] {
  return match(webglMode)
    .with("hardware", () => [
      "--headless=new",
      "--use-gl=angle",
      "--use-angle=gles-egl",
      "--ozone-platform=headless",
      "--ignore-gpu-blocklist",
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ])
    .with("software", () => [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ])
    .with("auto", () =>
      existsSync(HARDWARE_RENDER_DEVICE)
        ? resolveChromiumLaunchArguments("hardware")
        : resolveChromiumLaunchArguments("software"),
    )
    .exhaustive()
}

export async function launchBrowser(
  options?: BrowserLaunchOptions,
): Promise<Browser> {
  const executablePath = resolveChromiumExecutablePath(options?.executablePath)
  const launchArguments = resolveChromiumLaunchArguments(
    options?.webglMode ?? "auto",
  )
  return chromium.launch({
    executablePath,
    headless: true,
    args: launchArguments,
  })
}

export function createPageErrorCollector(): PageErrorCollector {
  const errors: CollectedPageError[] = []
  return {
    errors,
    attach(page: Page, label: string) {
      page.on("console", (message) => {
        if (message.type() === "error") {
          const locationUrl = message.location().url
          errors.push({
            source: "console",
            label,
            text: locationUrl
              ? `${message.text()} (${locationUrl})`
              : message.text(),
          })
        }
      })
      page.on("pageerror", (error) => {
        errors.push({
          source: "pageerror",
          label,
          text: error.message,
        })
      })
    },
  }
}

export async function startStaticServer(
  staticDirectory: string,
): Promise<StaticServerHandle> {
  const rootDirectory = path.resolve(staticDirectory)
  if (!existsSync(rootDirectory)) {
    throw new Error(`Static directory does not exist: ${rootDirectory}`)
  }

  const server = http.createServer((request, response) => {
    const rawPath = (request.url ?? "/").split("?")[0] ?? "/"
    let decodedPath: string
    try {
      decodedPath = decodeURIComponent(rawPath)
    } catch {
      response.writeHead(400)
      response.end("Bad Request")
      return
    }

    const relativePath = decodedPath.replace(/^\/+/, "")
    let resolvedPath = path.resolve(
      rootDirectory,
      relativePath === "" ? "index.html" : relativePath,
    )
    const isInsideRoot =
      resolvedPath === rootDirectory
      || resolvedPath.startsWith(rootDirectory + path.sep)
    if (!isInsideRoot) {
      response.writeHead(403)
      response.end("Forbidden")
      return
    }

    if (existsSync(resolvedPath) && statSync(resolvedPath).isDirectory()) {
      resolvedPath = path.join(resolvedPath, "index.html")
    } else if (!existsSync(resolvedPath) && path.extname(resolvedPath) === "") {
      resolvedPath = path.join(rootDirectory, "index.html")
    }

    if (!existsSync(resolvedPath) || !statSync(resolvedPath).isFile()) {
      if (decodedPath === "/favicon.ico") {
        response.writeHead(204)
        response.end()
        return
      }
      response.writeHead(404)
      response.end("Not Found")
      return
    }

    const extension = path.extname(resolvedPath).toLowerCase()
    const contentType =
      MIME_TYPES_BY_EXTENSION[extension] ?? "application/octet-stream"
    response.writeHead(200, { "Content-Type": contentType })
    createReadStream(resolvedPath).pipe(response)
  })

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", reject)
      resolve()
    })
  })

  const address = server.address()
  if (!address || typeof address === "string") {
    throw new Error("Unable to determine static server port.")
  }

  return {
    url: `http://127.0.0.1:${address.port}`,
    port: address.port,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error)
          } else {
            resolve()
          }
        })
      }),
  }
}

export async function waitForPageSettle(
  page: Page,
  options?: SettleOptions,
): Promise<void> {
  const waitSelector = options?.waitSelector
  if (waitSelector) {
    await page.waitForSelector(waitSelector, { timeout: 30_000 })
  }

  const scrollToSelector = options?.scrollToSelector
  if (scrollToSelector) {
    const targetElement = page.locator(scrollToSelector).first()
    await targetElement.waitFor({ state: "attached", timeout: 30_000 })
    await targetElement.evaluate((element) => {
      element.scrollIntoView({ behavior: "instant", block: "start" })
    })
  }

  await page.evaluate(async () => {
    const timeoutMilliseconds = 8_000
    const timeoutPromise = new Promise<void>((resolve) => {
      window.setTimeout(resolve, timeoutMilliseconds)
    })

    const readinessPromise = (async () => {
      await document.fonts.ready
      const visibleImages = Array.from(document.querySelectorAll("img")).filter(
        (image) => {
          const rectangle = image.getBoundingClientRect()
          const style = window.getComputedStyle(image)
          return (
            rectangle.width > 0
            && rectangle.height > 0
            && style.visibility !== "hidden"
          )
        },
      )
      await Promise.all(
        visibleImages.map((image) => {
          if (image.complete && image.naturalWidth > 0) {
            return Promise.resolve()
          }
          return new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true })
            image.addEventListener("error", () => resolve(), { once: true })
          })
        }),
      )
    })()

    await Promise.race([readinessPromise, timeoutPromise])
  })

  const animationFrames = options?.animationFrames ?? 3
  if (animationFrames > 0) {
    await page.evaluate(
      (frameCount) =>
        new Promise<void>((resolve) => {
          let remaining = frameCount
          function step() {
            remaining -= 1
            if (remaining <= 0) {
              resolve()
            } else {
              window.requestAnimationFrame(step)
            }
          }
          window.requestAnimationFrame(step)
        }),
      animationFrames,
    )
  }

  const waitMilliseconds = options?.waitMilliseconds ?? 400
  if (waitMilliseconds > 0) {
    await page.waitForTimeout(waitMilliseconds)
  }
}

export function encodeGifFromFrames(options: GifEncodeOptions): void {
  const ffmpegExecutable = existsSync("/usr/bin/ffmpeg")
    ? "/usr/bin/ffmpeg"
    : "ffmpeg"
  const maxColors = options.maxColors ?? 128
  const scalePrefix =
    options.width !== undefined
      ? `scale=${options.width}:-1:flags=lanczos,`
      : ""
  const filterGraph = `${scalePrefix}split[sourceA][sourceB];[sourceA]palettegen=max_colors=${maxColors}:stats_mode=diff[palette];[sourceB][palette]paletteuse=dither=bayer:bayer_scale=3`

  mkdirSync(path.dirname(path.resolve(options.outputPath)), { recursive: true })
  execFileSync(
    ffmpegExecutable,
    [
      "-y",
      "-framerate",
      String(options.framesPerSecond),
      "-i",
      options.framesPattern,
      "-vf",
      filterGraph,
      options.outputPath,
    ],
    { stdio: "pipe" },
  )
}

export function parseViewport(value: string): ViewportSize {
  return match(value)
    .with("desktop", () => ({ width: 1440, height: 900 }))
    .with("mobile", () => ({ width: 390, height: 844 }))
    .with("mobile-landscape", () => ({ width: 844, height: 390 }))
    .otherwise((rawValue) => {
      const dimensionsMatch = /^(\d+)x(\d+)$/.exec(rawValue)
      if (!dimensionsMatch) {
        throw new Error(
          `Invalid viewport "${rawValue}". Use desktop, mobile, mobile-landscape, or <width>x<height>.`,
        )
      }
      const width = Number.parseInt(dimensionsMatch[1], 10)
      const height = Number.parseInt(dimensionsMatch[2], 10)
      if (width <= 0 || height <= 0) {
        throw new Error(`Viewport dimensions must be positive: ${rawValue}`)
      }
      return { width, height }
    })
}

function parsePositiveNumber(value: string, optionName: string): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${optionName} must be a positive number: ${value}`)
  }
  return parsed
}

function parseNonNegativeNumber(value: string, optionName: string): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${optionName} must be a non-negative number: ${value}`)
  }
  return parsed
}

function parseCommandLine(): ParsedCommandOptions {
  const parsedArguments = parseArgs({
    allowPositionals: true,
    options: {
      url: { type: "string" },
      "storybook-dir": { type: "string" },
      story: { type: "string" },
      output: { type: "string" },
      viewport: { type: "string", default: "desktop" },
      scale: { type: "string", default: "1" },
      "reduced-motion": { type: "boolean", default: false },
      "software-webgl": { type: "boolean", default: false },
      "hardware-webgl": { type: "boolean", default: false },
      "wait-selector": { type: "string" },
      "scroll-to": { type: "string" },
      click: { type: "string" },
      "wait-ms": { type: "string", default: "400" },
      "full-page": { type: "boolean", default: false },
      "allow-console-errors": { type: "boolean", default: false },
      frames: { type: "string", default: "15" },
      fps: { type: "string", default: "5" },
      "interval-ms": { type: "string" },
      width: { type: "string", default: "960" },
      "max-colors": { type: "string", default: "128" },
    },
  })

  const rawCommand = parsedArguments.positionals[0]
  const command = match(rawCommand)
    .with("screenshot", () => "screenshot" as const)
    .with("gif", () => "gif" as const)
    .otherwise(() => {
      throw new Error(
        "Usage: bun .agents/skills/verify/scripts/capture.ts <screenshot|gif> [options]",
      )
    })

  const values = parsedArguments.values
  const url = values.url
  const storybookDirectory = values["storybook-dir"]
  const storyIdentifier = values.story
  const hasUrl = Boolean(url)
  const hasStorybook = Boolean(storybookDirectory && storyIdentifier)
  if (hasUrl === hasStorybook) {
    throw new Error(
      "Provide either --url <url> or both --storybook-dir <path> and --story <story-id>.",
    )
  }

  if (!values.output) {
    throw new Error("Missing required --output <file-path> option.")
  }

  if (values["software-webgl"] && values["hardware-webgl"]) {
    throw new Error("Use at most one of --software-webgl or --hardware-webgl.")
  }

  const webglMode: WebglRendererMode = values["software-webgl"]
    ? "software"
    : values["hardware-webgl"]
      ? "hardware"
      : "auto"

  const framesPerSecond = parsePositiveNumber(values.fps, "--fps")
  const intervalMilliseconds = values["interval-ms"]
    ? parseNonNegativeNumber(values["interval-ms"], "--interval-ms")
    : Math.round(1_000 / framesPerSecond)

  return {
    command,
    url,
    storybookDirectory,
    storyIdentifier,
    outputPath: path.resolve(values.output),
    viewport: parseViewport(values.viewport),
    scale: parsePositiveNumber(values.scale, "--scale"),
    reducedMotion: values["reduced-motion"],
    webglMode,
    waitSelector: values["wait-selector"],
    scrollToSelector: values["scroll-to"],
    clickSelector: values.click,
    waitMilliseconds: parseNonNegativeNumber(values["wait-ms"], "--wait-ms"),
    fullPage: values["full-page"],
    allowConsoleErrors: values["allow-console-errors"],
    frameCount: Math.round(parsePositiveNumber(values.frames, "--frames")),
    framesPerSecond,
    intervalMilliseconds,
    width: Math.round(parsePositiveNumber(values.width, "--width")),
    maxColors: Math.round(
      parsePositiveNumber(values["max-colors"], "--max-colors"),
    ),
  }
}

async function runCapture(): Promise<void> {
  const options = parseCommandLine()
  const collector = createPageErrorCollector()
  let staticServer: StaticServerHandle | undefined
  let browser: Browser | undefined
  let temporaryFramesDirectory: string | undefined

  try {
    let targetUrl = options.url ?? ""
    if (options.storybookDirectory && options.storyIdentifier) {
      staticServer = await startStaticServer(options.storybookDirectory)
      targetUrl = `${staticServer.url}/iframe.html?id=${encodeURIComponent(options.storyIdentifier)}&viewMode=story`
    }

    browser = await launchBrowser({ webglMode: options.webglMode })
    const context = await browser.newContext({
      viewport: options.viewport,
      deviceScaleFactor: options.scale,
      reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
    })
    const page = await context.newPage()
    collector.attach(page, options.command)

    await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 30_000 })

    await match(options.command)
      .with("screenshot", async () => {
        if (options.clickSelector) {
          await waitForPageSettle(page, {
            waitSelector: options.waitSelector,
            scrollToSelector: options.scrollToSelector,
            waitMilliseconds: 0,
            animationFrames: 1,
          })
          await page.locator(options.clickSelector).first().click()
        }

        await waitForPageSettle(page, {
          waitSelector: options.waitSelector,
          scrollToSelector: options.clickSelector
            ? undefined
            : options.scrollToSelector,
          waitMilliseconds: options.waitMilliseconds,
        })

        mkdirSync(path.dirname(options.outputPath), { recursive: true })
        await page.screenshot({
          path: options.outputPath,
          fullPage: options.fullPage,
        })
      })
      .with("gif", async () => {
        await waitForPageSettle(page, {
          waitSelector: options.waitSelector,
          scrollToSelector: options.scrollToSelector,
          waitMilliseconds: options.waitMilliseconds,
        })

        if (options.clickSelector) {
          await page.locator(options.clickSelector).first().click()
        }

        temporaryFramesDirectory = mkdtempSync(
          path.join(os.tmpdir(), "timx-capture-frames-"),
        )
        for (
          let frameIndex = 0;
          frameIndex < options.frameCount;
          frameIndex += 1
        ) {
          const framePath = path.join(
            temporaryFramesDirectory,
            `frame-${String(frameIndex).padStart(4, "0")}.png`,
          )
          await page.screenshot({ path: framePath })
          if (
            frameIndex < options.frameCount - 1
            && options.intervalMilliseconds > 0
          ) {
            await page.waitForTimeout(options.intervalMilliseconds)
          }
        }

        encodeGifFromFrames({
          framesPattern: path.join(temporaryFramesDirectory, "frame-%04d.png"),
          outputPath: options.outputPath,
          framesPerSecond: options.framesPerSecond,
          width: options.width,
          maxColors: options.maxColors,
        })
      })
      .exhaustive()

    const byteSize = statSync(options.outputPath).size
    const summary = {
      outputPath: options.outputPath,
      byteSize,
      viewport: options.viewport,
      ...(options.command === "gif"
        ? {
            frameCount: options.frameCount,
            framesPerSecond: options.framesPerSecond,
          }
        : {}),
      errorCount: collector.errors.length,
      errors: collector.errors,
    }
    console.log(JSON.stringify(summary, null, 2))

    if (collector.errors.length > 0 && !options.allowConsoleErrors) {
      process.exitCode = 1
    }
  } finally {
    if (temporaryFramesDirectory) {
      rmSync(temporaryFramesDirectory, { recursive: true, force: true })
    }
    if (browser) {
      await browser.close()
    }
    if (staticServer) {
      await staticServer.close()
    }
  }
}

const isDirectExecution =
  process.argv[1] !== undefined
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectExecution) {
  runCapture().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
