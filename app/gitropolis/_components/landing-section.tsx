import { Building2, CalendarDays, Lock } from "lucide-react"

const features = [
  {
    icon: Building2,
    title: "Living coastal town",
    description: "Commits become houses, bridges, and courtyards.",
  },
  {
    icon: CalendarDays,
    title: "All years & heatmap toggle",
    description: "Browse every year in 3D or heatmap.",
  },
  {
    icon: Lock,
    title: "Private by design",
    description: "Read-only GitHub login. Tokens stay server-side.",
  },
]

export function LandingSection() {
  return (
    <div className="mb-5 text-center text-[#122033] sm:mb-6">
      <h1 className="font-display mb-1.5 text-3xl font-extrabold tracking-tight sm:mb-2 sm:text-4xl">
        Gitropolis
      </h1>
      <p className="mx-auto mb-4 max-w-lg text-sm leading-relaxed text-[#354f6b] sm:mb-6">
        Turn your GitHub contribution history into a sunlit, interactive 3D
        coastal town.
      </p>
      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="flex items-start gap-3 rounded-2xl border border-[#122033]/10 bg-white/60 p-3 text-left sm:block sm:p-4 sm:text-center"
          >
            <feature.icon
              className="mt-0.5 size-5 shrink-0 text-[#c7482d] sm:mx-auto sm:mt-0 sm:mb-2"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display mb-0.5 text-sm font-bold text-[#122033] sm:mb-1">
                {feature.title}
              </h2>
              <p className="text-xs leading-relaxed text-[#425b76]">
                {feature.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
