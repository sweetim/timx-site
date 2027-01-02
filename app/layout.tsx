import { GoogleAnalytics } from "@next/third-parties/google"
import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque, Cinzel, Mali } from "next/font/google"
import opengraph from "@/app/opengraph.jpg"
import "./globals.css"

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

const mali = Mali({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mali",
})

const bricolageGrotesque = Bricolage_Grotesque({
  weight: ["500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-bricolage",
})

const cinzel = Cinzel({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-cinzel",
})

export const metadata: Metadata = {
  metadataBase: new URL("https://timx.co"),
  title: {
    default: "Swee Tim Ho (Tim) — Robotics, AI & Dev Tools | timx",
    template: "%s | timx",
  },
  description:
    "Swee Tim Ho (Tim) — Tokyo robotics & AI engineer. Built Japan's first public-road delivery robots, enterprise GenAI platforms, and free browser dev tools.",
  alternates: { canonical: "https://timx.co" },
  icons: {
    icon: "/favicon.ico",
    apple: "/timx-logo.png",
  },
  openGraph: {
    type: "website",
    url: "https://timx.co",
    siteName: "timx",
    title: "Swee Tim Ho (Tim) — Robotics, AI & Dev Tools | timx",
    description:
      "Swee Tim Ho (Tim) — Tokyo robotics & AI engineer. Built Japan's first public-road delivery robots, enterprise GenAI platforms, and free browser dev tools.",
    images: [
      {
        url: opengraph.src,
        width: opengraph.width,
        height: opengraph.height,
        alt: "Swee Tim Ho (Tim) — Robotics, AI & Free Developer Tools on timx",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${mali.className} ${mali.variable} ${bricolageGrotesque.variable} ${cinzel.variable} h-full antialiased`}
    >
      <body className="h-full">
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && (
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
        )}
        {children}
      </body>
    </html>
  )
}
