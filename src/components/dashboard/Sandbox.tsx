import { useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2, Sparkles } from 'lucide-react'
import { trailGt } from '../../data/mock'
import { quoteCarPurchase, startSandbox, summarizeSandbox } from '../../game/sandbox'
import type { CarPurchase, SandboxProfile, SandboxState } from '../../game/sandbox'
import { getCashFlowBreakdown, signedMoney } from '../../game/sandboxEffects'
import { sandboxPresets } from '../../game/sandboxPresets'
import { sandboxDollars } from '../../lib/finance'
import { Progress } from '../ui/display'

const profileLabels: Record<keyof SandboxProfile, string> = {
  age: 'Starting age',
  checking: 'Checking',
  savings: 'Savings',
  investments: 'Investments',
  homeValue: 'Home value if owned',
  existingDebt: 'Existing debt',
  income: 'Monthly income',
  expenses: 'Regular monthly expenses',
}

function safePreview(profile: SandboxProfile) {
  try {
    const totals = summarizeSandbox(startSandbox(profile))
    return { totals, flow: getCashFlowBreakdown(totals, profile) }
  } catch {
    return null
  }
}

export function SandboxSetup({ onStart, onCancel }: { onStart: (profile: SandboxProfile) => void; onCancel?: () => void }) {
  const [selectedId, setSelectedId] = useState<string>(sandboxPresets[0].id)
  const [profile, setProfile] = useState<SandboxProfile>({ ...sandboxPresets[0].profile })
  const [error, setError] = useState('')

  const preview = safePreview(profile)

  function pickPreset(id: string, nextProfile: SandboxProfile) {
    setSelectedId(id)
    setProfile({ ...nextProfile })
    setError('')
  }

  function updateField(key: keyof SandboxProfile, raw: string) {
    const value = raw === '' ? 0 : Number(raw)
    setSelectedId('custom')
    setProfile(current => ({ ...current, [key]: value }))
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!safePreview(profile)) {
      setError('Enter a whole starting age and non-negative monetary amounts.')
      return
    }
    onStart(profile)
  }

  return (
    <form className="sandbox-form" onSubmit={submit}>
      <p className="preview-copy">Pick a starting profile or customize your own numbers, then advance months on Fernwood Island.</p>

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

      {preview && (
        <div className="setup-preview" aria-live="polite">
          <div className="setup-preview-head">
            <span>Starting net worth: <strong>{sandboxDollars(preview.totals.netWorth)}</strong></span>
            <span>Monthly flow: <strong className={preview.totals.cashFlow >= 0 ? 'tone-green' : 'tone-clay'}>{signedMoney(preview.totals.cashFlow)}/mo</strong></span>
          </div>
          <div className={'cashflow-meter' + (preview.flow.shortfallAmount > 0 ? ' is-shortfall' : '')} aria-hidden="true">
            <span className="cashflow-seg is-living" style={{ width: `${preview.flow.livingPct}%` }} />
            {preview.flow.surplusPct > 0 && <span className="cashflow-seg is-surplus" style={{ width: `${preview.flow.surplusPct}%` }} />}
          </div>
        </div>
      )}

      <details className="sandbox-customizer">
        <summary>Customize starting numbers</summary>
        <div className="sandbox-fields">
          {(Object.keys(profileLabels) as (keyof SandboxProfile)[]).map(key => (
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

export function SandboxCar({ run, onPurchase }: { run: SandboxState; onPurchase: (purchase: CarPurchase) => void }) {
  const defaultDown = Math.min(2000, Math.max(0, Math.floor(run.checking / 250) * 250))
  const [mode, setMode] = useState<DealMode>('loan48')
  const [price, setPrice] = useState<number>(trailGt.value)
  const [downPayment, setDownPayment] = useState<number>(defaultDown)
  const [annualRate, setAnnualRate] = useState<number>(5)
  const [termMonths, setTermMonths] = useState<number>(48)
  const [monthlyCosts, setMonthlyCosts] = useState<number>(trailGt.fuel + trailGt.insurance + trailGt.upkeep)

  const car = run.car
  if (car) {
    const paidAmount = Math.max(0, car.value - car.balance)
    const paidPct = car.value > 0 ? Math.min(100, Math.round((paidAmount / car.value) * 100)) : 100
    const paidOff = car.balance === 0

    return (
      <div className="lesson car-owned-card" aria-label="Your car">
        <div className="car-owned-head">
          <h3><CheckCircle2 size={15} aria-hidden="true" /> Owned Trail GT</h3>
          <span className={'simulate-badge' + (paidOff ? ' is-gold' : '')}>
            {paidOff ? 'Paid off!' : `${car.monthsRemaining} mo left`}
          </span>
        </div>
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
      </div>
    )
  }

  function selectMode(nextMode: DealMode) {
    setMode(nextMode)
    if (nextMode === 'loan48') {
      setTermMonths(48)
      setAnnualRate(5)
      setDownPayment(current => (current >= price ? Math.min(2000, price) : current))
    } else if (nextMode === 'loan60') {
      setTermMonths(60)
      setAnnualRate(5.5)
      setDownPayment(current => (current >= price ? Math.min(2000, price) : current))
    } else {
      setDownPayment(price)
      setTermMonths(0)
      setAnnualRate(0)
    }
  }

  const effectiveDown = mode === 'cash' ? price : downPayment
  const draft: CarPurchase = {
    price,
    downPayment: effectiveDown,
    annualRate: mode === 'cash' ? 0 : annualRate,
    termMonths: mode === 'cash' ? 0 : termMonths,
    monthlyCosts,
  }
  const quote = quoteCarPurchase(draft)
  const currentTotals = summarizeSandbox(run)
  const shortfallAmount = Math.max(0, Math.round((effectiveDown - run.checking) * 100) / 100)
  const shortfall = shortfallAmount > 0
  const remainingChecking = Math.round((run.checking - effectiveDown) * 100) / 100
  const cashUsedPct = run.checking > 0 ? Math.min(100, Math.max(0, (effectiveDown / run.checking) * 100)) : 100
  const afterCashFlow = quote ? Math.round((currentTotals.cashFlow - quote.monthlyTotal) * 100) / 100 : currentTotals.cashFlow
  const downPct = price > 0 ? Math.round((effectiveDown / price) * 100) : 0

  return (
    <div className="lesson car-deal-explorer">
      <h3>Compare Cash vs. Loan</h3>
      <p>Pick a payment option and adjust your down payment to see how it affects your cash and monthly budget.</p>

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
              <span>Upfront cash due</span>
              <strong>{sandboxDollars(effectiveDown)}</strong>
            </div>
            <div className={'cashflow-meter' + (shortfall ? ' is-shortfall' : '')} aria-hidden="true">
              <span className={'cashflow-seg ' + (shortfall ? 'is-car' : 'is-living')} style={{ width: `${cashUsedPct}%` }} />
            </div>
            <p className={shortfall ? 'sandbox-alert' : 'impact-sub'}>
              {shortfall
                ? `Checking is short by ${sandboxDollars(shortfallAmount)}.`
                : `${sandboxDollars(remainingChecking)} left in checking after purchase.`}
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
        onClick={() => onPurchase(draft)}
      >
        Buy Trail GT
      </button>
    </div>
  )
}
