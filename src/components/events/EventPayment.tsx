import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, CircleCheck, CreditCard } from 'lucide-react'
import { previewEventDecision, previewEventNextMonth } from '../../game/events.ts'
import type { EventChoiceQuote, EventDecisionPreview, EventPayment as Payment, EventPlan } from '../../game/eventTypes.ts'
import type { SandboxState } from '../../game/sandbox.ts'
import { sandboxDollars as money } from '../../lib/finance.ts'
import { eventDate, EventLedger } from './EventDisplay.tsx'

const sources = [
  { id: 'checking', label: 'Checking' },
  { id: 'savings', label: 'Savings' },
  { id: 'investments', label: 'Investments' },
] as const

type Source = typeof sources[number]['id']
type Amounts = Record<Source, string>
const inCents = (value: number) => Math.round(value * 100)
const parseAmount = (value: string) => value.trim() === '' ? 0
  : /^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(value.trim()) ? Number(value) : NaN

function useCash(quote: EventChoiceQuote, available: readonly Source[]): Amounts {
  let due = inCents(quote.cost)
  const amounts: Amounts = { checking: '0', savings: '0', investments: '0' }
  for (const source of available) {
    const applied = Math.max(0, Math.min(due, inCents(quote.balanceAvailable[source])))
    amounts[source] = String(applied / 100)
    due -= applied
  }
  return amounts
}

export function InstallmentTerms({ plan }: { plan: EventPlan }) {
  return <EventLedger rows={[
    ['Amount financed', money(plan.principal)],
    ['Fixed APR', `${plan.annualRate.toFixed(2)}%`],
    ['Term', `${plan.termMonths} months`],
    ['Regular payment', money(plan.monthlyPayment)],
    ['Last payment', money(plan.finalPayment)],
    ['First payment', eventDate(plan.firstDueMonth)],
    ['Scheduled payoff', eventDate(plan.payoffMonth)],
    ['Total interest', money(plan.totalInterest)],
  ]} />
}

function allocationError(quote: EventChoiceQuote, payment: Payment, amountOver: number) {
  for (const { id, label } of sources) {
    if (!Number.isSafeInteger(inCents(payment[id]))) return `Enter a valid ${label.toLowerCase()} amount with up to two decimal places.`
    if (inCents(payment[id]) > inCents(quote.balanceAvailable[id])) return `${label} has only ${money(quote.balanceAvailable[id])} available.`
  }
  if (amountOver > 0) return `Reduce the selected funds by ${money(amountOver)}.`
  if (payment.financed <= 0) return ''
  if (quote.terms.length === 0) return `Add ${money(payment.financed)} from your accounts to cover this choice.`
  if (!quote.terms.includes(payment.termMonths)) return `Choose an installment term for the remaining ${money(payment.financed)}.`
  return ''
}

export function EventPayment({ run, quote, onBack, onConfirm, onFork, paired }: {
  run: SandboxState
  quote: EventChoiceQuote
  onBack: () => void
  paired?: boolean
  onFork?: (preview: EventDecisionPreview) => void
  onConfirm: (preview: EventDecisionPreview) => void
}) {
  const [amounts, setAmounts] = useState(() => useCash(quote, quote.terms.length ? ['checking'] : sources.map(source => source.id)))
  const [term, setTerm] = useState(0)
  const checking = parseAmount(amounts.checking)
  const savings = parseAmount(amounts.savings)
  const investments = parseAmount(amounts.investments)
  const funded = inCents(checking) + inCents(savings) + inCents(investments)
  const gap = (inCents(quote.cost) - funded) / 100
  const financed = Math.max(0, gap)
  const payment = { checking, savings, investments, financed, termMonths: financed > 0 ? term : 0 }
  const error = allocationError(quote, payment, -gap)
  const preview = error ? null : previewEventDecision(run, quote.occurrenceId, quote.choice.id, payment)

  const nextMonth = preview && previewEventNextMonth(run, preview)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (preview) onConfirm(preview)
  }

  return <form className="event-stack" onSubmit={submit}>
    <p className="event-description">{quote.choice.description}</p>
    <div className="event-payment-layout">
      {quote.cost > 0 && <div className="event-stack">
        <fieldset className="event-funding">
          <legend>Pay from your accounts</legend>
          {sources.map(({ id, label }) => <label className="event-funding-row" key={id}>
            <span>{label}<small>{money(quote.balanceAvailable[id])} available</small></span>
            <span className="event-money-input"><span aria-hidden="true">$</span><input type="text" inputMode="decimal" autoComplete="off" value={amounts[id]}
              onChange={event => setAmounts(previous => ({ ...previous, [id]: event.target.value }))} /></span>
          </label>)}
          <button type="button" className="event-button event-button--text" onClick={() => setAmounts(useCash(quote, sources.map(source => source.id)))}>Use available funds</button>
        </fieldset>
        {quote.terms.length > 0 && <fieldset className="event-funding" disabled={!(financed > 0)}>
          <legend>Fixed installments</legend>
          <div className="event-term-options">
            {quote.terms.map(months => <label key={months} className="event-term-option">
              <input type="radio" name="event-term" value={months} checked={months === term} onChange={() => setTerm(months)} />
              <span>{months} months</span>
            </label>)}
          </div>
          <p className="event-note">{quote.annualRate?.toFixed(2)}% fixed APR. Includes the {quote.benchmarkApr.toFixed(2)}% FRED federal funds benchmark and a fictional lending premium.</p>
        </fieldset>}
      </div>}
      <section className="event-payment-summary" aria-label="Decision totals">
        <div className="event-section-title"><CreditCard size={19} aria-hidden="true" /><h3>Decision totals</h3></div>
        <EventLedger rows={[
          ['Price', money(quote.cost)],
          ['Due today', Number.isFinite(funded) && funded >= 0 ? money(funded / 100) : '—'],
          ...(quote.income > 0 ? [['Income received today', money(quote.income)] as const] : []),
          ...(quote.depositRefund > 0 ? [['Deposit returned today', money(quote.depositRefund)] as const] : []),
          ...(quote.monthlyIncomeChange !== 0 ? [['Change in monthly income', money(quote.monthlyIncomeChange)] as const] : []),
          ...(quote.monthlyExpenseChange !== 0 ? [['Change in monthly expenses', money(quote.monthlyExpenseChange)] as const] : []),
        ]} />
        {preview?.plan && <InstallmentTerms plan={preview.plan} />}
        {preview ? <>
          <EventLedger className="event-ledger--total" rows={[
            ['Total cost incl. interest', money(preview.totalCost)],
            ['Immediate net worth change', money(preview.netWorthChange)],
          ]} />
          {nextMonth && <details className="event-analysis">
            <summary>Inspect next month</summary>
            <EventLedger rows={[
              ['Income', money(nextMonth.income)],
              ['Expenses incl. payments', money(nextMonth.expenses)],
              ['Cash flow', money(nextMonth.income - nextMonth.expenses)],
            ]} />
            <p className="event-note">Includes existing commitments and expiring defaults. Other emergencies and new surprises are excluded.</p>
            {investments > 0 && <p>Withdrawing investments reduces the amount left to earn future returns.</p>}
            {preview.plan && <p>Financing keeps {money(financed)} available today and adds {money(preview.plan.totalInterest)} in interest.</p>}
          </details>}
          {preview.plan && <p className="event-note">Payments start next month. The final payment may differ by a few cents.</p>}
        </> : <p className="event-notice" role="status">{error || 'This choice is no longer available. Return to the card to review current options.'}</p>}
      </section>
    </div>
    <div className="event-actions">
      <button type="button" className="event-button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />Back to the card</button>
      {onFork && <button type="button" className="event-button" disabled={!preview}
        onClick={()=>preview && onFork(preview)}>{paired?'Preview both paths':'Compare another choice'}</button>}
      <button type="submit" className="event-button event-button--primary" disabled={!preview}><CircleCheck size={17} aria-hidden="true" />Confirm decision</button>
    </div>
  </form>
}
