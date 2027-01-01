import { Building2, CalendarDays, Lock } from "lucide-react"

const features = [
  {
    icon: Building2,
    title: "Living coastal town",
    description:
      "Your commits grow into pastel houses, bell spires, arched bridges, and garden courtyards on an organic island.",
  },
  {
    icon: CalendarDays,
    title: "All years & heatmap toggle",
    description:
      "Explore every year together as an archipelago of islands, zoom into any single year, or switch to classic heatmaps.",
  },
  {
    icon: Lock,
    title: "Private by design",
    description:
      "Sign in with GitHub OAuth. Your access token stays in a server-side httpOnly cookie and never reaches the browser.",
  },
]

export function LandingSection() {
  return (
    <div className="mb-6 text-center text-[#122033]">
      <h1 className="font-display mb-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
        Gitropolis
      </h1>
      <p className="mx-auto mb-6 max-w-lg text-sm leading-relaxed text-[#354f6b]">
        Turn your GitHub contribution history into a sunlit, interactive coastal
        town—or explore the live demo island first.
      </p>
      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-2xl border border-[#122033]/10 bg-white/60 p-4"
          >
            <feature.icon className="mx-auto mb-2 size-5 text-[#c7482d]" />
            <h2 className="font-display mb-1 text-sm font-bold text-[#122033]">
              {feature.title}
            </h2>
            <p className="text-xs leading-relaxed text-[#425b76]">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
