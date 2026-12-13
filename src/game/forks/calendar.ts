import { EVENT_DECK } from '../../data/events.ts'
import { getAcademicStatus, type StudentContext } from '../collegeTimeline.ts'
import type { EventDefinition, EventMode } from '../eventTypes.ts'

export type CalendarMonth = Readonly<{
  month: number
  mode: EventMode
  key: string
  eventId: string | null
}>

export const EVENT_DRAW_CHANCE: Record<EventMode, number> = { Peaceful: 0, Realistic: 0.35, Challenging: 0.65 }

function draw(seed: number, month: number, salt: string): number {
  let value = (seed | 0) ^ Math.imul(month + 1, 0x9e3779b9)
  for (let index = 0; index < salt.length; index++) value = Math.imul(value ^ salt.charCodeAt(index), 0x01000193)
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b)
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35)
  return ((value ^ (value >>> 16)) >>> 0) / 0x100000000
}

export function followUpDraw(seed: number, month: number, parent: string, choiceId: string, eventId: string) {
  return draw(seed, month, `follow-up-${parent}-${choiceId}-${eventId}`)
}

export function drawOpportunity(
  seed: number, month: number, mode: EventMode, eligible: (card: EventDefinition) => boolean,
): EventDefinition | undefined {
  if (draw(seed, month, 'new-event') >= EVENT_DRAW_CHANCE[mode]) return
  let winner: EventDefinition | undefined
  let bestRank = Infinity
  for (const definition of EVENT_DECK) {
    if (!eligible(definition)) continue
    let weight = definition.weight ?? 1
    if (mode === 'Challenging' && (
      definition.urgency === 'emergency' || definition.urgency === 'deadline'
    )) weight *= 1.4
    // Each card has a fixed monthly random rank. Filtering one card cannot reorder the others.
    const rank = -Math.log(1 - draw(seed, month, definition.id)) / weight
    if (rank < bestRank) {
      winner = definition
      bestRank = rank
    }
  }
  return winner
}

// Only the original academic timeline and season affect the shared deck.
// Ownership, income, housing and prior encounters are checked after selection.
export function selectOpportunity(
  seed: number, month: number, mode: EventMode, student?: StudentContext,
): CalendarMonth {
  const status = getAcademicStatus(month, student)
  const card = drawOpportunity(seed, month, mode, ({ eligibility, followUpOnly }) => {
    if (followUpOnly) return false
    if (eligibility.monthsOfYear && !eligibility.monthsOfYear.includes(month % 12)) return false
    if (eligibility.student && (!student || status.isGraduated)) return false
    return status.monthsRemaining >= (eligibility.minStudentMonthsRemaining ?? 0)
      && status.monthsRemaining <= (eligibility.maxStudentMonthsRemaining ?? Infinity)
  })
  const eventId = card?.id ?? null
  return { month, mode, eventId, key: `${month}:${eventId ?? 'quiet'}` }
}
