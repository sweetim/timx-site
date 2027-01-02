import { Info } from "lucide-react"
import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import BlackScreenButton from "./_components/black-screen-button"
import { LandingSection } from "./_components/landing-section"

const pagePath = "/developer/black-screen"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Launch a pure black fullscreen display in one click to spot stuck pixels, backlight bleed, dust, and smudges while cleaning your monitor or laptop screen."

export const metadata: Metadata = buildPageMetadata({
  title: "Pure Black Screen Fullscreen — Dead Pixel Test",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/black-screen-og.jpg",
  openGraphImageAlt:
    "Pure Black Screen Fullscreen tool for spotting dead pixels, stuck pixels, dust, and smudges",
})

export default function BlackScreenPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "Black Screen", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="Black Screen"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="UtilitiesApplication"
        screenshot="/black-screen-og.jpg"
        featureList={[
          "Instant pure black #000000 fullscreen display",
          "Spot stuck bright pixels and IPS backlight bleed",
          "Reveal surface dust, fingerprints, and smudges for cleaning",
          "One-click or Escape key exit with zero browser chrome",
        ]}
      />
      <div className="flex flex-col items-center justify-center min-h-full bg-dev-canvas p-4 sm:p-8">
        <div className="w-full max-w-2xl">
          <LandingSection />
          <div className="flex flex-col items-center">
            <BlackScreenButton />
            <p className="mt-4 flex items-center gap-1.5 text-xs text-dev-text-secondary">
              <Info className="size-3 shrink-0" />
              Tap anywhere or press Escape to exit
            </p>
          </div>
        </div>
      </div>
      <ToolGuideSection
        identifier="black-screen-guide"
        heading="About Pure Black Screen Fullscreen Tool"
        overview="Use a solid #000000 fullscreen canvas to inspect new monitors, OLED laptops, or external displays for stuck pixels, light bleed, and surface smudges without turning off your computer or installing a display utility."
        privacyNote="Runs 100% locally using the browser Fullscreen API"
        highlights={[
          {
            title: "Stuck pixel & bleed check",
            description:
              "A dark, uniform fullscreen makes permanently lit red, green, or blue subpixels and uneven edge glow stand out immediately.",
          },
          {
            title: "Safer screen cleaning",
            description:
              "Dust, lint, and fingerprints become much easier to see on a black display while preventing accidental clicks on open windows underneath.",
          },
          {
            title: "Instant entry & exit",
            description:
              "Enter fullscreen with a single click and exit anytime by tapping anywhere on the screen or pressing Escape.",
          },
        ]}
        steps={[
          "Click Enter Full Black Screen to fill your monitor with pure black.",
          "Inspect the display in a dim room for stuck pixels or backlight bleed, or gently wipe smudges with a microfiber cloth.",
          "Click anywhere or press Escape to return immediately to your desktop.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "What is the difference between a stuck pixel and a dead pixel?",
            answer:
              "A stuck pixel stays lit in red, green, blue, or white on a black background, making it easy to catch with a pure black screen. A dead pixel stays permanently black and shows up on a bright white or colored background.",
          },
          {
            question: "Does pure black turn off pixels on an OLED display?",
            answer:
              "Yes. On OLED monitors, phones, and laptops, pure #000000 pixels switch off completely, letting you inspect dust and reflections without unplugging the screen.",
          },
          {
            question: "How do I exit black screen mode?",
            answer:
              "Press the Escape key on your keyboard or click or tap anywhere on the screen to leave fullscreen immediately.",
          },
        ]}
        relatedToolSlugs={["image-editor", "og-preview", "qr-stream"]}
      />
    </>
  )
}
