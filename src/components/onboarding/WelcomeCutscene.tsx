import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, FastForward } from 'lucide-react'
import { soundEngine } from '../../audio/soundEngine.ts'
import type { WelcomeCutsceneBeat } from '../../game/welcomeCutscene.ts'
import './onboarding.css'
import '../intro/opening.css'

const chapterNames: Record<WelcomeCutsceneBeat['shot'], string> = {
  character: 'Welcome to Fernwood',
  'island-wide': 'Campus life',
  'bank-home': 'Home and banking',
  'car-tree': 'Cars and Growth Oak',
  'hero-overview': 'Your first month',
}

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
      <rect x="0" y="0" width="28" height="28" fill="#91d2de" />
      <rect x="2" y="3" width="6" height="2" fill="#ffffff" />
      <rect x="19" y="5" width="5" height="2" fill="#ffffff" />

      <path fill="#508374" d="M0 17H3V12H5V17H8V23H20V16H23V10H25V15H27V18H28V28H0Z"/>
      <path fill="#9ab959" d="M0 22H6V24H21V21H28V28H0Z"/>
      <path fill="#492f28" d="M7 8H21V17H19V19H9V17H7Z"/>
      <path fill="#a86b46" d="M6 12H8V15H6ZM20 12H22V15H20Z"/>
      {/* Ranger hat / warm academic cap */}
      <rect x="7" y="4" width="14" height="3" fill="#386859" />
      <rect x="5" y="7" width="18" height="2" fill="#204942" />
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
      <rect x="9" y="17" width="10" height="2" fill="#ffd178" />
      <rect x="7" y="19" width="14" height="9" fill="#6f4627" />
      <rect x="10" y="19" width="8" height="9" fill="#3c734e" />
      <path fill="#f5b655" d="M10 19H14V21H12V24H10Z"/>
      <path fill="#274e42" d="M16 19H18V28H16Z"/>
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

      <section className="cutscene-dialogue-box" onClick={handleAdvance}>
        <header className="cutscene-speaker-row">
          <div className="cutscene-portrait-frame"><PixelGuidePortrait /></div>
          <div>
            <span className="guide-name">{beat.speaker} · {beat.role}</span>
            <h2>{chapterNames[beat.shot]}</h2>
          </div>
          <button
            type="button"
            className="cutscene-skip-btn"
            data-sfx="back"
            aria-label="Skip cutscene"
            onClick={event => {
              event.stopPropagation()
              onSkip()
            }}
          >
            <FastForward size={15} aria-hidden="true" /> Skip
          </button>
        </header>

        <p className="cutscene-text" aria-live="polite" aria-atomic="true">
          <span className="sr-only">{beat.text}</span>
          <span aria-hidden="true">{shownText}<span style={{visibility: 'hidden'}}>{beat.text.slice(visibleChars)}</span></span>
        </p>

        <div className="cutscene-footer">
          <div className="cutscene-dots">
            <span className="guide-count">{beatIndex + 1} / {total}</span>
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
              {!isTyping && !isFinalBeat && <ChevronRight size={15} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </section>
    </dialog>
  )
}
