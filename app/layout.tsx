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
  variable: "--font-mali",
})

const bricolageGrotesque = Bricolage_Grotesque({
  weight: ["500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-bricolage",
})

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
})

export const metadata: Metadata = {
  metadataBase: new URL("https://timx.co"),
  title: {
    default: "Tim",
    template: "%s | timx",
  },
  description:
    "Free browser-based developer tools — JSON viewer, image editor, SQLite explorer, OpenAPI viewer, and more — built by Tim in Tokyo.",
  alternates: { canonical: "https://timx.co" },
  openGraph: {
    type: "website",
    url: "https://timx.co",
    siteName: "timx",
    title: "Tim — Robotics & AI Engineer in Tokyo",
    description:
      "Tokyo-based robotics and AI engineer. Pioneered Japan's first public-road delivery robots, now architecting global enterprise GenAI platforms and building free browser tools for developers.",
    images: [opengraph.src],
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
