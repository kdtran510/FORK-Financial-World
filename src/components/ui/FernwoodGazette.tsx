import { useEffect, useRef } from 'react'
import { ArrowUpRight, Newspaper, RefreshCw, X } from 'lucide-react'
import type { GazetteActionTarget, GazetteEdition } from '../../game/gazette.ts'
import type { FredSource } from '../../game/useFredBenchmarks.ts'
import type { SandboxBanner } from '../../types/worldEffects.ts'

/** A small, seasonal woodcut above the lead story. */
function GazetteSkyline() {
  return (
    <svg className="gazette-skyline" viewBox="0 0 176 40" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#ffdb84" d="M128 5h10v2h2v2h2v9h-2v2h-2v2h-10v-2h-2v-2h-2V9h2V7h2Z"/>
      <path fill="#fff6d6" d="M9 10h7V7h11v3h6v3H9ZM95 13h9v-3h8v3h8v2H95ZM149 6h10V4h8v4h-18Z"/>
      <path fill="#659399" d="M0 21h12v-4h15v4h7v3h18v3h50v-6h18v-3h12v4h17v-6h14v-3h13v27H0Z"/>
      <path fill="#346466" d="M0 24h20v3h15v-4h11v4h26v4h43v-4h18v-3h14v-3h15v-3h14v22H0Z"/>
      {/* Campus clock tower */}
      <path fill="#653a35" d="M55 39V23h15V11h14v12h16v16Z"/>
      <path fill="#ce7950" d="M57 26h40v13H57ZM71 12h11v22H71Z"/>
      <path fill="#244d59" d="M51 26l7-6h38l7 6ZM67 12l10-9 10 9Z"/>
      <path fill="#f8ca76" d="M76 1h2v5h-2ZM71 13h12v2H71ZM74 16h6v6h-6Z"/>
      <path fill="#183e4a" d="M77 17v2h2v1h-3v-3ZM74 30h6v9h-6Z"/>
      {[59,65,86,92].map(x => <rect key={x} x={x} y="29" width="3" height="5" fill="#ffe29b"/>)}
      {[24,118].map(x => <g key={x} transform={`translate(${x} 0)`}>
        <path fill="#e7a05f" d="M0 28h22v12H0Z"/>
        <path fill="#ad4140" d="M-3 30l8-9h12l8 9Z"/>
        <path fill="#ffe9ac" d="M3 32h4v4H3ZM15 32h4v4h-4Z"/>
        <path fill="#553238" d="M9 33h4v7H9Z"/>
      </g>)}
      {[1,12,44,98,106,141,153,165].map((x,i) =>
        <g key={x} transform={`translate(${x} ${i % 3 === 0 ? 0 : 5})`}>
          <path fill="#214944" d="M5 15h3v5h3v6h2v5h2v7H0v-7h2v-6h3Z"/>
          <path fill="var(--needles)" d="M5 14h3v6h2v4H4v3h4v4H0v-4h2v-6h3Z"/>
        </g>)}
      <path fill="var(--needles)" d="M0 37h37v2h35v-2h14v2h38v-2h52v3H0Z"/>
    </svg>
  )
}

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
        <span className="gazette-kicker"><Newspaper size={15} aria-hidden="true" /> The Gazette</span>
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
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const sheet = dialog.current!
    sheet.showModal()
    return () => sheet.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="gazette-sheet"
      aria-labelledby="gazette-heading"
      data-season={edition.season}
      onCancel={event => { event.preventDefault(); onClose() }}
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}
    >
      <header className="gazette-masthead">
        <div>
          <div className="gazette-meta-bar">
            <span>{edition.volLabel}</span>
            <span>{edition.dateLabel}</span>
          </div>
          <h2 id="gazette-heading">{edition.masthead}</h2>
        </div>
        <button type="button" className="gazette-close-btn" aria-label="Close The Fernwood Gazette" onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      <article className="gazette-pages">
        <div className="gazette-columns">
          <section className="gazette-lead" aria-label="Lead story">
            <GazetteSkyline />
            <span className="gazette-section" data-tone={edition.leadTone}>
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
                  className="gazette-refresh"
                  disabled={fredLoading}
                  aria-label="Refresh live FRED data"
                  onClick={onRefreshFred}
                >
                  <RefreshCw size={16} aria-hidden="true" />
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
            <small role="status">{fredLoading ? 'Refreshing FRED…' : `FRED ${fredSource === 'live' ? 'live' : 'snapshot'} · ${edition.asOf}`}</small>
          </aside>
        </div>

        {edition.briefs.length > 0 && (
          <section aria-label="Campus briefs">
            <h4 className="gazette-briefs-head">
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
                      className="gazette-action"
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
    </dialog>
  )
}
