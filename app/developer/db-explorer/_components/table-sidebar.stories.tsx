import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import TableSidebar from "./table-sidebar"
import type { TableInfo } from "./types"

const sampleTables: TableInfo[] = [
  { name: "users", columns: ["id", "name", "email", "role"], rowCount: 124 },
  { name: "projects", columns: ["id", "title", "status"], rowCount: 18 },
  { name: "events", columns: ["id", "kind", "payload"], rowCount: 4820 },
]

const meta = {
  title: "Developer/DB Explorer/TableSidebar",
  component: TableSidebar,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  args: {
    fileName: "sample.sqlite",
    tables: sampleTables,
    selectedTable: "users",
    onSelectTable: () => {},
    onOpenFilePicker: () => {},
    onCloseDb: () => {},
  },
  decorators: [
    (Story) => (
      <div className="flex h-96 overflow-hidden rounded-lg border border-dev-border bg-dev-canvas text-dev-text">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TableSidebar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const MobileDrawerWidth: Story = {
  args: {
    className: "h-full w-72 border-r border-dev-border",
  },
}
