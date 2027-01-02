import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import EditorInfoContent from "./_components/editor-info-content"
import ImageEditor from "./_components/image-editor"

const pagePath = "/developer/image-editor"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Free local browser image editor: remove backgrounds with Web Worker AI, crop with presets, scale, stitch screenshots, and export PNG, WebP, JPEG, or ICO."

export const metadata: Metadata = buildPageMetadata({
  title: "Online Image Editor — AI BG Remover, Crop & ICO",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/image-editor-og.jpg",
  openGraphImageAlt:
    "Online Image Editor with local AI background remover, cropper, scaler, screenshot stitcher, and ICO exporter",
})

export default function ImageEditorPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "Image Editor", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="Image Editor"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="MultimediaApplication"
        screenshot="/image-editor-og.jpg"
        featureList={[
          "AI background removal running locally in Web Workers",
          "Static color background removal with adjustable tolerance",
          "Rectangle and circle image cropping with aspect ratio presets",
          "Resize images by percentage or explicit pixel dimensions",
          "Stitch multiple screenshots horizontally or vertically into aligned frames",
          "Convert and export PNG, JPEG, WebP, and multi-size favicon ICO files",
        ]}
      />
      <ImageEditor infoContent={<EditorInfoContent />} />
      <ToolGuideSection
        identifier="image-editor-guide"
        heading="About Online Image Editor & Local AI Background Remover"
        overview="Prepare product screenshots, app icons, favicons, and transparent cutouts directly in your browser without uploading private assets to external cloud servers. Upload or paste once and switch freely between Background Remover, Crop, Screenshot Stitcher, Scale, and Export while keeping your workspace intact."
        privacyNote="100% local processing via Canvas API and Web Workers — your images never leave your device"
        highlights={[
          {
            title: "Local AI & color background removal",
            description:
              "Cut out subjects using an in-browser AI model running off the main thread in Web Workers, or remove solid color backdrops with adjustable tolerance.",
          },
          {
            title: "Crop, scale & screenshot stitcher",
            description:
              "Crop rectangles or transparent circles with 1:1, 4:3, and 16:9 presets, resize by percentage or exact pixels, or align multiple mobile screenshots into one frame.",
          },
          {
            title: "PNG, JPEG, WebP & favicon ICO export",
            description:
              "Convert between modern web formats with live file-size previews, quality controls, and standard ICO favicon sizes from 16×16 up to 256×256.",
          },
        ]}
        steps={[
          "Choose a tool from the left rail (Remove, Crop, Stitch, Scale, or Export).",
          "Drop, browse, or paste an image from your clipboard — uploaded sources stay shared across all tools.",
          "Adjust settings in the properties panel and copy to clipboard or download as PNG, JPEG, WebP, or ICO.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Are my images uploaded to a server for AI background removal?",
            answer:
              "No. The AI model downloads directly into your browser cache and runs locally inside a Web Worker, so your images remain on your machine.",
          },
          {
            question: "Can I create a favicon.ico file from a PNG or WebP image?",
            answer:
              "Yes. Switch to the Export tool, choose ICO as the output format, pick your target favicon size (16×16 through 256×256), and download an aspect-ratio-preserving .ico file.",
          },
          {
            question: "Will switching between Crop, Scale, and Export clear my image?",
            answer:
              "No. Every uploaded or pasted image is stored in the shared Source picker, so you can move seamlessly across tools without re-uploading.",
          },
          {
            question: "How does the Screenshot Stitcher handle different phone sizes?",
            answer:
              "Each screenshot is centered inside a uniform configurable frame without cropping or stretching, stacked horizontally or vertically with consistent spacing and optional background color.",
          },
        ]}
        relatedToolSlugs={["og-preview", "black-screen", "qr-stream"]}
      />
    </>
  )
}
