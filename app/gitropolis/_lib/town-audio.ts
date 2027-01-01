const PENTATONIC_FREQUENCIES = [
  261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25,
]

export class TownAudioController {
  private audioContext: AudioContext | null = null
  private muted = true

  isMuted(): boolean {
    return this.muted
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (!muted) {
      const context = this.ensureContext()
      if (context && context.state === "suspended") {
        void context.resume().catch(() => undefined)
      }
    }
  }

  playPlop(storyCount: number, volumeScale = 1) {
    if (this.muted) return
    const context = this.ensureContext()
    if (!context || context.state !== "running") return

    const now = context.currentTime
    const noteIndex = Math.max(
      0,
      Math.min(PENTATONIC_FREQUENCIES.length - 1, storyCount + 1),
    )
    const baseFrequency =
      PENTATONIC_FREQUENCIES[noteIndex] * (0.97 + Math.random() * 0.06)

    const oscillator = context.createOscillator()
    const harmonic = context.createOscillator()
    const gainNode = context.createGain()

    oscillator.type = "sine"
    oscillator.frequency.setValueAtTime(baseFrequency * 1.48, now)
    oscillator.frequency.exponentialRampToValueAtTime(
      baseFrequency,
      now + 0.045,
    )

    harmonic.type = "triangle"
    harmonic.frequency.setValueAtTime(baseFrequency * 2, now)

    const harmonicGain = context.createGain()
    harmonicGain.gain.setValueAtTime(0.18, now)
    harmonicGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)

    const peakGain = 0.08 * Math.max(0.2, Math.min(1, volumeScale))
    gainNode.gain.setValueAtTime(0.0001, now)
    gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.012)
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)

    oscillator.connect(gainNode)
    harmonic.connect(harmonicGain)
    harmonicGain.connect(gainNode)
    gainNode.connect(context.destination)

    oscillator.start(now)
    harmonic.start(now)
    oscillator.stop(now + 0.26)
    harmonic.stop(now + 0.26)
  }

  dispose() {
    if (this.audioContext) {
      void this.audioContext.close().catch(() => undefined)
      this.audioContext = null
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null
    if (!this.audioContext) {
      const AudioContextConstructor = window.AudioContext
      if (!AudioContextConstructor) return null
      this.audioContext = new AudioContextConstructor()
    }
    return this.audioContext
  }
}
