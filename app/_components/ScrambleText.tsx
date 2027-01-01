"use client"

import { motion } from "motion/react"
import { useEffect, useMemo, useState } from "react"

const SCRAMBLE_CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
const SCRAMBLE_INTERVAL_MILLISECONDS = 45
const BASE_RESOLVE_DELAY_MILLISECONDS = 180
const RESOLVE_STEP_MILLISECONDS = 55

function getRandomCharacter(): string {
  const randomIndex = Math.floor(Math.random() * SCRAMBLE_CHARACTERS.length)
  return SCRAMBLE_CHARACTERS[randomIndex]
}

type ScrambleState = {
  sourceText: string
  displayText: string
  resolvedIndices: Set<number>
  isScrambling: boolean
}

type ScrambleTextProps = {
  text: string
  className?: string
}

export default function ScrambleText({ text, className }: ScrambleTextProps) {
  const [scrambleState, setScrambleState] = useState<ScrambleState>(() => ({
    sourceText: text,
    displayText: text,
    resolvedIndices: new Set(),
    isScrambling: false,
  }))

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    if (prefersReducedMotion) {
      return
    }

    const characters = text.split("")
    const centerIndex = Math.floor(characters.length / 2)
    const resolveAtMilliseconds = characters.map(
      (_, characterIndex) =>
        BASE_RESOLVE_DELAY_MILLISECONDS
        + Math.abs(characterIndex - centerIndex) * RESOLVE_STEP_MILLISECONDS,
    )

    const currentCharacters = characters.map((character) =>
      character === " " ? " " : getRandomCharacter(),
    )
    const resolvedSet = new Set<number>()
    for (
      let characterIndex = 0;
      characterIndex < characters.length;
      characterIndex++
    ) {
      if (characters[characterIndex] === " ") {
        resolvedSet.add(characterIndex)
      }
    }

    const startTimestamp = performance.now()
    let lastUpdateTimestamp = -SCRAMBLE_INTERVAL_MILLISECONDS
    let animationFrameId = 0

    const handleFrame = (currentTimestamp: number) => {
      const elapsedMilliseconds = currentTimestamp - startTimestamp
      let hasNewlyResolvedCharacter = false

      for (
        let characterIndex = 0;
        characterIndex < characters.length;
        characterIndex++
      ) {
        if (resolvedSet.has(characterIndex)) continue
        if (elapsedMilliseconds >= resolveAtMilliseconds[characterIndex]) {
          currentCharacters[characterIndex] = characters[characterIndex]
          resolvedSet.add(characterIndex)
          hasNewlyResolvedCharacter = true
        }
      }

      const shouldUpdateFrame =
        hasNewlyResolvedCharacter
        || currentTimestamp - lastUpdateTimestamp
          >= SCRAMBLE_INTERVAL_MILLISECONDS

      if (shouldUpdateFrame) {
        for (
          let characterIndex = 0;
          characterIndex < characters.length;
          characterIndex++
        ) {
          if (resolvedSet.has(characterIndex)) continue
          currentCharacters[characterIndex] = getRandomCharacter()
        }
        lastUpdateTimestamp = currentTimestamp
        setScrambleState({
          sourceText: text,
          displayText: currentCharacters.join(""),
          resolvedIndices: new Set(resolvedSet),
          isScrambling: resolvedSet.size < characters.length,
        })
      }

      if (resolvedSet.size < characters.length) {
        animationFrameId = requestAnimationFrame(handleFrame)
      }
    }

    animationFrameId = requestAnimationFrame(handleFrame)

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [text])

  const targetEntries = useMemo(() => {
    const entries: { key: string; character: string; position: number }[] = []
    for (let position = 0; position < text.length; position++) {
      const character = text[position]
      entries.push({
        key: `${position}-${character}`,
        character,
        position,
      })
    }
    return entries
  }, [text])

  const activeState = scrambleState.sourceText === text ? scrambleState : null
  const displayCharacters = (activeState?.displayText ?? text).split("")
  const isScrambling = activeState?.isScrambling ?? false
  const resolvedIndices = activeState?.resolvedIndices

  return (
    <span
      className={className}
      aria-hidden="true"
    >
      {targetEntries.map((entry) => {
        const isResolved =
          !isScrambling || (resolvedIndices?.has(entry.position) ?? true)
        const visibleCharacter =
          displayCharacters[entry.position] ?? entry.character

        return (
          <span
            key={entry.key}
            className="relative inline-grid place-items-center"
          >
            <span
              className="invisible select-none whitespace-pre"
              aria-hidden="true"
            >
              {entry.character}
            </span>
            <motion.span
              className="col-start-1 row-start-1 whitespace-pre"
              initial={false}
              animate={
                isResolved ? { opacity: 1, y: 0 } : { opacity: 0.55, y: 1 }
              }
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {visibleCharacter}
            </motion.span>
          </span>
        )
      })}
    </span>
  )
}
