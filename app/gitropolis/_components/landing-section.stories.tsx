import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { LandingSection } from "./landing-section"

const meta = {
  title: "Developer/Gitropolis/LandingSection",
  component: LandingSection,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="flex min-h-dvh w-full items-center justify-center bg-linear-to-b from-[#7cc0ee] via-[#b8ddf7] to-[#e8f1f4] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-8">
        <div className="w-full max-w-2xl rounded-3xl border border-[#122033]/14 bg-[#fffaf2]/84 p-5 shadow-xl backdrop-blur-xl sm:p-8">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof LandingSection>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Mobile: Story = {
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-93.75">
        <Story />
      </div>
    ),
  ],
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
}
