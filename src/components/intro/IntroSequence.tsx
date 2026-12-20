import { useCallback, useEffect, useRef, useState } from 'react'
import { INTRO_TIMING, getIntroPhase } from '../../game/appFlow.ts'
import type { IntroPhase } from '../../game/appFlow.ts'
import { getRealWorldSeason } from '../../rendering/seasons.ts'
import type { SeasonId } from '../../rendering/seasons.ts'
import { PixelSky } from '../world/PixelSky.tsx'
import './intro-menu.css'
import './opening.css'

export type IntroSequenceProps = {
  onComplete: () => void
  season?: SeasonId
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

export function IntroSequence({ onComplete, season = getRealWorldSeason() }: IntroSequenceProps) {
  const [reducedMotion, setReducedMotion] = useState(false)
  const [phaseState, setPhaseState] = useState<{ phase: IntroPhase; opacity: number; done: boolean }>(() =>
    getIntroPhase(0, false),
  )

  const completedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete
  const skipButtonRef = useRef<HTMLButtonElement>(null)

  const complete = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    onCompleteRef.current()
  }, [])

  useEffect(() => {
    const reduced = prefersReducedMotion()
    setReducedMotion(reduced)

    if (reduced) {
      setPhaseState({ phase: 'hold', opacity: 1, done: false })
      const timer = setTimeout(complete, INTRO_TIMING.reducedMotionMs)
      return () => clearTimeout(timer)
    }

    const startedAt = getNow()
    let frameId = 0

    const tick = () => {
      const elapsed = getNow() - startedAt
      const next = getIntroPhase(elapsed, false)
      setPhaseState(next)
      if (next.done) {
        complete()
        return
      }
      if (typeof requestAnimationFrame === 'function') {
        frameId = requestAnimationFrame(tick)
      }
    }

    setPhaseState(getIntroPhase(0, false))
    if (typeof requestAnimationFrame === 'function') {
      frameId = requestAnimationFrame(tick)
    }
    const fallbackTimer = setTimeout(complete, INTRO_TIMING.totalMs + 20)

    return () => {
      if (frameId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frameId)
      }
      clearTimeout(fallbackTimer)
    }
  }, [complete])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return

      if (event.key === 'Escape') {
        event.preventDefault()
        complete()
        return
      }

      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar' || event.code === 'Space') {
        if (event.target === skipButtonRef.current) return
        event.preventDefault()
        complete()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [complete])

  const stageOpacity = reducedMotion ? 1 : phaseState.opacity
  const stageScale = reducedMotion
    ? 1
    : phaseState.phase === 'fade-in'
      ? 0.94 + 0.06 * phaseState.opacity
      : 1

  return (
    <section
      className="intro-screen"
      data-screen="intro"
      data-phase={phaseState.phase}
      role="region"
      aria-label="FORK introduction"
    >
      <PixelSky transitionStartedAt={null} still={reducedMotion} season={season} />
      <div className="intro-backdrop" aria-hidden="true" />
      <div
        className="intro-stage"
        style={{
          opacity: stageOpacity,
          transform: `scale(${stageScale.toFixed(4)})`,
        }}
      >
        <div className="intro-crest" aria-hidden="true">
          <div className="intro-crest-frame">
            <span className="opening-glyph intro-brand-glyph">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className="intro-crest-blocks">
            <span />
            <span />
            <span />
          </div>
        </div>
        <h1 className="intro-wordmark">
          FORK<span className="brand-period">.</span>
        </h1>
        <p className="intro-subtitle">FERNWOOD ISLAND · FINANCIAL LITERACY</p>
      </div>
      <button
        ref={skipButtonRef}
        type="button"
        className="intro-skip"
        aria-label="Skip introduction"
        onClick={complete}
      >
        Skip
      </button>
    </section>
  )
}
