import { useEffect } from 'react'
import { ArrowUpRight, Newspaper, RefreshCw, X } from 'lucide-react'
import type { GazetteActionTarget, GazetteEdition } from '../../game/gazette.ts'
import type { FredSource } from '../../game/useFredBenchmarks.ts'
import type { SandboxBanner } from '../../types/worldEffects.ts'

export function GazetteClipping({
  banner,
  onOpenEdition,
  onDismiss,
}: {
  banner: SandboxBanner
  onOpenEdition?: () => void
  onDismiss: () => void
}) {
  return (
    <div className={`gazette-clipping is-${banner.tone}`} role="status">
      <div className="gazette-clipping-main">
        <span className="gazette-kicker">The Gazette</span>
        <span className="gazette-clipping-text">{banner.text}</span>
      </div>
      <div className="gazette-clipping-actions">
        {onOpenEdition && (
          <button type="button" className="gazette-read-link" onClick={onOpenEdition}>
            Read edition
          </button>
        )}
        <button
          type="button"
          className="simulate-toast-close"
          aria-label="Dismiss notification"
          onClick={onDismiss}
        >
          <X size={13} />
        </button>
      </div>
    </div>
  )
}

export function FernwoodGazetteModal({
  edition,
  fredSource = 'snapshot',
  fredLoading = false,
  onRefreshFred,
  onAction,
  onClose,
}: {
  edition: GazetteEdition
  fredSource?: FredSource
  fredLoading?: boolean
  onRefreshFred?: () => void
  onAction?: (target: GazetteActionTarget) => void
  onClose: () => void
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="gazette-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <article
        className="gazette-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gazette-heading"
        data-season={edition.season}
      >
        <header className="gazette-masthead">
          <button
            type="button"
            className="camera-button gazette-close-btn"
            aria-label="Close The Fernwood Gazette"
            onClick={onClose}
          >
            <X size={16} />
          </button>
          <h2 id="gazette-heading">
            <Newspaper size={22} style={{ display: 'inline', marginRight: 8, verticalAlign: '-3px' }} aria-hidden="true" />
            {edition.masthead}
          </h2>
          <div className="gazette-meta-bar">
            <span>{edition.volLabel}</span>
            <span>{edition.dateLabel}</span>
            <span>{fredSource === 'live' ? 'Live FRED Wire' : 'Economic Desk'}</span>
          </div>
        </header>

        <div className="gazette-columns">
          <section className="gazette-lead" aria-label="Lead story">
            <span
              className={
                'diegetic-stamp'
                + (edition.leadTone === 'negative'
                  ? ' is-alert'
                  : edition.leadTone === 'milestone'
                    ? ' is-gold'
                    : '')
              }
            >
              {edition.leadTone === 'negative'
                ? 'Budget Alert'
                : edition.leadTone === 'milestone'
                  ? 'Island Milestone'
                  : 'Monthly Edition'}
            </span>
            <h3>{edition.leadHeadline}</h3>
            <p>{edition.leadDeck}</p>
          </section>

          <aside className="gazette-economy-box" aria-label="Economic bulletin">
            <div className="gazette-economy-head">
              <h4>Market Desk (FRED)</h4>
              {onRefreshFred && (
                <button
                  type="button"
                  className="journal-button showcase-mini-btn"
                  disabled={fredLoading}
                  aria-label="Refresh live FRED data"
                  onClick={onRefreshFred}
                >
                  <RefreshCw size={12} aria-hidden="true" />
                </button>
              )}
            </div>
            <dl className="gazette-economy-list">
              {edition.economyColumn.map(row => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>
                    {row.value}
                    {row.note && <small>{row.note}</small>}
                  </dd>
                </div>
              ))}
            </dl>
            <small className="journal-note">FRED release · {edition.asOf}</small>
          </aside>
        </div>

        {edition.briefs.length > 0 && (
          <section aria-label="Campus briefs">
            <h4 className="gazette-briefs-head" style={{ marginBottom: 7 }}>
              Around Fernwood Island
            </h4>
            <div className="gazette-briefs-grid">
              {edition.briefs.map(brief => (
                <div key={brief.id} className="gazette-brief-card">
                  <div>
                    <h5>{brief.title}</h5>
                    <p>{brief.detail}</p>
                  </div>
                  {brief.action && onAction && (
                    <button
                      type="button"
                      className="journal-button showcase-mini-btn"
                      onClick={() => {
                        onClose()
                        onAction(brief.action!)
                      }}
                    >
                      <span>{brief.actionLabel ?? 'Inspect'}</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  )
}
