import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import QrStream from "./_components/qr-stream"

const pagePath = "/developer/qr-stream"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Transfer files offline across air-gapped devices by encoding files into animated QR code streams and scanning them back via camera or video in your browser."

export const metadata: Metadata = buildPageMetadata({
  title: "QR Code File Transfer — Air-Gapped QR Stream",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/qr-stream-og.jpg",
  openGraphImageAlt:
    "QR Stream air-gapped file transfer tool encoding files into animated QR code video streams",
})

export default function QrStreamPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "QR Stream", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="QR Stream"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/qr-stream-og.jpg"
        featureList={[
          "Split any file into indexed JSON-envelope QR code frames locally",
          "Play looping animated QR streams with adjustable 1 to 10 fps frame rate",
          "Export animated QR code streams as downloadable WebM video files",
          "Scan live QR streams with a device camera or decode from recorded video",
          "Out-of-order frame assembly with byte-size verification and missing-frame tracking",
        ]}
      />
      <QrStream />
      <ToolGuideSection
        identifier="qr-stream-guide"
        heading="About Air-Gapped QR Code File Transfer (QR Stream)"
        overview="Move configuration files, SSH public keys, certificates, or small archives between devices when Wi-Fi, Bluetooth, USB drives, and cloud storage are unavailable. QR Stream splits a file into ~700-byte frames with a metadata header, plays them as an animated QR stream, and lets the receiving device reconstruct the exact original file via camera or recorded video."
        privacyNote="Runs 100% locally in your browser — files never touch a network or server"
        highlights={[
          {
            title: "Looped optical streaming",
            description:
              "Adjust playback speed from 1 to 10 fps and loop continuously so the receiver can catch any missed frames without restarting from frame 1.",
          },
          {
            title: "Live camera or video decode",
            description:
              "Point a phone or laptop camera directly at the sender's screen, or record a short video and upload it locally into Decode mode.",
          },
          {
            title: "Byte-verified reassembly",
            description:
              "Frames can arrive in any order; once the header and every chunk are captured, QR Stream verifies total byte length and restores the original filename and MIME type.",
          },
        ]}
        steps={[
          "On the sending device, open Encode mode, choose a file, and press Play (or export a WebM video).",
          "On the receiving device, open Decode mode and choose Live Camera or Video File.",
          "Hold the QR code stream in view until all frames reach 100%, then download the rebuilt file.",
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Does QR Stream require an internet connection to transfer files?",
            answer:
              "No. Once the page is loaded, both encoding and decoding run entirely offline in browser JavaScript with no server relay, Wi-Fi pairing, or Bluetooth required.",
          },
          {
            question: "What happens if the camera misses a frame during playback?",
            answer:
              "The decoder accepts frames in any order and displays which frame numbers are still missing. Leave Loop enabled on the sender and the missing frames are filled automatically on the next pass.",
          },
          {
            question: "What file size works best with QR code streams?",
            answer:
              "Small files from a few kilobytes up to a few hundred kilobytes (such as configs, keys, scripts, or small documents) transfer fastest. Lowering the frame rate to 3–5 fps improves camera focus on older devices.",
          },
        ]}
        relatedToolSlugs={["bitwise-visualizer", "image-editor", "json-viewer"]}
      />
    </>
  )
}
