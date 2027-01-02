import { AlertCircle, ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function GitropolisUsernameNotFound() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-linear-to-b from-[#7cc0ee] via-[#b8ddf7] to-[#e8f1f4] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-[#122033]">
      <div className="w-full max-w-md rounded-3xl border border-[#122033]/14 bg-[#fffaf2]/90 p-6 text-center shadow-xl backdrop-blur-xl">
        <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-full bg-[#c94a38]/12 text-[#b43928]">
          <AlertCircle
            className="size-5"
            aria-hidden="true"
          />
        </div>
        <h1 className="font-display mb-2 text-2xl font-extrabold tracking-tight text-[#122033]">
          GitHub user not found
        </h1>
        <p className="mb-5 text-sm leading-relaxed text-[#425b76]">
          We couldn&apos;t find a public GitHub profile with that username.
          Check the spelling and try again.
        </p>
        <Link
          href="/gitropolis"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#d94b2b] px-5 py-2.5 text-sm font-semibold text-[#fffaf2] shadow-sm transition-colors hover:bg-[#b83b20]"
        >
          <ArrowLeft
            className="size-4"
            aria-hidden="true"
          />
          Try another username
        </Link>
      </div>
    </div>
  )
}
