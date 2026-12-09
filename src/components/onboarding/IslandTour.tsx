import { useEffect } from 'react'
import { ArrowLeft, Compass, X } from 'lucide-react'
import { ISLAND_TOUR_STOPS } from '../../game/appFlow.ts'
import './onboarding.css'

export type IslandTourProps = {
  stepIndex: number
  onNext: () => void
  onBack: () => void
  onSkip: () => void
}

export function IslandTour({ stepIndex, onNext, onBack, onSkip }: IslandTourProps) {
  const safeIndex = Math.max(0, Math.min(ISLAND_TOUR_STOPS.length - 1, stepIndex))
  const stop = ISLAND_TOUR_STOPS[safeIndex]

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onSkip()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onSkip])

  return (
    <div className="island-tour-layer" data-tour-stop={stop.id}>
      <div className={'tour-beacon is-' + stop.id} aria-hidden="true">
        {stop.id === 'floating-signs' ? (
          <>
            <span className="tour-beacon-box is-left" />
            <span className="tour-beacon-box is-right" />
          </>
        ) : (
          <span className="tour-beacon-box" />
        )}
      </div>

      <section
        className="tour-card"
        data-testid="island-tour"
        role="dialog"
        aria-label="Island tour"
      >
        <div className="tour-card-top">
          <span className="tour-step-badge">
            <Compass size={14} aria-hidden="true" />
            <span>{stop.badge}</span>
          </span>
          <button
            type="button"
            className="tour-skip-btn"
            aria-label="Skip tour"
            onClick={onSkip}
          >
            <span>Skip tour</span>
            <X size={13} aria-hidden="true" />
          </button>
        </div>

        <h2 className="tour-title">{stop.title}</h2>
        <p className="tour-body">{stop.body}</p>

        <div className="tour-footer">
          <div className="tour-dots" aria-hidden="true">
            {ISLAND_TOUR_STOPS.map((item, idx) => (
              <span key={item.id} className={'tour-dot' + (idx === safeIndex ? ' is-active' : '')} />
            ))}
          </div>

          <div className="tour-actions">
            {safeIndex > 0 && (
              <button type="button" className="onboarding-secondary-btn is-compact" onClick={onBack}>
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <button type="button" className="onboarding-primary-btn is-compact" onClick={onNext}>
              <span>{stop.cta}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
