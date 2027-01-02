import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "timx — Free Online Developer Tools",
    short_name: "timx",
    description:
      "Free browser-based developer utilities and interactive 3D experiments built by Swee Tim Ho (Tim) in Tokyo.",
    start_url: "/",
    display: "standalone",
    background_color: "#fffaf2",
    theme_color: "#122033",
    icons: [
      {
        src: "/timx-logo.png",
        sizes: "any",
        type: "image/png",
      },
    ],
  }
}
