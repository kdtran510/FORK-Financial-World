import { useState } from 'react'
import type { FormEvent } from 'react'
import { accounts, trailGt } from '../../data/mock'
import { quoteCarPurchase, summarizeSandbox } from '../../game/sandbox'
import type { CarPurchase, SandboxProfile, SandboxState } from '../../game/sandbox'
import { sandboxDollars } from '../../lib/finance'

const example: SandboxProfile = {
  age: 25,
  checking: accounts.checking,
  savings: accounts.savings,
  investments: accounts.investments,
  homeValue: 0,
  existingDebt: accounts.debt,
  income: accounts.income,
  expenses: accounts.expenses,
}

const profileLabels: Record<keyof SandboxProfile, string> = {
  age: 'Starting age', checking: 'Checking', savings: 'Savings', investments: 'Investments',
  homeValue: 'Home value if owned', existingDebt: 'Existing debt', income: 'Monthly income', expenses: 'Regular monthly expenses',
}

function NumberField({ name, label, value, max, step = .01 }: {
  name: string; label: string; value: number; max?: number; step?: number
}) {
  return <label className="sandbox-field">
    <span>{label}</span>
    <input required name={name} type="number" min="0" max={max ?? 1_000_000_000} step={step} defaultValue={value} />
  </label>
}

function SandboxStats({ items }: { items: [string, number][] }) {
  return <dl className="detail-stats">
    {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{sandboxDollars(value)}</dd></div>)}
  </dl>
}

export function SandboxSetup({ onStart }: { onStart: (profile: SandboxProfile) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    onStart({
      age: Number(fields.get('age')),
      checking: Number(fields.get('checking')),
      savings: Number(fields.get('savings')),
      investments: Number(fields.get('investments')),
      homeValue: Number(fields.get('homeValue')),
      existingDebt: Number(fields.get('existingDebt')),
      income: Number(fields.get('income')),
      expenses: Number(fields.get('expenses')),
    })
  }

  return <form className="sandbox-form" onSubmit={submit}>
    <p className="preview-copy">Set your starting finances, then visit the car to compare a cash purchase with a loan. Include any current debt payments in regular expenses.</p>
    <div className="sandbox-fields">
      {Object.entries(profileLabels).map(([name, label]) => <NumberField key={name} name={name} label={label}
        value={example[name as keyof SandboxProfile]} step={name === 'age' ? 1 : .01} max={name === 'age' ? 120 : undefined} />)}
    </div>
    <button className="text-button" type="submit">Start Sandbox</button>
  </form>
}

export function SandboxOverview({ run, onAdvance, advancing }: { run: SandboxState; onAdvance: () => void; advancing: boolean }) {
  const totals = summarizeSandbox(run)
  const month = run.lastMonth
  const ageStatus = `Age ${totals.age} · ${run.monthsElapsed} ${run.monthsElapsed === 1 ? 'month' : 'months'} elapsed`

  return <>
    <div className="sandbox-month-controls">
      <p className="eyebrow" role="status">{ageStatus}</p>
      <button className="text-button" type="button" aria-disabled={advancing} onClick={onAdvance}>
        {advancing ? 'Advancing month…' : 'Advance month'}
      </button>
    </div>
    <div className="sandbox-overview-content">
      <SandboxStats items={[
        ['Checking', totals.checking], ['Net worth', totals.netWorth], ['Total debt', totals.debt], ['Monthly cash flow', totals.cashFlow],
      ]} />
      {totals.checking < 0 && <p className="sandbox-alert" role="status">Cash shortfall: {sandboxDollars(-totals.checking)}</p>}
      {month && <div className="lesson">
        <h3>Last month</h3>
        <SandboxStats items={[
          ['Income', month.income], ['Total expenses', month.expenses], ['Car payment', month.carPayment], ['Loan interest', month.interest],
          ['Car ownership costs', month.carCosts], ['Ending checking', month.closingChecking],
        ]} />
      </div>}
      {!run.car && <p className="preview-copy">Select the car on the island to try a purchase, or advance a month with your current finances.</p>}
    </div>
  </>
}

export function SandboxCar({ run, onPurchase }: { run: SandboxState; onPurchase: (purchase: CarPurchase) => void }) {
  const [draft, setDraft] = useState<CarPurchase | null>(null)
  const [error, setError] = useState('')
  const car = run.car

  if (car) return <div className="lesson" aria-label="Your car">
    <h3>Owned car</h3>
    <SandboxStats items={[
      ['Car value', car.value], ['Remaining car debt', car.balance], ['Monthly ownership costs', car.monthlyCosts],
    ]} />
  </div>

  const quote = draft ? quoteCarPurchase(draft) : null
  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const purchase: CarPurchase = {
      price: Number(fields.get('price')),
      downPayment: Number(fields.get('downPayment')),
      annualRate: Number(fields.get('annualRate')),
      termMonths: Number(fields.get('termMonths')),
      monthlyCosts: Number(fields.get('monthlyCosts')),
    }
    const valid = quoteCarPurchase(purchase)
    setDraft(valid ? purchase : null)
    setError(valid ? '' : 'Enter a positive price and a down payment at or below the price. A loan needs a term of at least one month.')
  }

  const shortfall = draft && draft.downPayment > run.checking
  return <div className="lesson">
    <h3>Try a car purchase</h3>
    <p>Set the down payment to the full price to pay cash. Checking available: {sandboxDollars(run.checking)}.</p>
    <form className="sandbox-form" onSubmit={preview} onChange={() => { setDraft(null); setError('') }}>
      <div className="sandbox-fields">
        <NumberField name="price" label="Car price" value={trailGt.value} />
        <NumberField name="downPayment" label="Down payment" value={2000} />
        <NumberField name="annualRate" label="Annual interest rate (%)" value={5} max={100} />
        <NumberField name="termMonths" label="Loan term (months)" value={48} step={1} max={480} />
        <NumberField name="monthlyCosts" label="Other monthly car costs" value={trailGt.fuel + trailGt.insurance + trailGt.upkeep} />
      </div>
      <button className="text-button" type="submit">Preview purchase</button>
    </form>
    {error && <p className="sandbox-alert" role="alert">{error}</p>}
    {draft && quote && <section className="sandbox-quote" aria-label="Purchase preview" aria-live="polite">
      <SandboxStats items={[
        ['Cash due now', draft.downPayment], ['Amount financed', quote.amountFinanced],
        ['Monthly loan payment', quote.monthlyPayment], ['Total monthly car costs', quote.monthlyTotal],
      ]} />
      {shortfall && <p className="sandbox-alert">Checking does not cover this down payment.</p>}
      <button className="text-button" type="button" disabled={Boolean(shortfall)} onClick={() => onPurchase(draft)}>Buy car</button>
    </section>}
  </div>
}
