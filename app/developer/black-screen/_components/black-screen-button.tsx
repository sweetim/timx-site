"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export default function BlackScreenButton() {
  const [active, setActive] = useState(false)
  const [showExitHint, setShowExitHint] = useState(false)
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearHintTimer = useCallback(() => {
    if (hintTimerRef.current !== null) {
      clearTimeout(hintTimerRef.current)
      hintTimerRef.current = null
    }
  }, [])

  const enter = useCallback(async () => {
    clearHintTimer()
    setActive(true)
    setShowExitHint(true)
    hintTimerRef.current = setTimeout(() => {
      setShowExitHint(false)
      hintTimerRef.current = null
    }, 2000)
    try {
      await document.documentElement.requestFullscreen()
    } catch {
      // fullscreen not supported or blocked — still show black
    }
  }, [clearHintTimer])

  const exit = useCallback(() => {
    clearHintTimer()
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    }
    setActive(false)
    setShowExitHint(false)
  }, [clearHintTimer])

  useEffect(() => {
    return () => clearHintTimer()
  }, [clearHintTimer])

  useEffect(() => {
    if (!active) return

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") exit()
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        clearHintTimer()
        setActive(false)
        setShowExitHint(false)
      }
    }

    document.addEventListener("keydown", handleKey)
    document.addEventListener("fullscreenchange", handleFullscreenChange)

    return () => {
      document.removeEventListener("keydown", handleKey)
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
    }
  }, [active, exit, clearHintTimer])

  if (!active) {
    return (
      <button
        type="button"
        onClick={enter}
        className="w-full sm:w-auto min-h-11 px-6 py-3 rounded-md bg-dev-text text-dev-canvas text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
      >
        Enter Full Black Screen
      </button>
    )
  }

  return (
    <button
      type="button"
      className="no-bounce fixed inset-0 z-50 h-dvh w-dvw bg-black cursor-none flex items-end justify-center pb-[max(2.5rem,env(safe-area-inset-bottom))]"
      onClick={exit}
      aria-label="Exit black screen"
    >
      {showExitHint ? (
        <span className="pointer-events-none rounded-full bg-white/10 px-3.5 py-1.5 text-xs text-white/60">
          Tap anywhere or press Escape to exit
        </span>
      ) : null}
    </button>
  )
}
