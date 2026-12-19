import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, FastForward, Sparkles } from 'lucide-react'
import { soundEngine } from '../../audio/soundEngine.ts'
import type { WelcomeCutsceneBeat } from '../../game/welcomeCutscene.ts'
import './onboarding.css'
import '../intro/opening.css'

function PixelGuidePortrait() {
  return (
    <svg
      className="cutscene-mentor-portrait"
      viewBox="0 0 28 28"
      width="74"
      height="74"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {/* Sky backdrop inside dialogue portrait */}
      <rect x="0" y="0" width="28" height="28" fill="#d9eefc" />
      <rect x="2" y="3" width="6" height="2" fill="#ffffff" />
      <rect x="19" y="5" width="5" height="2" fill="#ffffff" />

      {/* Ranger hat / warm academic cap */}
      <rect x="7" y="4" width="14" height="3" fill="#4f7c46" />
      <rect x="5" y="7" width="18" height="2" fill="#3a6133" />
      <rect x="12" y="5" width="4" height="2" fill="#e5b32e" />

      {/* Face */}
      <rect x="8" y="9" width="12" height="8" fill="#d8a274" />
      <rect x="16" y="9" width="4" height="8" fill="#c38a5e" />
      {/* Warm glasses / friendly eyes */}
      <rect x="9" y="11" width="4" height="3" fill="#33435c" />
      <rect x="10" y="12" width="2" height="1" fill="#ffffff" />
      <rect x="15" y="11" width="4" height="3" fill="#33435c" />
      <rect x="16" y="12" width="2" height="1" fill="#ffffff" />
      <rect x="13" y="12" width="2" height="1" fill="#33435c" />
      {/* Warm smile */}
      <rect x="12" y="15" width="4" height="1" fill="#8b5535" />

      {/* Scarf & campus vest */}
      <rect x="9" y="17" width="10" height="2" fill="#f3dfc0" />
      <rect x="7" y="19" width="14" height="9" fill="#6f4627" />
      <rect x="10" y="19" width="8" height="9" fill="#3c734e" />
      <rect x="13" y="21" width="2" height="3" fill="#e5b32e" />
    </svg>
  )
}

export type WelcomeCutsceneProps = {
  beats: readonly WelcomeCutsceneBeat[]
  beatIndex: number
  onBack: () => void
  onNext: () => void
  onSkip: () => void
}

export function WelcomeCutscene({
  beats,
  beatIndex,
  onBack,
  onNext,
  onSkip,
}: WelcomeCutsceneProps) {
  const beat = beats[beatIndex]
  const total = beats.length
  const dialogRef = useRef<HTMLDialogElement>(null)
  const advanceRef = useRef<HTMLButtonElement>(null)

  // Keep the camera sequence visible while the browser makes the island inert.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    advanceRef.current?.focus({ preventScroll: true })
    return () => dialog.close()
  }, [])

  const [visibleChars, setVisibleChars] = useState<number>(() => {
    if (typeof window === 'undefined') return beat?.text.length ?? 0
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return beat?.text.length ?? 0
    return 0
  })

  useEffect(() => {
    if (!beat) return
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisibleChars(beat.text.length)
      return
    }
    setVisibleChars(0)
    const timer = window.setInterval(() => {
      setVisibleChars(current => {
        if (current >= beat.text.length) {
          window.clearInterval(timer)
          return beat.text.length
        }
        const nextIndex = current + 1
        const ch = beat.text.charAt(current)
        if (ch && /\S/.test(ch) && nextIndex % 3 === 1) {
          soundEngine.playSfx('dialogueBlip')
        }
        return nextIndex
      })
    }, 20)
    return () => window.clearInterval(timer)
  }, [beat])

  const isTyping = beat ? visibleChars < beat.text.length : false
  const shownText = beat ? beat.text.slice(0, visibleChars) : ''
  const isFinalBeat = beatIndex + 1 >= total

  function handleAdvance() {
    if (!beat) return
    if (isTyping) {
      soundEngine.playSfx('tab')
      setVisibleChars(beat.text.length)
      return
    }
    soundEngine.playSfx(isFinalBeat ? 'confirm' : 'tab')
    onNext()
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        soundEngine.playSfx('back')
        onSkip()
        return
      }
      if (event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight') {
        const tag = (event.target as HTMLElement | null)?.tagName
        if (tag === 'BUTTON' && event.key !== 'ArrowRight') return
        event.preventDefault()
        if (!beat) return
        if (visibleChars < beat.text.length) {
          soundEngine.playSfx('tab')
          setVisibleChars(beat.text.length)
        } else {
          soundEngine.playSfx(isFinalBeat ? 'confirm' : 'tab')
          onNext()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [beat, isFinalBeat, onNext, onSkip, visibleChars])

  if (!beat) return null

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${beat.speaker} welcome dialogue`}
      onCancel={onSkip}
      className="welcome-cutscene-layer"
      data-testid="welcome-cutscene"
      data-cutscene-beat={beat.id}
      data-cutscene-shot={beat.shot}
    >
      <div className="cutscene-letterbox-top" aria-hidden="true" />
      <div className="cutscene-letterbox-bottom" aria-hidden="true" />

      <button
        type="button"
        className="cutscene-skip-btn"
        data-sfx="back"
        aria-label="Skip cutscene"
        onClick={onSkip}
      >
        <FastForward size={14} aria-hidden="true" />
        <span>Skip Cutscene</span>
      </button>

      <section
        className="cutscene-dialogue-box"
        onClick={handleAdvance}
      >
        <div className="cutscene-speaker-row">
          <span className="cutscene-speaker-plate">
            <Sparkles size={13} aria-hidden="true" />
            <span>{beat.speaker} · {beat.role}</span>
          </span>
          <span className="cutscene-beat-pill">{beatIndex + 1} / {total}</span>
        </div>

        <div className="cutscene-dialogue-main">
          <div className="cutscene-portrait-frame">
            <PixelGuidePortrait />
          </div>

          <div className="cutscene-text-col">
            <p className="cutscene-text" aria-live="polite">
              {shownText}
              {!isTyping && <span className="cutscene-caret" aria-hidden="true">▼</span>}
            </p>
          </div>
        </div>

        <div className="cutscene-footer">
          <div className="cutscene-dots" aria-hidden="true">
            {beats.map((item, idx) => (
              <span key={item.id} className={idx === beatIndex ? 'is-active' : idx < beatIndex ? 'is-done' : ''} />
            ))}
          </div>

          <div className="cutscene-actions">
            {beatIndex > 0 && (
              <button
                type="button"
                className="onboarding-secondary-btn cutscene-action-btn"
                data-sfx="tab"
                onClick={event => {
                  event.stopPropagation()
                  onBack()
                }}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              ref={advanceRef}
              className="onboarding-primary-btn cutscene-action-btn"
              data-sfx="none"
              onClick={event => {
                event.stopPropagation()
                handleAdvance()
              }}
            >
              <span>{isTyping ? 'Reveal' : beat.cta}</span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </dialog>
  )
}
