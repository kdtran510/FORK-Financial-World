import { PlannerStamp } from '../ui/PlannerStamp'
import { useEffect, useRef } from 'react'
import { ForkLink } from '../forks/ForkActions'
import {
  ArrowUpRight,
  Briefcase,
  CarFront,
  Layers,
  Mail,
  Newspaper,
  X,
} from 'lucide-react'
import { DEGREE_TRACKS, getAcademicStatus } from '../../game/collegeTimeline'
import { getBlockingEvents } from '../../game/events'
import { summarizeSandbox } from '../../game/sandbox'
import type { SandboxState } from '../../game/sandbox'
import { getCashFlowBreakdown, signedMoney } from '../../game/sandboxEffects'
import { sandboxDollars } from '../../lib/finance'
import { getSeasonForMonth } from '../../rendering/seasons'
import type { SeasonId } from '../../rendering/seasons'
import type { SandboxBanner } from '../../types/worldEffects'
import { AnimatedCurrency } from '../ui/AnimatedCurrency'
import { GazetteClipping } from '../ui/FernwoodGazette'
import { WallCalendar } from '../ui/WallCalendar'

export function SimulateBar({
  run,
  season,
  advancing,
  open,
  onClose,
  banner,
  hasUnreadGazette = false,
  onOpenGazette,
  onEvents,
  onAdvance,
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
  onClose: () => void
  banner: SandboxBanner | null
  hasUnreadGazette?: boolean
  onOpenGazette?: () => void
  onEvents: (page: string) => void
  onAdvance: () => void
  onOpenJournal: () => void
  onInspectCar: () => void
  onNewRun: () => void
  onLaunchPostGrad?: () => void
  onDismissBanner: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true })
  }, [open])
  const blocked = getBlockingEvents(run).length > 0
  const count = run.events.pending.length
  const totals = summarizeSandbox(run)
  const flow = getCashFlowBreakdown(totals, run.profile)
  const month = run.lastMonth
  const academic = getAcademicStatus(run.monthsElapsed, run.profile.student)
  const activeSeason = season ?? getSeasonForMonth(run.monthsElapsed)
  const carBadge = run.car ? (run.car.balance === 0 ? 'Car paid off' : 'Car financed') : null
  const studentInfo = run.profile.student

  const flowLabel = flow.shortfallAmount > 0
    ? `Monthly shortfall of ${sandboxDollars(flow.shortfallAmount)}`
    : `Monthly cash flow: ${signedMoney(totals.cashFlow)}, living ${sandboxDollars(flow.livingAmount)}${flow.carMonthlyTotal > 0 ? `, car ${sandboxDollars(flow.carMonthlyTotal)}` : ''}`

  return (
    <section className={'simulate-bar' + (open ? ' is-open' : '')} data-season={activeSeason} aria-label="Sandbox simulation controls">
      <div className="simulate-bar-top">
        <WallCalendar
          monthsElapsed={run.monthsElapsed}
          termShortLabel={academic.shortLabel}
          season={activeSeason}
          advancing={advancing}
          blocked={blocked}
          onAdvance={onAdvance}
          title={`Age ${totals.age} · Month ${run.monthsElapsed}`}
        />
      </div>

      {!open && !advancing && <ForkLink hud />}
      {!open && count > 0 && !advancing && (
        <button className="island-mail" type="button" onClick={() => onEvents('pending')}>
          <Mail size={16} /> {count} pending {count === 1 ? 'event' : 'events'}
        </button>
      )}
      {banner && (
        <GazetteClipping
          banner={banner}
          onOpenEdition={onOpenGazette}
          onDismiss={onDismissBanner}
        />
      )}

      {open && (
        <div className="simulate-popdown">
          <header className="sim-heading">
            <PlannerStamp scene="simulate" />
            <div><span>Month {run.monthsElapsed} · {academic.termLabel}</span>
              <h2 ref={heading} tabIndex={-1}>Simulate</h2>
            </div>
            <button type="button" aria-label="Close Simulate" onClick={onClose}><X size={18}/></button>
          </header>
          {count > 0 && <button type="button" className="pending-review" disabled={advancing} onClick={() => onEvents('pending')}>
            <Mail size={16}/> {count} pending · {blocked ? 'Resolve before advancing' : 'Review events'}
          </button>}
          <div className="simulate-college-strip">
            <span>
              Age {totals.age}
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
                <span className="simulate-metric-label">Monthly cash flow</span>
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
                {totals.cashFlow < 0 ? `Shortfall ${sandboxDollars(-totals.cashFlow)}` : `Surplus ${sandboxDollars(totals.cashFlow)}`}
              </span>
            </div>

            {month ? (
              <details className="month-recap"><summary>Last month’s breakdown</summary><dl className="breakdown-grid">
                <div><dt>Last month income</dt><dd>{sandboxDollars(month.income)}</dd></div>
                <div><dt>Total expenses</dt><dd>{sandboxDollars(month.expenses)}</dd></div>
                {!!month.eventPayment && <div><dt>Event payments</dt><dd>{sandboxDollars(month.eventPayment)}</dd></div>}
                {month.carPayment > 0 && <div><dt>Loan payment</dt><dd>{sandboxDollars(month.carPayment)}</dd></div>}
                {month.interest > 0 && <div><dt>Loan interest</dt><dd>{sandboxDollars(month.interest)}</dd></div>}
                {month.carCosts > 0 && <div><dt>Car upkeep</dt><dd>{sandboxDollars(month.carCosts)}</dd></div>}
                <div><dt>Total debt</dt><dd>{sandboxDollars(totals.debt)}</dd></div>
              </dl></details>
            ) : (
              <p className="preview-copy">Advance a month to record your first Journal entry.</p>
            )}
          </div>

          {academic.isGraduated && !run.postGradStarted && onLaunchPostGrad && (
            <button type="button" className="text-button setup-start-btn" onClick={onLaunchPostGrad}>
              <Briefcase size={14} aria-hidden="true" />
              Accept First Post-Grad Job
            </button>
          )}

          <div className="island-deck-row">
            <ForkLink />
            {onOpenGazette && (
              <button
                type="button"
                className="gazette-trigger-btn"
                aria-label="Read The Fernwood Gazette"
                onClick={onOpenGazette}
                title="Open monthly newspaper & FRED summary"
              >
                <Newspaper size={14} aria-hidden="true" />
                <span>Gazette</span>
                {hasUnreadGazette && <span className="gazette-unread-dot" aria-label="New edition" />}
              </button>
            )}
            <button type="button" className="text-button" disabled={advancing} onClick={() => onEvents('deck')}>
              <Layers size={16} /> Scenario Deck
            </button>
            <button type="button" className="text-button" disabled={advancing} onClick={() => onEvents('settings')}>
              Events · {run.events.mode}
            </button>
          </div>
          {!run.car && (
            <button type="button" className="simulate-prompt" onClick={onInspectCar}>
              <CarFront size={14} aria-hidden="true" />
              <span>Compare car payments on the island</span>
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
