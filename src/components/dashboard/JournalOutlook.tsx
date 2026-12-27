import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { dollars, sandboxDollars } from '../../lib/finance'
import { deriveFredMacroModel } from '../../lib/macroAnalytics'
import type { FredDataset } from '../../lib/fredData'
import {
  BEHAVIOR_PROFILES,
  ESSENTIAL_EXPENSE_SHARE,
  JOB_DELAY_SCENARIOS,
  MAX_OUTLOOK_COST_RATE_PCT,
  OUTLOOK_YEARS,
  forecastSandboxOutlook,
  getJobSearchExpenses,
  getOutlookEventMode,
  normalizeOutlookCostRate,
} from '../../lib/sandboxOutlook'
import type { BehaviorProfile, SandboxOutlook, SandboxOutlookOptions } from '../../lib/sandboxOutlook'
import { getPostGradOffer } from '../../game/collegeTimeline'
import { EVENT_DRAW_CHANCE } from '../../game/events'
import type { SandboxState } from '../../game/sandbox'
import type { FredSource } from '../../game/useFredBenchmarks'
import './journal-outlook.css'

const behaviorDescriptions: Record<BehaviorProfile, string> = {
  Frugal: 'Favors lower total costs and less borrowing.',
  Balanced: 'Weighs total cost against keeping cash in reserve.',
  Flexible: 'Gives convenience and discretionary spending more weight within available terms.',
}

const compactDollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1,
})
const percent = (value: number) => `${Number(value.toFixed(1))}%`

function useOutlook(
  run: SandboxState, fred: FredDataset, behavior: BehaviorProfile, temporaryIncome: number,
  annualLivingCostPct: number, annualRentRenewalPct: number,
) {
  const [result, setResult] = useState<SandboxOutlook | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  useEffect(() => {
    let worker: Worker | undefined
    let active = true
    let fallbackTimer: number | undefined
    setStatus('loading')
    const request: SandboxOutlookOptions = {
      run,
      model: deriveFredMacroModel(fred),
      benchmarkApr: fred.series.fedFunds.latest,
      behavior,
      temporaryIncome,
      annualLivingCostPct,
      annualRentRenewalPct,
    }
    const showResult = (forecast: SandboxOutlook) => {
      if (!active) return
      setResult(forecast)
      setStatus('ready')
    }
    const calculateHere = () => {
      if (!active) return
      worker?.terminate()
      fallbackTimer = window.setTimeout(() => {
        try {
          showResult(forecastSandboxOutlook(request))
        } catch {
          setStatus('error')
        }
      }, 0)
    }
    const debounce = window.setTimeout(() => {
      try {
        worker = new Worker(new URL('../../lib/sandboxOutlook.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = ({ data }: MessageEvent<SandboxOutlook>) => {
          worker?.terminate()
          showResult(data)
        }
        worker.onerror = event => {
          event.preventDefault()
          calculateHere()
        }
        worker.postMessage(request)
      } catch {
        calculateHere()
      }
    }, 180)
    return () => {
      active = false
      window.clearTimeout(debounce)
      window.clearTimeout(fallbackTimer)
      worker?.terminate()
    }
  }, [run, fred, behavior, temporaryIncome, annualLivingCostPct, annualRentRenewalPct])
  return { result, status }
}

function OutlookChart({ forecast, year }: { forecast: SandboxOutlook; year: number }) {
  const allPoints = [...forecast.baseline.points, ...forecast.riskAdjusted.points]
  const rawMin = Math.min(0, ...allPoints.map(point => point.p10))
  const rawMax = Math.max(100, ...allPoints.map(point => point.p90))
  const extra = (rawMax - rawMin) * .06
  const min = rawMin - (rawMin < 0 ? extra : 0)
  const max = rawMax + extra
  const x = (index: number) => 51 + index * (363 / OUTLOOK_YEARS)
  const y = (value: number) => 13 + (max - value) / (max - min) * 124
  const rounded = (xs: number, ys: number) => `${xs.toFixed(2)},${ys.toFixed(2)}`
  const line = (scenario: SandboxOutlook['baseline']) => scenario.points.map(point => rounded(x(point.year), y(point.p50))).join(' ')
  const band = (scenario: SandboxOutlook['baseline']) => [
    ...scenario.points.map(point => rounded(x(point.year), y(point.p90))),
    ...scenario.points.slice().reverse().map(point => rounded(x(point.year), y(point.p10))),
  ].join(' ')
  const ticks = [rawMax, (rawMax + rawMin) / 2, rawMin]

  return <figure className="outlook-chart">
    <svg viewBox="0 0 435 161" aria-hidden="true" focusable="false">
      {ticks.map(value => <g key={value}>
        <line className="outlook-gridline" x1={x(0)} x2={x(OUTLOOK_YEARS)} y1={y(value)} y2={y(value)} />
        <text x={x(0) - 5} y={y(value) + 3.5} textAnchor="end">{compactDollars.format(value)}</text>
      </g>)}
      <polygon className="outlook-baseline-band" points={band(forecast.baseline)} />
      <polygon className="outlook-risk-band" points={band(forecast.riskAdjusted)} />
      <line className="outlook-year-marker" x1={x(year)} x2={x(year)} y1="13" y2="137" />
      <polyline className="outlook-baseline-line" points={line(forecast.baseline)} />
      <polyline className="outlook-risk-line" points={line(forecast.riskAdjusted)} />
      <circle className="outlook-baseline-point" cx={x(year)} cy={y(forecast.baseline.points[year].p50)} r="4" />
      <circle className="outlook-risk-point" cx={x(year)} cy={y(forecast.riskAdjusted.points[year].p50)} r="3" />
      {forecast.baseline.points.map(point => <text key={point.year} x={x(point.year)} y="155" textAnchor="middle">
        {point.label}
      </text>)}
    </svg>
    <figcaption className="outlook-chart-key">
      <span><i className="outlook-baseline-key" aria-hidden="true" />Baseline</span>
      <span><i className="outlook-risk-key" aria-hidden="true" />Risk-adjusted</span>
      <span>Lines show medians. Bands span the 10th–90th percentiles.</span>
    </figcaption>
  </figure>
}

function OutlookSummary({ forecast, year }: { forecast: SandboxOutlook; year: number }) {
  const scenarios = [
    { label: 'Baseline', result: forecast.baseline },
    { label: 'Risk-adjusted', result: forecast.riskAdjusted },
  ]
  return <div className="outlook-summary">
    {scenarios.map(({ label, result }) => {
      const point = result.points[year]
      return <section key={label} className="outlook-scenario">
        <h5>{label}</h5>
        <dl>
          <div><dt>Median net worth</dt><dd className="outlook-median">{dollars(point.p50)}</dd></div>
          <div><dt>10th–90th percentile</dt><dd>{dollars(point.p10)} to {dollars(point.p90)}</dd></div>
          <div className="outlook-shortfall"><dt>Any month with negative checking</dt><dd>{percent(result.checkingShortfallPct)}</dd></div>
          <div><dt>Negative checking at the end of year 5</dt><dd>{percent(result.endingNegativeCheckingPct)}</dd></div>
        </dl>
      </section>
    })}
  </div>
}

export function JournalOutlook({ run, fred, fredSource, children }: { run: SandboxState; fred: FredDataset; fredSource: FredSource; children?: ReactNode }) {
  const [behavior, setBehavior] = useState<BehaviorProfile>('Balanced')
  const [livingDraft, setLivingDraft] = useState('0')
  const [rentDraft, setRentDraft] = useState('0')
  const [incomeDraft, setIncomeDraft] = useState('0')
  const [year, setYear] = useState(OUTLOOK_YEARS)
  const temporaryIncome = Math.max(0, Number(incomeDraft) || 0)
  const annualLivingCostPct = normalizeOutlookCostRate(Number(livingDraft))
  const annualRentRenewalPct = normalizeOutlookCostRate(Number(rentDraft))
  const { result, status } = useOutlook(run, fred, behavior, temporaryIncome, annualLivingCostPct, annualRentRenewalPct)
  const headingId = useId()
  const incomeHintId = useId()
  const livingHintId = useId()
  const rentHintId = useId()
  const career = getPostGradOffer(run.profile.student)
  const mode = getOutlookEventMode(run.events.mode)
  const model = deriveFredMacroModel(fred)
  return <section className="journal-forecast" aria-labelledby={headingId}>
    <div className="showcase-card-head outlook-heading">
      <h4 id={headingId}>Five-year net worth outlook</h4>
      <span className="showcase-pill">Today&apos;s dollars</span>
    </div>
    <p className="journal-note">Both forecasts use your cost assumptions. The baseline assumes immediate employment after graduation. The risk-adjusted forecast also includes financial events and possible job-search delays.</p>
    <div className="outlook-controls">
      <fieldset className="outlook-profiles">
        <legend>Risk-adjusted behavior</legend>
        <div className="outlook-profile-buttons">
          {BEHAVIOR_PROFILES.map(profile => <button key={profile} type="button" className="journal-button" aria-pressed={behavior === profile} onClick={() => setBehavior(profile)}>{profile}</button>)}
        </div>
        <p className="journal-note">{behaviorDescriptions[behavior]}</p>
      </fieldset>
      <fieldset className="outlook-budget">
        <legend>Budget assumptions</legend>
        <button type="button" className="journal-button outlook-use-rates" onClick={() => {
          setLivingDraft(String(normalizeOutlookCostRate(model.expectedInflationPct)))
          setRentDraft(String(normalizeOutlookCostRate(fred.series.rentInflation.latest)))
        }}>Use FRED rates</button>
        <div className="outlook-budget-inputs">
          <label className="outlook-income">
            Annual living cost increase
            <span className="outlook-money-field">
              <input type="number" min="0" max={MAX_OUTLOOK_COST_RATE_PCT} step="0.01" inputMode="decimal"
                value={livingDraft} onChange={event => setLivingDraft(event.target.value)}
                onBlur={() => setLivingDraft(String(annualLivingCostPct))} aria-describedby={livingHintId} />
              <span aria-hidden="true">%</span>
            </span>
            <span className="journal-note" id={livingHintId}>Builds monthly on expenses outside student rent.</span>
          </label>
          <label className="outlook-income">
            Rent increase at renewal
            <span className="outlook-money-field">
              <input type="number" min="0" max={MAX_OUTLOOK_COST_RATE_PCT} step="0.01" inputMode="decimal"
                value={rentDraft} onChange={event => setRentDraft(event.target.value)}
                onBlur={() => setRentDraft(String(annualRentRenewalPct))} aria-describedby={rentHintId} />
              <span aria-hidden="true">%</span>
            </span>
            <span className="journal-note" id={rentHintId}>Applies every 12 months on a student lease.</span>
          </label>
          {!run.postGradStarted && <label className="outlook-income">
            Monthly job-search income
            <span className="outlook-money-field">
              <span aria-hidden="true">$</span>
              <input type="number" min="0" step="0.01" inputMode="decimal" value={incomeDraft}
                onChange={event => setIncomeDraft(event.target.value)} aria-describedby={incomeHintId} />
            </span>
            <span className="journal-note" id={incomeHintId}>Part-time pay or support until work starts.</span>
          </label>}
        </div>
      </fieldset>
    </div>
    <div className="outlook-results" aria-busy={status === 'loading'}>
      <p className="outlook-status" role="status">{status === 'loading' ? (result ? 'Updating outlook…' : 'Calculating paired forecasts…') : status === 'error' ? 'The outlook could not be calculated.' : `${result?.simulations} paired paths`}</p>
      {result && <>
        <OutlookChart forecast={result} year={year} />
        <label className="outlook-year">Compare net worth at <select value={year} onChange={event => setYear(Number(event.target.value))}>
          {result.baseline.points.map(point => <option key={point.year} value={point.year}>{point.label}</option>)}
        </select></label>
        <OutlookSummary forecast={result} year={year} />
        <p className="journal-note">The checking percentages cover all five years. Monthly bills use checking, and card payments can use other accounts.</p>
      </>}
    </div>
    <details className="journal-disclosure outlook-assumptions">
      <summary>Forecast assumptions</summary>
      <ul>
        <li>Both scenarios use the same monthly market draws. Today’s dollar values reflect {model.expectedInflationPct.toFixed(1)}% annual inflation from {fredSource === 'live' ? 'live' : 'bundled'} FRED data ({fred.asOf}).</li>
        <li>Risk-adjusted paths use {mode} event odds ({percent(EVENT_DRAW_CHANCE[mode] * 100)} in months eligible for a random draw). These are game settings. Installment offers use the {fred.series.fedFunds.latest.toFixed(2)}% FRED Fed Funds benchmark plus fictional lending premiums. The baseline starts with confirmed obligations.</li>
        {run.postGradStarted
          ? <li>Both paths keep your active career budget and existing installment plans.</li>
          : <>
            <li>College income and student-only events end at graduation. The {career.degreeLabel} career budget is {dollars(career.income)} income and {dollars(career.expenses)} expenses per month. Existing payment plans continue.</li>
            <li>Job-search scenarios use {JOB_DELAY_SCENARIOS.map(({ months, share }) => `${share}% ${months ? `${months} months` : 'immediate'}`).join(', ')}. During a delay, {sandboxDollars(getJobSearchExpenses(run))}/month covers essential costs ({Math.round(ESSENTIAL_EXPENSE_SHARE * 100)}% of career expenses), plus active payments. Your temporary income applies until the career starts.</li>
          </>}
        <li>Cost increases affect forecast bills separately from the purchasing-power adjustment.
          Living costs grow from today, including the unitemized career and job-search budgets.
          The rent increase applies to student dorm or apartment rent at renewal. Moving resets its clock.
          If an earlier move has no recorded start date, its renewal clock starts today.</li>
        <li>The FRED button fills the model’s inflation assumption and the latest rent CPI ({fred.series.rentInflation.latestDate}).
          These are scenario inputs. Your game balances and bills stay the same.</li>
      </ul>
    </details>
    {children}
  </section>
}
