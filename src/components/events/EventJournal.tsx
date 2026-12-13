import { ArrowRight, CalendarCheck, Check, CircleHelp, Clock3, Coins, LockKeyhole, ReceiptText } from 'lucide-react'
import { EVENT_DECK, canTriggerEventFollowUp, getEventDefinition } from '../../game/events.ts'
import type { EventReceipt } from '../../game/eventTypes.ts'
import type { SandboxState } from '../../game/sandbox.ts'
import { sandboxDollars as money } from '../../lib/finance.ts'
import { eventDate, EventLedger, EventPoster } from './EventDisplay.tsx'
import { InstallmentTerms } from './EventPayment.tsx'
import { getCollectionOutcome } from './eventCollection.ts'
import type { EventCollection } from './eventCollection.ts'

export function EventBadges({ id, collection }: { id: string; collection: EventCollection }) {
  const discovered = collection.discovered.includes(id)
  const simulated = collection.simulated.includes(id)
  return <span className="event-badges">
    {discovered && <span className="event-badge event-badge--discover"><Check size={12} aria-hidden="true" />Discovered</span>}
    {simulated && <span className="event-badge event-badge--simulated">Simulated</span>}
    {!discovered && !simulated && <span className="event-badge"><LockKeyhole size={12} aria-hidden="true" />Undiscovered</span>}
  </span>
}

export function EventJournal({ run, onReceipt }: { run: SandboxState; onReceipt: (id: string) => void }) {
  const receipts = [...run.events.receipts].reverse()
  if (receipts.length === 0) return <div className="event-empty">
    <ReceiptText size={27} aria-hidden="true" /><p>Decisions and expired offers from this run will appear here.</p>
  </div>

  return <ul className="event-list">
    {receipts.map(receipt => <li key={receipt.id}>
      <button type="button" className="event-list-button" onClick={() => onReceipt(receipt.id)}>
        <span className="event-list-icon"><ReceiptText size={19} aria-hidden="true" /></span>
        <span className="event-list-text">
          <strong>{getEventDefinition(receipt.eventId)?.title ?? 'Event'}</strong>
          <span>{receipt.choiceTitle} · {eventDate(receipt.month)}</span>
          <span className="event-badges">
            <span className={`event-badge${receipt.status === 'resolved' ? ' event-badge--discover' : ''}`}>{receipt.status === 'resolved' ? 'Resolved' : 'Expired'}</span>
            {receipt.origin === 'manual' && <span className="event-badge event-badge--simulated">Simulated</span>}
            {receipt.parentReceiptId && <span className="event-badge">Follow-up</span>}
          </span>
        </span>
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    </li>)}
  </ul>
}

export function ReceiptDetail({ run, receipt, onReceipt, onFollowUp }: {
  run: SandboxState
  receipt: EventReceipt
  onReceipt: (id: string) => void
  onFollowUp: (id: string) => void
}) {
  const card = getEventDefinition(receipt.eventId)
  const plan = receipt.plan
  const parentReceipt = run.events.receipts.find(candidate => candidate.id === receipt.parentReceiptId)
  const followUps = run.events.followUps.filter(followUp => followUp.parentReceiptId === receipt.id)
  const childReceipts = run.events.receipts.filter(child => child.parentReceiptId === receipt.id)

  return <div className="event-card-layout">
    {card && <EventPoster card={card} />}
    <div className="event-stack">
      <div className="event-badges">
        <span className={`event-badge${receipt.status === 'resolved' ? ' event-badge--discover' : ''}`}>{receipt.status === 'resolved' ? 'Resolved' : 'Expired'}</span>
        {receipt.origin === 'manual' && <span className="event-badge event-badge--simulated">Simulated</span>}
      </div>
      <h3>{receipt.choiceTitle}</h3>
      <p className="event-description">{receipt.description}</p>
      <EventLedger rows={[
        ['From checking', money(receipt.payment.checking)],
        ['From savings', money(receipt.payment.savings)],
        ['From investments', money(receipt.payment.investments)],
        ['Due that day', money(receipt.cashDue)],
        ...(receipt.income > 0 ? [['Income received', money(receipt.income)] as const] : []),
        ...(receipt.depositRefund > 0 ? [['Deposit returned', money(receipt.depositRefund)] as const] : []),
        ...(receipt.monthlyIncomeChange !== 0 ? [['Change in monthly income', money(receipt.monthlyIncomeChange)] as const] : []),
        ...(receipt.monthlyExpenseChange !== 0 ? [['Change in monthly expenses', money(receipt.monthlyExpenseChange)] as const] : []),
      ]} />
      {plan && <InstallmentTerms plan={plan} />}
      <EventLedger className="event-ledger--total" rows={[
        ['Total cost incl. interest', money(receipt.totalCost)],
        ['Immediate net worth change', money(receipt.netWorthChange)],
      ]} />
      <details className="event-analysis">
        <summary>Balances after this decision</summary>
        <EventLedger rows={[
          ['Checking', money(receipt.balancesAfter.checking)],
          ['Savings', money(receipt.balancesAfter.savings)],
          ['Investments', money(receipt.balancesAfter.investments)],
          ['Net worth', money(receipt.balancesAfter.netWorth)],
        ]} />
      </details>
      {parentReceipt && <button type="button" className="event-button event-button--text" onClick={() => onReceipt(parentReceipt.id)}>
        View original decision <ArrowRight size={16} aria-hidden="true" />
      </button>}
      {childReceipts.map(child => <button key={child.id} type="button" className="event-button event-button--text" onClick={() => onReceipt(child.id)}>
        View follow-up · {getEventDefinition(child.eventId)?.title ?? child.choiceTitle} <ArrowRight size={16} aria-hidden="true" />
      </button>)}
      {followUps.map(followUp => {
        if (!canTriggerEventFollowUp(run, followUp.id)) return null
        return <button key={followUp.id} type="button" className="event-button" onClick={() => onFollowUp(followUp.id)}>
          Try follow-up · {getEventDefinition(followUp.eventId)?.title ?? 'Event'} <ArrowRight size={16} aria-hidden="true" />
        </button>
      })}
    </div>
  </div>
}

export function EventPayments({ run }: { run: SandboxState }) {
  const plans = run.events.plans
  const months = [...run.history].reverse().filter(record => record.summary.eventInstallments?.length)
  return <div className="event-stack event-stack--sections">
    <section aria-label="Active installment plans" className="event-stack">
      <div className="event-section-title"><Coins size={19} aria-hidden="true" /><h3>Active plans</h3></div>
      {plans.length ? <ul className="event-plan-grid">
        {plans.map(plan => <li key={plan.id} className="event-plan">
          <strong>{plan.title}</strong>
          <EventLedger rows={[
            ['Principal left', money(plan.balance)], ['Regular payment', money(plan.monthlyPayment)],
            ['Next payment', eventDate(plan.nextDueMonth)], ['Payments remaining', plan.monthsRemaining],
            ['Fixed APR', `${plan.annualRate.toFixed(2)}%`], ['Scheduled payoff', eventDate(plan.payoffMonth)],
          ]} />
        </li>)}
      </ul> : <p className="event-empty">No event installments are due.</p>}
    </section>
    <section aria-label="Installment history" className="event-stack">
      <div className="event-section-title"><CalendarCheck size={19} aria-hidden="true" /><h3>Payment history</h3></div>
      {months.length ? <ol className="event-list">
        {months.map(record => <li key={record.month} className="event-payment-log">
          <strong>{eventDate(record.month)}</strong>
          <ul className="event-payment-log-grid">
            {record.summary.eventInstallments?.map(installment => <li key={installment.planId}>
              <h4>{installment.title}</h4>
              <EventLedger rows={[
                ['Payment', money(installment.payment)], ['Interest', money(installment.interest)],
                ['Principal repaid', money(installment.payment - installment.interest)], ['Principal left', money(installment.balance)],
              ]} />
              {installment.balance === 0 && <span className="event-badge event-badge--discover"><Check size={12} aria-hidden="true" />Paid off</span>}
            </li>)}
          </ul>
        </li>)}
      </ol> : <p className="event-empty">Installments will appear here after they post at sunrise.</p>}
    </section>
  </div>
}

export function CollectionDetail({ collection, id }: { collection: EventCollection; id: string }) {
  const card = EVENT_DECK.find(event => event.id === id)
  if (!card) return null

  const explored = collection.outcomes.flatMap(outcomeId => {
    const outcome = getCollectionOutcome(outcomeId)
    return outcome?.collectionId === id ? [{ id: outcomeId, label: outcome.label }] : []
  })
  return <div className="event-card-layout">
    <EventPoster card={card} locked={!collection.discovered.includes(id)} />
    <div className="event-stack">
      <EventBadges id={id} collection={collection} />
      <p className="event-description">{card.description}</p>
      <div className="event-section-title"><ReceiptText size={18} aria-hidden="true" /><h3>Explored outcomes</h3></div>
      {explored.length ? <ul className="event-outcomes">
        {explored.map(outcome => <li key={outcome.id}><Check size={16} aria-hidden="true" />{outcome.label}</li>)}
      </ul> : <p className="event-empty"><CircleHelp size={19} aria-hidden="true" />Play this card to record an outcome.</p>}
      {!collection.discovered.includes(id) && <p className="event-note"><Clock3 size={14} aria-hidden="true" />An automatic encounter unlocks this artwork.</p>}
    </div>
  </div>
}
