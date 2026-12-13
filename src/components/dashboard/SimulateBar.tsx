import { ForkLink } from '../forks/ForkActions'
import {
  AlertTriangle,
  Layers, Mail,
  ArrowUpRight,
  Briefcase,
  CarFront,
  Flower2,
  Leaf,
  Play,
  Snowflake,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { DEGREE_TRACKS, getAcademicStatus } from '../../game/collegeTimeline'
import { getBlockingEvents } from '../../game/events'
import { summarizeSandbox } from '../../game/sandbox'
import type { SandboxState } from '../../game/sandbox'
import { getCashFlowBreakdown, signedMoney } from '../../game/sandboxEffects'
import { sandboxDollars } from '../../lib/finance'
import { SEASONS, getSeasonForMonth } from '../../rendering/seasons'
import type { SeasonId } from '../../rendering/seasons'
import type { SandboxBanner } from '../../types/worldEffects'
import { AnimatedCurrency } from '../ui/AnimatedCurrency'

export function SimulateBar({
  run,
  season,
  advancing,
  open,
  banner,
  onEvents,
  onAdvance,
  onToggle,
  onOpenJournal,
  onInspectCar,
  onNewRun,
  onLaunchPostGrad,
  onDismissBanner,
}: {
  run: SandboxState
  season?: SeasonId
  advancing: boolean
  open: boolean
  banner: SandboxBanner | null
  onEvents: (page: string) => void
  onAdvance: () => void
  onToggle: () => void
  onOpenJournal: () => void
  onInspectCar: () => void
  onNewRun: () => void
  onLaunchPostGrad?: () => void
  onDismissBanner: () => void
}) {
  const blocked = getBlockingEvents(run).length > 0
  const count = run.events.pending.length
  const totals = summarizeSandbox(run)
  const flow = getCashFlowBreakdown(totals, run.profile)
  const month = run.lastMonth
  const academic = getAcademicStatus(run.monthsElapsed, run.profile.student)
  const activeSeason = season ?? getSeasonForMonth(run.monthsElapsed)
  const seasonMeta = SEASONS[activeSeason]
  const SeasonIcon = activeSeason === 'autumn'
    ? Leaf
    : activeSeason === 'winter'
      ? Snowflake
      : activeSeason === 'spring'
        ? Flower2
        : Sun
  const carBadge = run.car ? (run.car.balance === 0 ? 'Car paid off' : 'Car financed') : null
  const studentInfo = run.profile.student

  const flowLabel = flow.shortfallAmount > 0
    ? `Monthly shortfall of ${sandboxDollars(flow.shortfallAmount)}`
    : `Monthly cash flow: ${signedMoney(totals.cashFlow)}, living ${sandboxDollars(flow.livingAmount)}${flow.carMonthlyTotal > 0 ? `, car ${sandboxDollars(flow.carMonthlyTotal)}` : ''}`

  return (
    <section className={'simulate-bar' + (open ? ' is-open' : '')} data-season={activeSeason} aria-label="Sandbox simulation controls">
      <div className="simulate-bar-top">
        <div
          className={`simulate-clock is-${activeSeason}`}
          data-season={activeSeason}
          role="status"
          title={`Age ${totals.age} · Month ${run.monthsElapsed} · ${seasonMeta.label}`}
        >
          <strong>{academic.shortLabel}</strong>
          <span className="clock-meta">Mo {run.monthsElapsed} ·</span>
          <span className={`season-chip is-${activeSeason}`} data-season={activeSeason}>
            <SeasonIcon size={11} aria-hidden="true" />
            <span>{seasonMeta.label}</span>
          </span>
        </div>

        <button
          type="button"
          className={'advance-button' + (advancing ? ' is-advancing' : '')}
          aria-disabled={advancing}
          onClick={onAdvance}
        >
          {advancing && <span className="advance-progress" aria-hidden="true" />}
          <Play size={13} fill="currentColor" aria-hidden="true" />
          <span>{advancing ? 'Passing…' : blocked ? 'Resolve event' : 'Advance month'}</span>
        </button>

        <button
          type="button"
          className="simulate-flow-pill simulate-toggle-btn"
          aria-expanded={open}
          onClick={onToggle}
          title="Toggle simulation overview"
        >
          <span className={totals.cashFlow < 0 ? 'tone-clay' : 'tone-green'}>
            {signedMoney(totals.cashFlow)}/mo
          </span>
        </button>
      </div>

      {!open && !advancing && <ForkLink hud />}
      {!open && count > 0 && !advancing && (
        <button className="island-mail" type="button" onClick={() => onEvents('pending')}>
          <Mail size={16} /> {count} pending {count === 1 ? 'event' : 'events'}
        </button>
      )}
      {banner && (
        <div className={`simulate-toast is-${banner.tone}`} role="status">
          {banner.tone === 'negative' ? <AlertTriangle size={14} aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
          <span>{banner.text}</span>
          <button type="button" className="simulate-toast-close" aria-label="Dismiss notification" onClick={onDismissBanner}>
            <X size={13} />
          </button>
        </div>
      )}

      {open && (
        <div className="simulate-popdown">
          <div className="island-deck-row">
            <ForkLink />
            <button type="button" className="text-button" disabled={advancing} onClick={() => onEvents('deck')}>
              <Layers size={16} /> Scenario Deck
            </button>
            <button type="button" className="text-button" disabled={advancing} onClick={() => onEvents('settings')}>
              Events · {run.events.mode}
            </button>
            {count > 0 && <button type="button" className="text-button" disabled={advancing} onClick={() => onEvents('pending')}>{count} pending</button>}
          </div>
          <div className="simulate-college-strip">
            <span>
              {academic.termLabel} · Age {totals.age}
              {studentInfo ? ` · ${studentInfo.schoolName || DEGREE_TRACKS[studentInfo.degreeTrack].label}` : ''}
            </span>
            <strong>
              {academic.isGraduated
                ? (run.postGradStarted ? 'Post-grad career active' : 'Graduated!')
                : `${academic.monthsRemaining} mo to grad`}
            </strong>
          </div>

          <div className="simulate-metrics">
            <div className={'simulate-metric' + (totals.checking < 0 ? ' is-alert' : '')}>
              <span className="simulate-metric-label">Checking</span>
              <AnimatedCurrency value={totals.checking} showDelta />
            </div>

            <div className="simulate-metric">
              <div className="simulate-metric-head">
                <span className="simulate-metric-label">Net worth</span>
                {carBadge && <span className={'simulate-badge' + (run.car?.balance === 0 ? ' is-gold' : '')}>{carBadge}</span>}
              </div>
              <AnimatedCurrency value={totals.netWorth} showDelta />
            </div>

            <div className="simulate-metric simulate-flow-metric">
              <div className="simulate-flow-head">
                <span className="simulate-metric-label">Monthly flow</span>
                <AnimatedCurrency
                  value={totals.cashFlow}
                  format={signedMoney}
                  suffix="/mo"
                  className={totals.cashFlow < 0 ? 'is-shortfall' : 'is-surplus'}
                />
              </div>
              <div className={'cashflow-meter' + (flow.shortfallAmount > 0 ? ' is-shortfall' : '')} role="img" aria-label={flowLabel}>
                <span className="cashflow-seg is-living" style={{ width: `${flow.livingPct}%` }} />
                {flow.carMonthlyTotal > 0 && <span className="cashflow-seg is-car" style={{ width: `${flow.carPct}%` }} />}
                {flow.surplusPct > 0 && <span className="cashflow-seg is-surplus" style={{ width: `${flow.surplusPct}%` }} />}
              </div>
            </div>
          </div>

          <div className="simulate-breakdown">
            <div className="cashflow-legend">
              <span><i className="legend-dot is-income" />Income {sandboxDollars(totals.income)}</span>
              <span><i className="legend-dot is-living" />Living {sandboxDollars(flow.livingAmount - totals.eventPayment)}</span>
              {totals.eventPayment > 0 && <span>Installments {sandboxDollars(totals.eventPayment)}</span>}
              {flow.carMonthlyTotal > 0 && <span><i className="legend-dot is-car" />Car {sandboxDollars(flow.carMonthlyTotal)}</span>}
              <span>
                <i className={'legend-dot ' + (totals.cashFlow < 0 ? 'is-car' : 'is-surplus')} />
                {totals.cashFlow < 0 ? `Shortfall ${sandboxDollars(-totals.cashFlow)}` : `Saved ${sandboxDollars(totals.cashFlow)}`}
              </span>
            </div>

            {month ? (
              <dl className="breakdown-grid">
                <div><dt>Last month income</dt><dd>{sandboxDollars(month.income)}</dd></div>
                <div><dt>Total expenses</dt><dd>{sandboxDollars(month.expenses)}</dd></div>
                {!!month.eventPayment && <div><dt>Event payments</dt><dd>{sandboxDollars(month.eventPayment)}</dd></div>}
                {month.carPayment > 0 && <div><dt>Loan payment</dt><dd>{sandboxDollars(month.carPayment)}</dd></div>}
                {month.interest > 0 && <div><dt>Loan interest</dt><dd>{sandboxDollars(month.interest)}</dd></div>}
                {month.carCosts > 0 && <div><dt>Car upkeep</dt><dd>{sandboxDollars(month.carCosts)}</dd></div>}
                <div><dt>Total debt</dt><dd>{sandboxDollars(totals.debt)}</dd></div>
              </dl>
            ) : (
              <p className="preview-copy">Advance your first month to track semester cash flow and graduation progress.</p>
            )}
          </div>

          {academic.isGraduated && !run.postGradStarted && onLaunchPostGrad && (
            <button type="button" className="text-button setup-start-btn" onClick={onLaunchPostGrad}>
              <Briefcase size={14} aria-hidden="true" />
              Accept First Post-Grad Job
            </button>
          )}

          {!run.car && (
            <button type="button" className="simulate-prompt" onClick={onInspectCar}>
              <CarFront size={14} aria-hidden="true" />
              <span>Inspect Trail GT on the island to compare Cash vs. Loan</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          )}

          <div className="breakdown-actions">
            <button type="button" className="text-button" onClick={onOpenJournal}>
              Open Field Journal <ArrowUpRight size={14} aria-hidden="true" />
            </button>
            <button type="button" className="text-button" onClick={onNewRun}>
              Change student setup
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
