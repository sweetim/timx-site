import NavBar from "./_components/nav-bar"

export default function DeveloperLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-dev-canvas">
      <NavBar />
      <main className="developer-scrollbar relative flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
