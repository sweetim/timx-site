import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import BitwiseVisualizer from "./_components/bitwise-visualizer"

const pagePath = "/developer/bitwise-visualizer"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Interactive bitwise calculator and binary visualizer for AND, OR, XOR, NOT, and bit shifts. Toggle 8, 16, 32, or 64-bit grids with synced hex and decimal."

export const metadata: Metadata = buildPageMetadata({
  title: "Bitwise Calculator & Visualizer — Hex, Bin & Shift",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/bitwise-visualizer-og.jpg",
  openGraphImageAlt:
    "Bitwise Calculator and Visualizer showing aligned hex, decimal, and binary bit grids",
})

export default function BitwiseVisualizerPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "Bitwise Visualizer", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="Bitwise Visualizer"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/bitwise-visualizer-og.jpg"
        featureList={[
          "AND, OR, XOR, NOT, and left/right bit shift operators",
          "Aligned binary bit grid grouped into 4-bit nibbles with hex labels",
          "8-bit, 16-bit, 32-bit, and 64-bit unsigned widths using BigInt",
          "Synchronized hexadecimal, decimal, and binary inputs",
          "Click or tap individual bit cells with changed-bit highlights",
        ]}
      />
      <BitwiseVisualizer />
      <ToolGuideSection
        identifier="bitwise-visualizer-guide"
        heading="About Bitwise Calculator & Visualizer"
        overview="Inspect bitmasks, hardware registers, network flags, and protocol headers visually. Enter any value in hexadecimal, decimal, or binary and watch every bit update across aligned 4-bit nibbles as you apply AND, OR, XOR, NOT, left shift, or right shift operations."
        privacyNote="Runs 100% locally in your browser using BigInt"
        highlights={[
          {
            title: "Nibble-aligned hex & binary view",
            description:
              "Every 4 bits are grouped beneath their matching hex digit so translating between 0x flags and binary positions takes a glance.",
          },
          {
            title: "8, 16, 32, and 64-bit precision",
            description:
              "Powered by JavaScript BigInt so full 64-bit unsigned integers stay exact without 32-bit truncation or floating-point rounding.",
          },
          {
            title: "Visual bit diff highlights",
            description:
              "Changed or differing bits between operands A, B, and the result are ringed in orange to verify masks and shift offsets quickly.",
          },
        ]}
        steps={[
          "Pick an 8, 16, 32, or 64-bit width and select an operator (AND, OR, XOR, NOT, SHL, SHR, or VALUE).",
          "Type a value into the Hex, Dec, or Bin field for Operand A and Operand B, or click individual bit cells directly.",
          "Read the live result in Hex, Dec, and Bin formats alongside the highlighted bit grid.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Does this bitwise calculator support full 64-bit values?",
            answer:
              "Yes. All masking, arithmetic, and shift calculations use BigInt, so 64-bit unsigned values up to 0xFFFFFFFFFFFFFFFF remain exact.",
          },
          {
            question: "How do I debug bitmasks or embedded register flags?",
            answer:
              "Set your register value as Operand A, set your mask as Operand B, and toggle between AND (extract bits), OR (set bits), and XOR (flip bits) while clicking individual bits to test combinations.",
          },
          {
            question: "What do the orange rings around bit cells mean?",
            answer:
              "For binary operators (AND, OR, XOR), orange rings highlight positions where Operand B differs from Operand A and where the result changed relative to Operand A.",
          },
        ]}
        relatedToolSlugs={["json-viewer", "qr-stream", "db-explorer"]}
      />
    </>
  )
}
