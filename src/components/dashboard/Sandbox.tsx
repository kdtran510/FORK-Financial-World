import { ForkButton } from '../forks/ForkActions'
import { buyCar, tradeInCar } from '../../game/sandbox'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUpRight, CheckCircle2, RefreshCw, Sparkles, Store } from 'lucide-react'
import { defaultFredDataset } from '../../data/fredBenchmarks'
import { trailGt } from '../../data/mock'
import {
  buildStudentProfile,
  DEGREE_TRACK_ORDER,
  DEGREE_TRACKS,
  getAcademicStatus,
  getPostGradOffer,
  GRADE_YEAR_ORDER,
  GRADE_YEARS,
  HOUSING_STYLE_ORDER,
  HOUSING_STYLES,
  SCHOOL_TYPE_ORDER,
  SCHOOL_TYPES,
} from '../../game/collegeTimeline'
import type { DegreeTrack, GradeYear, HousingStyle, SchoolType, StudentContext } from '../../game/collegeTimeline'
import { quoteCarPurchase, startSandbox, summarizeSandbox } from '../../game/sandbox'
import type { CarPurchase, SandboxProfile, SandboxState } from '../../game/sandbox'
import { getCashFlowBreakdown, signedMoney } from '../../game/sandboxEffects'
import { sandboxPresets } from '../../game/sandboxPresets'
import { dollars, sandboxDollars } from '../../lib/finance'
import type { FredDataset } from '../../lib/fredData'
import { compareAutoAprToFred, predictFredCalibratedGrowth } from '../../lib/macroAnalytics'
import type { SeasonId } from '../../rendering/seasons'
import type { CarListing } from '../../types/vehicle'
import { DEFAULT_CAR_VISUAL, listingVisual } from '../../types/vehicle'
import { Progress } from '../ui/display'
import { VoxelCarPreview } from './VoxelCarPreview'

type NumericProfileKey = Exclude<keyof SandboxProfile, 'student' | 'homeValue'>

const profileLabels: Record<NumericProfileKey, string> = {
  age: 'Starting age',
  checking: 'Checking',
  savings: 'Savings',
  investments: 'Investments',
  existingDebt: 'Student / existing debt',
  income: 'Monthly income',
  expenses: 'Monthly expenses including housing',
}

function safePreview(profile: SandboxProfile) {
  try {
    const totals = summarizeSandbox(startSandbox(profile))
    return { totals, flow: getCashFlowBreakdown(totals, profile) }
  } catch {
    return null
  }
}

const defaultStudent: StudentContext = sandboxPresets[0].profile.student ?? {
  gradeYear: 'freshman',
  schoolType: 'in_state',
  degreeTrack: 'stem',
  housingStyle: 'dorm',
}

export function SandboxSetup({ onStart, onCancel }: { onStart: (profile: SandboxProfile) => void; onCancel?: () => void }) {
  const [selectedId, setSelectedId] = useState<string>(sandboxPresets[0].id)
  const [student, setStudent] = useState<StudentContext>({ ...defaultStudent })
  const [profile, setProfile] = useState<SandboxProfile>({ ...sandboxPresets[0].profile })
  const [error, setError] = useState('')

  const preview = safePreview(profile)
  const academic = getAcademicStatus(0, student)
  const postGrad = getPostGradOffer(student)

  function pickPreset(id: string, nextProfile: SandboxProfile) {
    setSelectedId(id)
    if (nextProfile.student) setStudent({ ...nextProfile.student })
    setProfile({ ...nextProfile })
    setError('')
  }

  function updateStudent(patch: Partial<StudentContext>) {
    const nextStudent = { ...student, ...patch }
    setStudent(nextStudent)
    setSelectedId('custom')
    setProfile(buildStudentProfile(nextStudent))
    setError('')
  }

  function updateField(key: NumericProfileKey, raw: string) {
    const value = raw === '' ? 0 : Number(raw)
    setSelectedId('custom')
    setProfile(current => ({ ...current, [key]: value, student }))
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!safePreview(profile)) {
      setError('Enter a whole starting age and non-negative monetary amounts.')
      return
    }
    onStart({
      ...profile,
      student: {
        ...student,
        playerName: student.playerName?.trim() || undefined,
        schoolName: student.schoolName?.trim() || undefined,
      },
    })
  }

  return (
    <form className="sandbox-form" onSubmit={submit}>
      <p className="preview-copy">Set up your college student profile—pick a starter preset or choose your grade year, school, major, and housing.</p>

      <div className="preset-grid" role="group" aria-label="Starter profiles">
        {sandboxPresets.map(preset => {
          const active = selectedId === preset.id
          const cash = preset.profile.checking + preset.profile.savings
          const monthlyFlow = preset.profile.income - preset.profile.expenses
          return (
            <button
              key={preset.id}
              type="button"
              className={'preset-card tone-' + preset.tone}
              aria-pressed={active}
              onClick={() => pickPreset(preset.id, preset.profile)}
            >
              <div className="preset-card-head">
                <strong>{preset.name}</strong>
                <span>Age {preset.profile.age}</span>
              </div>
              <p>{preset.tagline}</p>
              <div className="preset-chips">
                <span>Cash {sandboxDollars(cash)}</span>
                <span>Debt {sandboxDollars(preset.profile.existingDebt)}</span>
                <span className={monthlyFlow >= 0 ? 'is-positive' : 'is-negative'}>
                  {signedMoney(monthlyFlow)}/mo
                </span>
              </div>
            </button>
          )
        })}
      </div>

      <section className="student-builder" aria-label="Student profile builder">
        <div className="student-builder-row">
          <span className="student-builder-label">Grade year</span>
          <div className="student-pill-group" role="group" aria-label="Grade year">
            {GRADE_YEAR_ORDER.map(grade => (
              <button
                key={grade}
                type="button"
                className="journal-button showcase-mini-btn"
                aria-pressed={student.gradeYear === grade}
                onClick={() => updateStudent({ gradeYear: grade as GradeYear })}
              >
                {GRADE_YEARS[grade].label}
              </button>
            ))}
          </div>
        </div>

        <div className="sandbox-fields">
          <label className="sandbox-field">
            <span>School type</span>
            <select
              value={student.schoolType}
              onChange={event => updateStudent({ schoolType: event.target.value as SchoolType })}
            >
              {SCHOOL_TYPE_ORDER.map(type => (
                <option key={type} value={type}>{SCHOOL_TYPES[type].label}</option>
              ))}
            </select>
          </label>
          <label className="sandbox-field">
            <span>Degree / major</span>
            <select
              value={student.degreeTrack}
              onChange={event => updateStudent({ degreeTrack: event.target.value as DegreeTrack })}
            >
              {DEGREE_TRACK_ORDER.map(track => (
                <option key={track} value={track}>{DEGREE_TRACKS[track].label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="sandbox-fields">
          <label className="sandbox-field">
            <span>School name (optional)</span>
            <input
              type="text"
              maxLength={40}
              placeholder="e.g. Fernwood State"
              value={student.schoolName ?? ''}
              onChange={event => setStudent(current => ({ ...current, schoolName: event.target.value }))}
            />
          </label>
          <label className="sandbox-field">
            <span>Housing</span>
            <select
              value={student.housingStyle}
              onChange={event => updateStudent({ housingStyle: event.target.value as HousingStyle })}
            >
              {HOUSING_STYLE_ORDER.map(style => (
                <option key={style} value={style}>{HOUSING_STYLES[style].label}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {preview && (
        <div className="setup-preview" aria-live="polite">
          <div className="setup-preview-head">
            <span>{academic.termLabel} · {academic.monthsRemaining} mo to grad</span>
            <span>Monthly flow: <strong className={preview.totals.cashFlow >= 0 ? 'tone-green' : 'tone-clay'}>{signedMoney(preview.totals.cashFlow)}/mo</strong></span>
          </div>
          <div className="setup-preview-head">
            <span>Net worth: <strong>{sandboxDollars(preview.totals.netWorth)}</strong></span>
            <span>Est. first job: <strong>{sandboxDollars(postGrad.income)}/mo</strong></span>
          </div>
          <div className={'cashflow-meter' + (preview.flow.shortfallAmount > 0 ? ' is-shortfall' : '')} aria-hidden="true">
            <span className="cashflow-seg is-living" style={{ width: `${preview.flow.livingPct}%` }} />
            {preview.flow.surplusPct > 0 && <span className="cashflow-seg is-surplus" style={{ width: `${preview.flow.surplusPct}%` }} />}
          </div>
        </div>
      )}

      <details className="sandbox-customizer">
        <summary>Customize exact starting numbers</summary>
        <div className="sandbox-fields">
          {(Object.keys(profileLabels) as NumericProfileKey[]).map(key => (
            <label className="sandbox-field" key={key}>
              <span>{profileLabels[key]}</span>
              <input
                required
                name={key}
                type="number"
                min="0"
                max={key === 'age' ? 120 : 1_000_000_000}
                step={key === 'age' ? 1 : 0.01}
                value={Number.isFinite(profile[key]) ? profile[key] : 0}
                onChange={event => updateField(key, event.target.value)}
              />
            </label>
          ))}
        </div>
      </details>

      {error && <p className="sandbox-alert" role="alert">{error}</p>}

      <div className="setup-actions">
        <button className="text-button setup-start-btn" type="submit">
          <Sparkles size={14} aria-hidden="true" />
          Start Simulation
        </button>
        {onCancel && (
          <button className="text-button" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

type DealMode = 'loan48' | 'loan60' | 'cash'

export function getCarDealDefaults(selectedListing: CarListing | null | undefined) {
  return {
    price: selectedListing?.avgPrice ?? trailGt.value,
    monthlyCosts: selectedListing?.monthlyCosts ?? (trailGt.fuel + trailGt.insurance + trailGt.upkeep),
  }
}

export function SandboxCar({
  run,
  fred = defaultFredDataset,
  season = 'summer',
  selectedListing,
  onPurchase,
  onTradeIn,
  onOpenMarketplace,
  onClearSelectedListing,
}: {
  run: SandboxState
  fred?: FredDataset
  season?: SeasonId
  selectedListing?: CarListing | null
  onPurchase: (purchase: CarPurchase) => void
  onTradeIn?: (purchase: CarPurchase) => void
  onOpenMarketplace?: () => void
  onClearSelectedListing?: () => void
}) {
  const { price: initialPrice, monthlyCosts: initialCosts } = getCarDealDefaults(selectedListing)
  const initialDown = selectedListing
    ? Math.min(initialPrice, Math.round(initialPrice * 0.15 / 250) * 250)
    : Math.max(0, Math.min(1500, Math.floor(run.checking / 250) * 250))
  const defaultApr = Number(fred.series.auto48.latest.toFixed(2))
  const [mode, setMode] = useState<DealMode>('loan48')
  const [price, setPrice] = useState<number>(initialPrice)
  const [downPayment, setDownPayment] = useState<number>(initialDown)
  const [annualRate, setAnnualRate] = useState<number>(defaultApr)
  const [termMonths, setTermMonths] = useState<number>(48)
  const [monthlyCosts, setMonthlyCosts] = useState<number>(initialCosts)

  const effectiveDown = mode === 'cash' ? price : downPayment
  const isTradeIn = Boolean(run.car && selectedListing)
  const oppCost = useMemo(
    () => ((!run.car || isTradeIn) && effectiveDown > 0
      ? predictFredCalibratedGrowth({ principal: effectiveDown, monthlyContribution: 0, years: 5, fred, realDollars: true, simulations: 200, seed: 77 }).forecast
      : null),
    [run.car, isTradeIn, effectiveDown, fred],
  )

  const car = run.car
  if (car && !selectedListing) {
    const ownedName = car.name ?? 'Trail GT'
    const paidAmount = Math.max(0, car.value - car.balance)
    const paidPct = car.value > 0 ? Math.min(100, Math.round((paidAmount / car.value) * 100)) : 100
    const paidOff = car.balance === 0

    return (
      <div className="lesson car-owned-card" aria-label="Your car">
        <div className="car-owned-head">
          <h3><CheckCircle2 size={15} aria-hidden="true" /> Owned {ownedName}</h3>
          <span className={'simulate-badge' + (paidOff ? ' is-gold' : '')}>
            {paidOff ? 'Paid off!' : `${car.monthsRemaining} mo left`}
          </span>
        </div>
        {car.visual && (
          <div className="car-deal-preview-mini">
            <VoxelCarPreview visual={car.visual} season={season} compact />
          </div>
        )}
        <div className="car-payoff-bar">
          <div className="car-payoff-meta">
            <span>Loan payoff progress</span>
            <strong>{paidPct}% equity</strong>
          </div>
          <Progress value={paidPct} label="Car loan payoff progress" tone={paidOff ? 'gold' : 'green'} />
        </div>
        <dl className="detail-stats">
          <div><dt>Car value</dt><dd>{sandboxDollars(car.value)}</dd></div>
          <div><dt>Remaining car debt</dt><dd>{sandboxDollars(car.balance)}</dd></div>
          <div><dt>Monthly ownership costs</dt><dd>{sandboxDollars(car.monthlyCosts)}</dd></div>
        </dl>
        {onOpenMarketplace && (
          <button type="button" className="text-button deal-marketplace-btn" onClick={onOpenMarketplace}>
            <Store size={14} aria-hidden="true" />
            <span>Shop / Trade In Car</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    )
  }

  function selectMode(nextMode: DealMode) {
    setMode(nextMode)
    if (nextMode === 'loan48') {
      setTermMonths(48)
      setAnnualRate(defaultApr)
      setDownPayment(current => (current >= price ? Math.min(2000, price) : current))
    } else if (nextMode === 'loan60') {
      setTermMonths(60)
      setAnnualRate(Number((defaultApr + 0.4).toFixed(2)))
      setDownPayment(current => (current >= price ? Math.min(2000, price) : current))
    } else {
      setDownPayment(price)
      setTermMonths(0)
      setAnnualRate(0)
    }
  }

  const activeName = selectedListing?.displayName ?? 'Trail GT'
  const activeVisual = selectedListing ? listingVisual(selectedListing) : DEFAULT_CAR_VISUAL

  const draft: CarPurchase = {
    price,
    downPayment: effectiveDown,
    annualRate: mode === 'cash' ? 0 : annualRate,
    termMonths: mode === 'cash' ? 0 : termMonths,
    monthlyCosts,
    name: activeName,
    visual: activeVisual,
  }
  const quote = quoteCarPurchase(draft)
  const currentTotals = summarizeSandbox(run)
  const tradeInEquity = isTradeIn && car ? Math.round((car.value - car.balance) * 100) / 100 : 0
  const netCashDue = Math.round((effectiveDown - tradeInEquity) * 100) / 100
  const cashBack = netCashDue < 0 ? Math.abs(netCashDue) : 0
  const effectiveCashRequired = Math.max(0, netCashDue)
  const shortfallAmount = Math.max(0, Math.round((effectiveCashRequired - run.checking) * 100) / 100)
  const shortfall = shortfallAmount > 0
  const remainingChecking = Math.round((run.checking - netCashDue) * 100) / 100
  const cashUsedPct = run.checking > 0 ? Math.min(100, Math.max(0, (effectiveCashRequired / run.checking) * 100)) : 100
  const oldMonthlyCar = isTradeIn ? currentTotals.carMonthlyTotal : 0
  const afterCashFlow = quote ? Math.round((currentTotals.cashFlow + oldMonthlyCar - quote.monthlyTotal) * 100) / 100 : currentTotals.cashFlow
  const downPct = price > 0 ? Math.round((effectiveDown / price) * 100) : 0
  const aprBenchmark = mode !== 'cash' ? compareAutoAprToFred(annualRate, fred) : null

  return (
    <div className="lesson car-deal-explorer">
      <div className="car-deal-selected-bar">
        <VoxelCarPreview visual={activeVisual} season={season} compact />
        <div className="car-deal-selected-meta">
          <span className="car-deal-selected-kicker">
            {isTradeIn ? 'Trade-In Replacement' : 'Selected Vehicle'}
          </span>
          <strong>{activeName}</strong>
          <div className="car-deal-selected-actions">
            {onOpenMarketplace && (
              <button type="button" className="journal-button showcase-mini-btn" onClick={onOpenMarketplace}>
                <Store size={12} aria-hidden="true" />
                Change Car
              </button>
            )}
            {selectedListing && onClearSelectedListing && (
              <button type="button" className="journal-button showcase-mini-btn" onClick={onClearSelectedListing}>
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <h3>{isTradeIn ? 'Trade-In vs. Loan Comparison' : 'Compare Cash vs. Loan'}</h3>
      {isTradeIn && <p>
        {`Apply ${sandboxDollars(tradeInEquity)} trade-in equity from your ${car?.name ?? 'Trail GT'} toward ${activeName}.`}
      </p>}

      <div className="deal-modes" role="group" aria-label="Payment option">
        <button type="button" className="journal-button" aria-pressed={mode === 'loan48'} onClick={() => selectMode('loan48')}>
          48-mo Loan
        </button>
        <button type="button" className="journal-button" aria-pressed={mode === 'loan60'} onClick={() => selectMode('loan60')}>
          60-mo Loan
        </button>
        <button type="button" className="journal-button" aria-pressed={mode === 'cash'} onClick={() => selectMode('cash')}>
          Pay Cash
        </button>
      </div>

      {quote && (
        <div className="showcase-hero-grid" aria-label="Vehicle costs">
          <div className="showcase-stat-box">
            <span>{cashBack ? 'Cash back' : 'Due at signing'}</span>
            <strong>{sandboxDollars(cashBack || effectiveCashRequired)}</strong>
          </div>
          <div className="showcase-stat-box">
            <span>Monthly with upkeep</span>
            <strong>{sandboxDollars(quote.monthlyTotal)}</strong>
          </div>
        </div>
      )}

      {mode !== 'cash' && (
        <label className="deal-slider-field">
          <div className="deal-slider-head">
            <span>Down payment</span>
            <strong>{sandboxDollars(effectiveDown)} ({downPct}%)</strong>
          </div>
          <input
            className="deal-slider"
            type="range"
            min={0}
            max={Math.max(0, price)}
            step={250}
            value={Math.min(effectiveDown, Math.max(0, price))}
            onChange={event => setDownPayment(Number(event.target.value))}
          />
        </label>
      )}

      {quote ? (
        <section className="deal-impact" aria-label="Purchase preview" aria-live="polite">
          <div className="impact-block">
            <div className="impact-row">
              <span>{isTradeIn ? (cashBack > 0 ? 'Cash back to checking' : 'Net cash due at signing') : 'Upfront cash due'}</span>
              <strong className={cashBack > 0 ? 'tone-green' : undefined}>
                {cashBack > 0 ? `+${sandboxDollars(cashBack)}` : sandboxDollars(effectiveCashRequired)}
              </strong>
            </div>
            <div className={'cashflow-meter' + (shortfall ? ' is-shortfall' : '')} aria-hidden="true">
              <span className={'cashflow-seg ' + (shortfall ? 'is-car' : 'is-living')} style={{ width: `${cashUsedPct}%` }} />
            </div>
            <p className={shortfall ? 'sandbox-alert' : 'impact-sub'}>
              {shortfall
                ? `Checking is short by ${sandboxDollars(shortfallAmount)}.`
                : `${sandboxDollars(remainingChecking)} in checking after ${isTradeIn ? 'swap' : 'purchase'}.`}
            </p>
          </div>

          <div className="impact-block">
            <div className="impact-row">
              <span>Monthly flow impact</span>
              <strong className={afterCashFlow < 0 ? 'tone-clay' : 'tone-green'}>
                {signedMoney(currentTotals.cashFlow)} → {signedMoney(afterCashFlow)}/mo
              </strong>
            </div>
            <p className="impact-sub">
              {quote.monthlyPayment > 0
                ? `${sandboxDollars(quote.monthlyPayment)} loan + ${sandboxDollars(monthlyCosts)} upkeep = ${sandboxDollars(quote.monthlyTotal)}/mo`
                : `${sandboxDollars(monthlyCosts)}/mo fuel, insurance & upkeep (no loan payment)`}
            </p>
            {aprBenchmark && (
              <p className="impact-sub">APR: {aprBenchmark.summary}.</p>
            )}
            {oppCost && (
              <p className="impact-opp-cost">
                5-yr real invested down payment: {dollars(oppCost.finalP10)}–{dollars(oppCost.finalP90)} (median {dollars(oppCost.finalP50)}).
              </p>
            )}
          </div>
        </section>
      ) : (
        <p className="sandbox-alert" role="alert">
          Enter a positive price, a down payment at or below price, and a term of at least 1 month when financing.
        </p>
      )}

      <details className="sandbox-customizer">
        <summary>Adjust price, APR &amp; upkeep</summary>
        <div className="sandbox-fields">
          <label className="sandbox-field">
            <span>Car price</span>
            <input type="number" min="1" max={1_000_000_000} step="100" value={price}
              onChange={event => setPrice(Number(event.target.value))} />
          </label>
          <label className="sandbox-field">
            <span>Down payment</span>
            <input type="number" min="0" max={1_000_000_000} step="100" value={effectiveDown} disabled={mode === 'cash'}
              onChange={event => setDownPayment(Number(event.target.value))} />
          </label>
          <label className="sandbox-field">
            <span>APR (%)</span>
            <input type="number" min="0" max="100" step="0.1" value={mode === 'cash' ? 0 : annualRate} disabled={mode === 'cash'}
              onChange={event => setAnnualRate(Number(event.target.value))} />
          </label>
          <label className="sandbox-field">
            <span>Loan term (months)</span>
            <input type="number" min="0" max="480" step="1" value={mode === 'cash' ? 0 : termMonths} disabled={mode === 'cash'}
              onChange={event => setTermMonths(Number(event.target.value))} />
          </label>
          <label className="sandbox-field">
            <span>Monthly upkeep</span>
            <input type="number" min="0" max={1_000_000_000} step="10" value={monthlyCosts}
              onChange={event => setMonthlyCosts(Number(event.target.value))} />
          </label>
        </div>
      </details>

      <button
        className="text-button deal-buy-btn"
        type="button"
        disabled={!quote || shortfall}
        onClick={() => (isTradeIn && onTradeIn ? onTradeIn(draft) : onPurchase(draft))}
      >
        {isTradeIn && <RefreshCw size={14} aria-hidden="true" />}
        <span>{isTradeIn ? `Trade In for ${activeName}` : `Buy ${activeName}`}</span>
      </button>
      {quote && !shortfall && <ForkButton title={isTradeIn?'Vehicle trade':'Vehicle purchase'}
        keep={isTradeIn?'Keep current car':'No car'} alternative={activeName} run={run}
        next={()=>isTradeIn?tradeInCar(run,draft):buyCar(run,draft)}/>}
    </div>
  )
}
