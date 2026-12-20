import { PlannerStamp } from '../ui/PlannerStamp'
import { useContext } from 'react'
import { ForkContext } from '../forks/ForkActions'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, CalendarClock, Compass, CreditCard, Grid2X2, Settings2, X } from 'lucide-react'
import {
  EVENT_DECK,
  EVENT_MODES,
  canOpenManualEvent,
  confirmEventDecision,
  getEventChoiceQuote,
  getEventDefinition,
  getEventEligibilityMessage,
  openManualEvent,
  setEventMode,
  triggerEventFollowUp,
} from '../../game/events.ts'
import type { EventCategory, EventDecisionPreview, EventDefinition, EventMode, EventOccurrence } from '../../game/eventTypes.ts'
import type { SandboxState } from '../../game/sandbox.ts'
import type { FredDataset } from '../../lib/fredData.ts'
import { sandboxDollars as money } from '../../lib/finance.ts'
import { eventCategories, eventDate, eventDue, EventBalances, EventDefault, EventPoster, EventUrgency } from './EventDisplay.tsx'
import { CollectionDetail, EventBadges, EventJournal, EventPayments, ReceiptDetail } from './EventJournal.tsx'
import { EventPayment } from './EventPayment.tsx'
import type { EventCollectionStatus } from './useEventCollection.ts'
import './events.css'

const navItems = [
  { page: 'deck', label: 'Scenarios', Icon: Compass },
  { page: 'pending', label: 'Pending', Icon: CalendarClock },
  { page: 'journal', label: 'Journal', Icon: BookOpen },
  { page: 'collection', label: 'Collection', Icon: Grid2X2 },
  { page: 'payments', label: 'Payments', Icon: CreditCard },
  { page: 'settings', label: 'Settings', Icon: Settings2 },
] as const

type MainPage = typeof navItems[number]['page']
type Route = { page: MainPage }
  | { page: 'scenario' | 'card' | 'receipt' | 'collected'; id: string }
  | { page: 'payment'; id: string; choiceId: string }

export type EventPanelEntry = string | number

const headings: Record<MainPage, string> = {
  deck: 'Scenario deck',
  pending: 'Pending events',
  journal: 'Event journal',
  collection: 'Card collection',
  payments: 'Event payments',
  settings: 'Event settings',
}

const modeDescriptions: Record<EventMode, [string, string]> = {
  Peaceful: ['Manual events only', 'Choose scenarios in Simulate and try available follow-ups from the original receipt.'],
  Realistic: ['35% monthly draw chance', 'One shared draw. Ineligible cards are skipped. Follow-ups can arrive alongside it.'],
  Challenging: ['65% monthly draw chance', 'More emergencies and deadlines. Ineligible cards are skipped. Follow-ups can arrive alongside the shared draw.'],
}

function entryRoute(initial: EventPanelEntry, run: SandboxState): Route {
  const item = navItems.find(item => item.page === initial)
  if (item) return { page: item.page }
  const id = String(initial)
  const receipt = run.events.receipts.find(receipt => receipt.id === id || receipt.occurrenceId === id)
  return receipt ? { page: 'receipt', id: receipt.id } : { page: 'card', id }
}

function activeNav(route: Route): MainPage {
  switch (route.page) {
    case 'scenario': return 'deck'
    case 'card':
    case 'payment': return 'pending'
    case 'collected': return 'collection'
    case 'receipt': return 'journal'
    default: return route.page
  }
}

function CardGallery({ collection, view, onSelect }: {
  collection: EventCollectionStatus
  view: 'deck' | 'collection'
  onSelect: (id: string) => void
}) {
  const [category, setCategory] = useState<EventCategory | 'All'>('All')
  const entries = category === 'All' ? EVENT_DECK : EVENT_DECK.filter(card => card.category === category)
  const collectionView = view === 'collection'
  const { progress } = collection
  return <div className="event-stack">
    {collectionView ? <div className="event-collection-progress">
      <div><strong>{progress.discovered.length} of {EVENT_DECK.length} discovered</strong><span>Automatic encounters unlock cards. Practice scenarios earn a Simulated badge.</span></div>
      <progress value={progress.discovered.length} max={EVENT_DECK.length} aria-label="Cards discovered" />
    </div> : <div className="event-deck-intro">
      <strong aria-live="polite">{entries.length} {entries.length === 1 ? 'scenario' : 'scenarios'}</strong>
      <span>Pick a card to preview your choices.</span>
    </div>}
    <div className="event-filters" role="group" aria-label="Filter event categories">
      {(['All', ...eventCategories] as const).map(label => <button key={label} type="button" className="event-button event-button--filter" aria-pressed={category === label} onClick={() => setCategory(label)}>{label}</button>)}
    </div>
    <ul className="event-gallery">
      {entries.map(card => <li key={card.id}>
        <button type="button" className="event-gallery-card" onClick={() => onSelect(card.id)}>
          <EventPoster card={card} compact locked={collectionView && !progress.discovered.includes(card.id)} />
          <span className="event-gallery-caption">
            <strong>{card.title}</strong>
            {collectionView ? <EventBadges id={card.id} collection={progress} /> : <EventUrgency card={card} />}
          </span>
        </button>
      </li>)}
    </ul>
  </div>
}

function PendingEvents({ run, onSelect }: { run: SandboxState; onSelect: (id: string) => void }) {
  if (run.events.pending.length === 0) return <div className="event-empty"><CalendarClock size={27} aria-hidden="true" /><p>No events are waiting for a decision.</p></div>
  return <ul className="event-list">
    {run.events.pending.map(occurrence => {
      const card = getEventDefinition(occurrence.eventId)
      if (!card) return null
      return <li key={occurrence.id}>
        <button type="button" className="event-list-button" onClick={() => onSelect(occurrence.id)}>
          <span className="event-list-icon"><CalendarClock size={19} aria-hidden="true" /></span>
          <span className="event-list-text">
            <strong>{card.title}</strong>
            <span>{eventDue(card, occurrence)}</span>
            <EventDefault card={card} />
            <span className="event-badges"><EventUrgency card={card} />
              {occurrence.origin === 'manual' && <span className="event-badge event-badge--simulated">Simulated</span>}
            </span>
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </li>
    })}
  </ul>
}

function EventSettings({ run, onMode }: { run: SandboxState; onMode: (mode: EventMode) => void }) {
  return <div className="event-stack">
    <p className="event-description">Choose how often new events appear each month.</p>
    <fieldset className="event-modes">
      <legend className="event-sr-only">Event mode</legend>
      {EVENT_MODES.map(mode => <label key={mode} className="event-mode">
        <input type="radio" name="event-mode" checked={run.events.mode === mode} onChange={() => onMode(mode)} />
        <span>
          <strong>{mode}</strong>
          <span className="draw-rate">{modeDescriptions[mode][0]}</span>
          <small>{modeDescriptions[mode][1]}</small>
        </span>
      </label>)}
    </fieldset>
    <p className="event-note">Every mode keeps manual scenarios, existing deadlines and scheduled payments.</p>
  </div>
}

function EventCard({ run, card, occurrence, benchmarkApr, onChoose, onStart, onClose }: {
  run: SandboxState
  card: EventDefinition
  occurrence?: EventOccurrence
  benchmarkApr: number
  onChoose: (choiceId: string) => void
  onStart: () => void
  onClose: () => void
}) {
  const alreadyPending = !occurrence && run.events.pending.some(event => event.eventId === card.id)
  const canStart = Boolean(alreadyPending || canOpenManualEvent(run, card.id))
  return <div className="event-stack">
    {occurrence && <EventBalances run={run} />}
    <div className="event-card-layout">
      <EventPoster card={card} />
      <div className="event-stack event-card-copy">
        <div className="event-badges"><EventUrgency card={card} />
          {occurrence?.origin === 'manual' && <span className="event-badge event-badge--simulated">Simulated</span>}
        </div>
        <p className="event-deadline">{eventDue(card, occurrence)}</p>
        <p className="event-description">{card.description}</p>
        <ul className="event-choices" aria-label={occurrence ? 'Choose a response' : 'Scenario outcomes'}>
          {card.choices.map(choice => {
            const quote = occurrence ? getEventChoiceQuote(run, occurrence.id, choice.id) : null
            const price = quote?.cost ?? choice.cost ?? 0
            const income = quote?.income ?? choice.income ?? 0
            const estimatedRate = choice.financing ? benchmarkApr + choice.financing.premium : null
            const rate = quote?.annualRate ?? estimatedRate
            const terms = quote?.terms ?? choice.financing?.terms
            const priceLabel = price > 0 ? money(price) : income > 0 ? `+${money(income)}` : choice.housing && !occurrence ? 'Deposit depends on lease' : '$0 today'
            const details = <>
              <span className="event-choice-title"><strong>{choice.title}</strong><span>{priceLabel}</span></span>
              <span className="event-choice-description">{choice.description}</span>
              {rate != null && terms && terms.length > 0 && <span className="event-choice-terms">{terms.join(' / ')} months · {rate.toFixed(2)}% fixed APR</span>}
            </>
            return <li key={choice.id}>
              {occurrence ? <button type="button" className="event-choice" disabled={!quote} onClick={() => onChoose(choice.id)}>{details}</button>
                : <div className="event-choice event-choice--preview">{details}</div>}
            </li>
          })}
        </ul>
        <EventDefault card={card} />
      </div>
    </div>
    <div className="event-actions">
      {occurrence ? <button type="button" className="event-button" onClick={onClose}>Leave pending</button> : <>
        {!canStart && <p className="event-notice">{getEventEligibilityMessage(run, card.id) || 'This scenario is unavailable in your current run.'}</p>}
        <button type="button" className="event-button event-button--primary" disabled={!canStart} onClick={onStart}>
          {alreadyPending ? 'Open pending card' : 'Run scenario'} <ArrowRight size={17} aria-hidden="true" />
        </button>
      </>}
    </div>
  </div>
}

export function EventPanel({ run, fred, initial, collection, onChange, onAdvance, onClose }: {
  run: SandboxState
  fred: FredDataset
  onAdvance?: () => void
  initial: EventPanelEntry
  collection: EventCollectionStatus
  onChange: (next: SandboxState) => void
  onClose: () => void
}) {
  const forks = useContext(ForkContext)
  const [first,setFirst] = useState<EventDecisionPreview>()
  const [route, setRoute] = useState<Route>(() => entryRoute(initial, run))
  const [feedback, setFeedback] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const submitted = useRef(false)
  const benchmarkApr = fred.series.fedFunds.latest

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const trigger = document.activeElement
    if (!dialog) return
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    headingRef.current?.focus({ preventScroll: true })
  }, [route])

  function go(next: Route) {
    submitted.current = false
    setFeedback(null)
    setRoute(next)
  }

  function showNewEncounter(next: SandboxState | null) {
    if (!next) {
      setFeedback('This event is no longer available in your current run.')
      return
    }
    const opened = next.events.pending.find(event => !run.events.pending.some(previous => previous.id === event.id))
    const receipt = next.events.receipts.find(event => !run.events.receipts.some(previous => previous.id === event.id))
    onChange(next)
    if (opened) go({ page: 'card', id: opened.id })
    else if (receipt) go({ page: 'receipt', id: receipt.id })
    else go({ page: 'pending' })
  }

  function start(card: EventDefinition) {
    const pending = run.events.pending.find(event => event.eventId === card.id)
    if (pending) go({ page: 'card', id: pending.id })
    else showNewEncounter(openManualEvent(run, card.id, benchmarkApr))
  }

  function confirm(preview: EventDecisionPreview) {
    if (submitted.current) return
    submitted.current = true
    const next = confirmEventDecision(run, preview)
    const receipt = next?.events.receipts.find(receipt => receipt.occurrenceId === preview.occurrenceId)
    if (!next || !receipt) {
      submitted.current = false
      setFeedback('The quote changed before confirmation. Review the card and try again.')
      return
    }
    onChange(next)
    setFeedback(null)
    setRoute({ page: 'receipt', id: receipt.id })
  }

  const occurrence = route.page === 'card' || route.page === 'payment' ? run.events.pending.find(event => event.id === route.id) : undefined
  const receipt = route.page === 'receipt' ? run.events.receipts.find(receipt => receipt.id === route.id) : undefined
  const eventId = occurrence?.eventId ?? receipt?.eventId ?? (route.page === 'scenario' || route.page === 'collected' ? route.id : null)
  const card = eventId ? getEventDefinition(eventId) : undefined
  const quote = route.page === 'payment' ? getEventChoiceQuote(run, route.id, route.choiceId) : null
  const active = activeNav(route)
  const heading = quote?.choice.title ?? card?.title ?? headings[active]
  const date = receipt?.month ?? occurrence?.openedMonth ?? run.monthsElapsed
  const kicker = receipt ? 'Decision receipt' : route.page === 'payment' ? 'Review decision' : 'Fernwood events'

  const pinned = first && first.occurrenceId===occurrence?.id && first.month===run.monthsElapsed ? first : undefined
  function compare(preview:EventDecisionPreview) {
    if(!pinned){
      setFirst(preview)
      go({page:'card',id:preview.occurrenceId})
      return
    }
    const a=confirmEventDecision(run,pinned)
    const b=confirmEventDecision(run,preview)
    if(!a || !b){
      setFirst(undefined)
      setFeedback('Balances changed. Select the first choice again.')
      return
    }
    if(pinned.choice.id===preview.choice.id && JSON.stringify(pinned.payment)===JSON.stringify(preview.payment)){
      setFeedback('Choose a different response or payment split for path B.')
      return
    }
    forks?.compare(card?.title ?? 'Event',[pinned.choice.title,a],[preview.choice.title,b])
  }

  let content
  switch (route.page) {
    case 'deck':
    case 'collection':
      content = <CardGallery key={route.page} collection={collection} view={route.page} onSelect={id => go({ page: route.page === 'deck' ? 'scenario' : 'collected', id })} />
      break
    case 'pending':
      content = <div className="event-stack">
        {onAdvance && <p>Review what happens if you wait. Choose a card to respond before sunrise.</p>}
        <PendingEvents run={run} onSelect={id => go({ page: 'card', id })} />
        {onAdvance && <button type="button" className="event-button event-button--primary" onClick={onAdvance}>Continue to sunrise</button>}
      </div>
      break
    case 'journal':
      content = <EventJournal run={run} onReceipt={id => go({ page: 'receipt', id })} />
      break
    case 'payments':
      content = <EventPayments run={run} />
      break
    case 'settings':
      content = <EventSettings run={run} onMode={mode => onChange(setEventMode(run, mode))} />
      break
    case 'scenario':
    case 'card':
      if (card) content = <EventCard key={route.id} run={run} card={card} occurrence={occurrence} benchmarkApr={benchmarkApr}
        onChoose={choiceId => go({ page: 'payment', id: route.id, choiceId })} onStart={() => start(card)} onClose={onClose} />
      break
    case 'payment':
      if (quote) content = <EventPayment key={`${route.id}/${route.choiceId}`} run={run} quote={quote} onBack={() => go({ page: 'card', id: route.id })} onConfirm={confirm}
        onFork={forks && forks.active===undefined ? compare : undefined} paired={!!pinned} />
      break
    case 'receipt':
      if (receipt) content = <ReceiptDetail run={run} receipt={receipt} onReceipt={id => go({ page: 'receipt', id })} onFollowUp={id => showNewEncounter(triggerEventFollowUp(run, id, benchmarkApr))} />
      break
    case 'collected':
      if (card) content = <CollectionDetail collection={collection.progress} id={card.id} />
      break
  }

  return <dialog ref={dialogRef} className={`event-panel${route.page === 'card' ? ' event-panel--reveal' : ''}`} aria-labelledby="event-panel-heading"
    onCancel={event => { event.preventDefault(); onClose() }} onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}>
    <div className="event-panel-frame" data-page={active}>
      <header className="event-panel-header">
        <PlannerStamp scene={active === 'deck' || active === 'collection' ? 'deck' : 'events'} />
        <div>
          <p className="event-panel-kicker"><span>{kicker} ·</span><span>{eventDate(date)}</span></p>
          <h2 ref={headingRef} id="event-panel-heading" tabIndex={-1}>{heading}</h2>
        </div>
        <button className="event-button event-close" type="button" onClick={onClose} aria-label="Close events"><X size={21} aria-hidden="true" /></button>
      </header>
      <nav className="event-navigation" aria-label="Event pages">
        {navItems.map(({ page, label, Icon }) => <button key={page} type="button" className="event-button" aria-current={active === page ? 'page' : undefined} onClick={() => go({ page })}>
          <Icon size={16} aria-hidden="true" /><span>{label}{page === 'pending' && run.events.pending.length > 0 ? ` (${run.events.pending.length})` : ''}</span>
        </button>)}
      </nav>
      <div ref={bodyRef} className="event-panel-body">
        {collection.sessionOnly && <p className="event-notice" role="status">Collection progress is available for this session only. Browser storage is unavailable.</p>}
        {pinned && <div className="event-notice">Path A · {pinned.choice.title}. Choose a response or another payment split for B.
          <button type="button" className="event-button event-button--text" onClick={()=>setFirst(undefined)}>Clear comparison</button>
        </div>}
        {feedback && <p className="event-notice" role="alert">{feedback}</p>}
        {'id' in route && route.page !== 'payment' && <div className="event-back"><button type="button" className="event-button event-button--text" onClick={() => go({ page: active })}>
          <ArrowLeft size={15} aria-hidden="true" />Back to {headings[active].toLowerCase()}
        </button></div>}
        {content ?? <p className="event-empty">This event is no longer available. Check the Journal for its receipt.</p>}
      </div>
    </div>
  </dialog>
}
