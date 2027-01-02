import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import CoastalContoursBackground, {
  type CoastalContoursBackgroundProps,
} from "./CoastalContoursBackground"

function CoastalContoursPreview(properties: CoastalContoursBackgroundProps) {
  return (
    <section className="relative isolate min-h-170 overflow-hidden border-t border-[#122033]/10 bg-linear-to-b from-[#ebf2f7] via-[#f2ece1] to-[#f5efe4]">
      <CoastalContoursBackground {...properties} />
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-16 sm:px-8 sm:py-24">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-[-0.028em] text-[#122033] sm:text-5xl">
            Things I&apos;ve Built
          </h2>
          <p className="mt-3 max-w-xl text-base leading-7 text-[#344a63]">
            Interactive projects, iOS apps, and free browser tools I&apos;ve
            built.
          </p>
        </div>

        <div
          data-coastal-obstacle=""
          className="rounded-2xl border border-[#122033]/12 bg-[#fffdf8] p-6 shadow-[0_1px_2px_rgba(18,32,51,0.04),0_12px_30px_-16px_rgba(18,32,51,0.11)] sm:p-10"
        >
          <p className="font-display text-2xl font-bold tracking-[-0.02em] text-[#122033]">
            Gitropolis
          </p>
          <p className="mt-2 max-w-md text-base leading-7 text-[#344a63]">
            Turn a year of your GitHub commits into a sunlit 3D coastal town you
            can orbit, share, and export.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div
            data-coastal-obstacle=""
            className="rounded-2xl border border-[#122033]/12 bg-[#fffdf8] p-6 shadow-[0_1px_2px_rgba(18,32,51,0.04),0_12px_30px_-16px_rgba(18,32,51,0.11)]"
          >
            <p className="font-display text-xl font-bold text-[#122033]">
              Catania Board Game
            </p>
            <p className="mt-2 text-sm leading-6 text-[#344a63]">
              Handcrafted hex-island strategy board game with solo AI,
              pass-and-play, and shared-table QR multiplayer.
            </p>
          </div>
          <div
            data-coastal-obstacle=""
            className="rounded-2xl border border-[#122033]/12 bg-[#fffdf8] p-6 shadow-[0_1px_2px_rgba(18,32,51,0.04),0_12px_30px_-16px_rgba(18,32,51,0.11)]"
          >
            <p className="font-display text-xl font-bold text-[#122033]">
              Vispark - Summarize Video
            </p>
            <p className="mt-2 text-sm leading-6 text-[#344a63]">
              AI app that turns long videos into scannable visual infographics
              and timestamped takeaways.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

const meta = {
  title: "Profile/CoastalContoursBackground",
  component: CoastalContoursPreview,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
} satisfies Meta<typeof CoastalContoursPreview>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {},
}

export const StaticReducedMotion: Story = {
  args: {
    staticTimeSeconds: 6.4,
  },
}

export const MobileViewport: Story = {
  args: {
    staticTimeSeconds: 6.4,
  },
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
}
