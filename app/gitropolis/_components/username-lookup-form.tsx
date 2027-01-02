"use client"

import { AlertCircle, ArrowRight, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { type FormEvent, useState, useTransition } from "react"
import {
  isValidGithubUsername,
  normalizeGithubUsernameInput,
} from "../_lib/share"

type UsernameLookupFormProps = {
  defaultUsername?: string
  initialValidationError?: string | null
  forceSubmitting?: boolean
}

export function UsernameLookupForm({
  defaultUsername = "",
  initialValidationError = null,
  forceSubmitting = false,
}: UsernameLookupFormProps) {
  const router = useRouter()
  const [usernameInput, setUsernameInput] = useState(defaultUsername)
  const [validationError, setValidationError] = useState<string | null>(
    initialValidationError,
  )
  const [isTransitionPending, startTransition] = useTransition()
  const isSubmitting = forceSubmitting || isTransitionPending

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const normalizedUsername = normalizeGithubUsernameInput(usernameInput)
    if (!normalizedUsername) {
      setValidationError("Enter a GitHub username to explore its town.")
      return
    }
    if (!isValidGithubUsername(normalizedUsername)) {
      setValidationError(
        "Enter a valid GitHub username (letters, numbers, and single hyphens).",
      )
      return
    }

    setValidationError(null)
    startTransition(() => {
      router.push(`/gitropolis/${encodeURIComponent(normalizedUsername)}`)
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto w-full max-w-md"
    >
      <label
        htmlFor="gitropolis-username-input"
        className="sr-only"
      >
        GitHub username
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <div className="flex min-h-11 flex-1 items-center rounded-full border border-[#122033]/18 bg-white/90 pr-3 pl-4 shadow-xs transition-colors focus-within:border-[#d94b2b] focus-within:ring-2 focus-within:ring-[#d94b2b]/25">
          <span
            aria-hidden="true"
            className="mr-1.5 select-none text-sm font-semibold text-[#5d738c]"
          >
            @
          </span>
          <input
            id="gitropolis-username-input"
            name="username"
            type="text"
            value={usernameInput}
            onChange={(event) => {
              setUsernameInput(event.target.value)
              if (validationError !== null) {
                setValidationError(null)
              }
            }}
            placeholder="GitHub username"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="go"
            disabled={isSubmitting}
            aria-invalid={validationError !== null}
            aria-describedby={
              validationError ? "gitropolis-username-error" : undefined
            }
            className="min-h-11 w-full bg-transparent text-base text-[#122033] placeholder:text-[#5d738c] focus:outline-none sm:text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#d94b2b] px-5 py-2.5 text-sm font-semibold text-[#fffaf2] shadow-sm transition-colors hover:bg-[#b83b20] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Loading town…
            </>
          ) : (
            <>
              Explore town
              <ArrowRight
                className="size-4"
                aria-hidden="true"
              />
            </>
          )}
        </button>
      </div>
      {validationError ? (
        <p
          id="gitropolis-username-error"
          role="alert"
          className="mt-2 flex items-center justify-center gap-1.5 text-xs font-medium text-[#9d2d1f]"
        >
          <AlertCircle
            className="size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{validationError}</span>
        </p>
      ) : null}
    </form>
  )
}
