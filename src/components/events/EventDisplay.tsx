import type { ReactNode } from 'react'
import { Banknote, CircleAlert, Clock3, GraduationCap, House, Info, LockKeyhole, PartyPopper, ShieldAlert, Sprout, Wallet } from 'lucide-react'
import { EVENT_DECK, getEventDefinition } from '../../game/events.ts'
import type { EventCategory, EventDefinition, EventOccurrence } from '../../game/eventTypes.ts'
import type { SandboxState } from '../../game/sandbox.ts'
import { sandboxDollars as money } from '../../lib/finance.ts'
import { getCollectionCardId } from './eventCollection.ts'
import { EventArt } from './EventArt'

export const categorySymbols = {
  Emergencies: ShieldAlert,
  'Housing and living': House,
  Education: GraduationCap,
  Income: Banknote,
  Lifestyle: PartyPopper,
}

export const eventCategories = Object.keys(categorySymbols) as EventCategory[]

const urgencyInfo = {
  emergency: { label: 'Emergency', Icon: CircleAlert },
  deadline: { label: 'Time-sensitive', Icon: Clock3 },
  optional: { label: 'Optional', Icon: Clock3 },
  informational: { label: 'Information', Icon: Info },
}

const monthNames = ['September', 'October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August']

export function eventDate(month: number) {
  return `${monthNames[month % 12]}, Year ${Math.floor(month / 12) + 1}`
}

export function eventDue(card: EventDefinition, occurrence?: EventOccurrence) {
  if (card.urgency === 'emergency') return 'Resolve before advancing'
  if (card.urgency === 'informational') return 'No decision needed'
  if (occurrence?.deadlineMonth != null) return `Closes at sunrise · ${eventDate(occurrence.deadlineMonth)}`
  if (card.deadlineMonths !== undefined) return `Decision window · ${card.deadlineMonths} ${card.deadlineMonths === 1 ? 'month' : 'months'}`
  return 'No deadline'
}

export function EventUrgency({ card }: { card: EventDefinition }) {
  const { label, Icon } = urgencyInfo[card.urgency]
  return <span className="event-urgency" data-urgency={card.urgency}><Icon aria-hidden="true" size={13} />{label}</span>
}

export function EventPoster({ card, locked = false, compact = false }: { card: EventDefinition; locked?: boolean; compact?: boolean }) {
  const index = EVENT_DECK.findIndex(item => item.id === getCollectionCardId(card.id))
  const Icon = categorySymbols[card.category]
  return <div className={`event-poster${compact ? ' event-poster--compact' : ''}`} data-category={card.category}>
    <div className="event-poster-label"><Icon size={15} aria-hidden="true" /><span>{card.category}</span></div>
    <div className="event-poster-art">
      {locked ? <div className="event-poster-locked" aria-label="Undiscovered artwork"><LockKeyhole aria-hidden="true" size={28} /></div>
        : index >= 0 && <EventArt index={index} />}
    </div>
  </div>
}

export function EventBalances({ run }: { run: SandboxState }) {
  return <dl className="event-balances" aria-label="Current account balances">
    <div><dt><Wallet size={15} aria-hidden="true" />Checking</dt><dd>{money(run.checking)}</dd></div>
    <div><dt><Banknote size={15} aria-hidden="true" />Savings</dt><dd>{money(run.profile.savings)}</dd></div>
    <div><dt><Sprout size={15} aria-hidden="true" />Investments</dt><dd>{money(run.profile.investments)}</dd></div>
  </dl>
}

export function EventLedger({ rows, className = '' }: { rows: ReadonlyArray<readonly [string, ReactNode]>; className?: string }) {
  return <dl className={`event-ledger ${className}`}>
    {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
}

export function EventDefault({ card }: { card: EventDefinition }) {
  if (card.urgency === 'emergency') return <span className="event-notice">Resolve this emergency before the next sunrise. You can leave the card pending while you check your accounts.</span>
  if (card.urgency === 'informational') return null
  const fallback = card.choices.find(choice => choice.id === card.defaultChoiceId)
  return <span className="event-notice"><strong>If you wait</strong> {fallback?.description ?? 'The offer expires with no purchase or new financial commitment.'}</span>
}

export function getPendingCard(occurrence: EventOccurrence) {
  return getEventDefinition(occurrence.eventId)
}
