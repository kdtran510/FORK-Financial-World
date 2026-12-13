import { EVENT_DECK, getEventDefinition } from '../../game/events.ts'
import type { EventRunState } from '../../game/eventTypes.ts'

export const EVENT_COLLECTION_KEY = 'fork.event-collection.v1'

export type EventCollection = {
  version: 1
  discovered: string[]
  simulated: string[]
  outcomes: string[]
}

export const emptyEventCollection: EventCollection = { version: 1, discovered: [], simulated: [], outcomes: [] }

const deckIds = new Set(EVENT_DECK.map(card => card.id))
const collectionParents = new Map<string, string>()
const outcomes = new Map<string, { collectionId: string; eventId: string; label: string }>()

function collectOutcomes(eventId: string, collectionId: string) {
  if (collectionParents.has(eventId)) return
  const card = getEventDefinition(eventId)
  if (!card) return
  collectionParents.set(eventId, collectionId)
  for (const choice of card.choices) {
    outcomes.set(`${eventId}/${choice.id}`, {
      collectionId,
      eventId,
      label: eventId === collectionId ? choice.title : `${card.title} · ${choice.title}`,
    })
    if (choice.followUp) collectOutcomes(choice.followUp.eventId, collectionId)
  }
  if (card.deadlineMonths !== undefined) {
    outcomes.set(`${eventId}/expired`, {
      collectionId,
      eventId,
      label: eventId === collectionId ? 'Let the deadline pass' : `${card.title} · Deadline passed`,
    })
  }
}

for (const card of EVENT_DECK) collectOutcomes(card.id, card.id)

export const getCollectionCardId = (eventId: string) => collectionParents.get(eventId)
export const getCollectionOutcome = (outcomeId: string) => outcomes.get(outcomeId)

function validValues(values: unknown, valid: (item: string) => boolean) {
  if (!Array.isArray(values)) return []
  return [...new Set(values.filter((value): value is string => typeof value === 'string' && valid(value)))].sort()
}

export function parseEventCollection(raw: string | null): EventCollection {
  if (raw === null) return emptyEventCollection
  try {
    const saved = JSON.parse(raw) as Partial<EventCollection> | null
    if (saved?.version !== 1) return emptyEventCollection
    return {
      version: 1,
      discovered: validValues(saved.discovered, value => deckIds.has(value)),
      simulated: validValues(saved.simulated, value => deckIds.has(value)),
      outcomes: validValues(saved.outcomes, value => outcomes.has(value)),
    }
  } catch {
    return emptyEventCollection
  }
}

const union = (prev: string[], next: string[]) => [...new Set([...prev, ...next])].sort()

export function mergeEventCollections(prev: EventCollection, next: EventCollection): EventCollection {
  return {
    version: 1,
    discovered: union(prev.discovered, next.discovered),
    simulated: union(prev.simulated, next.simulated),
    outcomes: union(prev.outcomes, next.outcomes),
  }
}

export function getRunCollection(events: EventRunState | undefined): EventCollection {
  if (!events) return emptyEventCollection
  const discovered = new Set<string>()
  const simulated = new Set<string>()
  const explored = new Set<string>()

  for (const encounter of [...events.pending, ...events.receipts]) {
    // A follow-up belongs to its original card. Only a natural encounter with
    // the original card unlocks that card's artwork.
    if (!deckIds.has(encounter.eventId)) continue
    const entries = encounter.origin === 'natural' ? discovered : simulated
    entries.add(encounter.eventId)
  }
  for (const receipt of events.receipts) {
    const key = `${receipt.eventId}/${receipt.status === 'expired' ? 'expired' : receipt.choiceId}`
    if (outcomes.has(key)) explored.add(key)
  }

  return { version: 1, discovered: [...discovered].sort(), simulated: [...simulated].sort(), outcomes: [...explored].sort() }
}
