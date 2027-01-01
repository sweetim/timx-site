import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { ToolSeoContent } from "@/app/developer/_components/seo-content"
import Gitropolis from "./_components/gitropolis"
import { LandingSection } from "./_components/landing-section"

export const metadata: Metadata = {
  title: "Gitropolis — 3D GitHub Contribution Town",
  description:
    "Sign in with GitHub to turn your contribution history into a sunlit, interactive Townscaper-style 3D coastal town—or explore the demo island live.",
  alternates: { canonical: "https://timx.co/gitropolis" },
  openGraph: {
    type: "website",
    siteName: "timx",
    title: "Gitropolis — 3D GitHub Contribution Town",
    description:
      "Turn your GitHub contribution history into a sunlit, interactive 3D coastal town with bell spires, canal bridges, twilight windows, and yearly heatmaps.",
    url: "https://timx.co/gitropolis",
    images: [
      {
        url: "/gitropolis-og.jpg",
        width: 1200,
        height: 630,
        alt: "Gitropolis — 3D GitHub Contribution Town",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gitropolis — 3D GitHub Contribution Town",
    description:
      "Turn your GitHub contribution history into a sunlit, interactive 3D coastal town with bell spires, canal bridges, twilight windows, and yearly heatmaps.",
    images: ["/gitropolis-og.jpg"],
  },
}

export default function GitropolisPage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: "https://timx.co" },
          { name: "Gitropolis", url: "https://timx.co/gitropolis" },
        ]}
      />
      <WebApplicationJsonLd
        name="Gitropolis"
        description="Sign in with GitHub to visualize your contribution history as an interactive Townscaper-style 3D coastal town and yearly contribution heatmap."
        url="https://timx.co/gitropolis"
        applicationCategory="DeveloperApplication"
        featureList={[
          "Procedural organic quad coastal town built from GitHub contributions",
          "Morning, Golden Hour, and Twilight lighting with glowing windows",
          "Animated build pop-in wave, shoreline foam rings, seagulls, smoke, and boats",
          "Switch across years, toggle to classic contribution heatmaps, and export PNG snapshots",
          "Read-only GitHub OAuth stored in a server-side httpOnly cookie",
        ]}
      />
      <Gitropolis landingContent={<LandingSection />} />
      <ToolSeoContent
        id="gitropolis-seo"
        heading="Interactive 3D GitHub Contribution Town"
        description="Use Gitropolis to explore your GitHub contribution history as a cozy, sunlit 3D island inspired by Townscaper. Days become pastel houses, bell spires, walled garden courtyards, and stone canal bridges rising from pulsing shoreline foam, with Morning, Golden Hour, and Twilight lighting presets plus a classic yearly heatmap toggle."
        features={[
          "Explore an interactive demo island immediately or sign in with GitHub OAuth.",
          "Switch across every year of your contribution history and toggle between 3D Town and Heatmap views.",
          "Keep your access token in a server-side httpOnly cookie, never exposed to browser JavaScript.",
        ]}
      />
    </>
  )
}
