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
    "Enter any GitHub username or sign in with GitHub to turn contribution history into a sunlit, interactive Townscaper-style 3D coastal town.",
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
        description="Enter any GitHub username or sign in with GitHub to visualize contribution history as an interactive Townscaper-style 3D coastal town and yearly contribution heatmap."
        url="https://timx.co/gitropolis"
        applicationCategory="DeveloperApplication"
        featureList={[
          "Procedural organic quad coastal archipelago built from all years of GitHub contributions or individual years",
          "Automatic Morning, Golden Hour, Twilight, and Dawn lighting cycle with glowing windows",
          "Animated build pop-in wave, shoreline foam rings, seagulls, smoke, and boats",
          "Switch between All years archipelago, individual years, classic contribution heatmaps, and PNG snapshots",
          "Read-only GitHub OAuth stored in a server-side httpOnly cookie",
        ]}
      />
      <Gitropolis landingContent={<LandingSection />} />
      <ToolSeoContent
        id="gitropolis-seo"
        heading="Interactive 3D GitHub Contribution Town"
        description="Use Gitropolis to explore your GitHub contribution history as a cozy, sunlit 3D archipelago inspired by Townscaper. Each year grows its own weekly pastel mini-island—or inspect any single year day-by-day—rising from pulsing shoreline foam as lighting cycles automatically from Morning through Golden Hour, Twilight, and Dawn, alongside a classic heatmap toggle."
        features={[
          "Sign in with GitHub OAuth to explore your contribution history as an interactive multi-year 3D archipelago.",
          "View all years combined as a coastal archipelago by default, switch to any single year, or toggle to Heatmap view.",
          "Keep your access token in a server-side httpOnly cookie, never exposed to browser JavaScript.",
        ]}
      />
    </>
  )
}
