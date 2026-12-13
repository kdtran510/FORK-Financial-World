import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selectOpportunity } from '../src/game/forks/calendar.ts'
import { advanceSandboxMonth, buyCar, startSandbox, tradeInCar } from '../src/game/sandbox.ts'
import { revealMonthlyEvents } from '../src/game/events.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'

const profile = sandboxPresets[2].profile
const car = { price: 1200, downPayment: 0, annualRate: 0, termMonths: 12, monthlyCosts: 30 }
function optionsFor(eventId) {
  for (let seed = 0; seed < 10000; seed++) {
    const opportunity = selectOpportunity(seed, 1, 'Realistic', profile.student)
    if (opportunity.eventId === eventId) return { revealEvents: true, opportunity }
  }
  assert.fail('Missing opportunity ' + eventId)
}

test('draw rates retain the mode gates while actual encounters reflect local eligibility', () => {
  for (const [mode, rate] of [['Peaceful', 0], ['Realistic', .35], ['Challenging', .65]]) {
    const run = advanceSandboxMonth(startSandbox(profile, { mode }))
    let drawn = 0
    let delivered = 0
    for (let seed = 0; seed < 10000; seed++) {
      const opportunity = selectOpportunity(seed, 1, mode, profile.student)
      const next = revealMonthlyEvents(run, { opportunity, revealEvents: true })
      if (opportunity.eventId) drawn++
      else assert.equal(next.events.sequence, 0)
      delivered += next.events.sequence
    }
    assert.ok(Math.abs(drawn / 10000 - rate) < .015)
    if (rate) assert.ok(delivered > 0 && delivered < drawn)
    else assert.equal(delivered, 0)
  }
})

test('engine trouble skips the carless path and never rerolls on cooldown or duplicates', () => {
  const options = optionsFor('engine-trouble')
  const run = startSandbox(profile)
  assert.equal(advanceSandboxMonth(run, options).events.sequence, 0)
  const owner = buyCar(run, car)
  const next = advanceSandboxMonth(owner, options)
  assert.equal(next.events.pending[0].opportunityKey, options.opportunity.key)
  assert.equal(revealMonthlyEvents(next, options).events.sequence, 1)
  const traded = tradeInCar(next, car)
  assert.equal(traded.events.receipts[0].opportunityKey, options.opportunity.key)
  assert.equal(revealMonthlyEvents(traded, options).events.sequence, 1)
})

test('local sequence and due consequences do not displace the shared opportunity', () => {
  const options = optionsFor('laptop-breakdown')
  const a = startSandbox(profile)
  const followUps = ['replacement-tenant', 'laptop-battery'].map((eventId, i) => ({
    id: String(i), eventId, parentReceiptId: String(2-i), dueMonth: 1, automaticEligible: true, chance: 1,
  }))
  const b = { ...a, events: { ...a.events, sequence: 5, followUps } }
  const left = advanceSandboxMonth(a, options).events
  const right = advanceSandboxMonth(b, options).events
  assert.notEqual(left.pending[0].id, right.pending[0].id)
  assert.equal(left.pending[0].opportunityKey, right.pending[0].opportunityKey)
  assert.deepEqual(right.pending.map(card => card.eventId), ['laptop-breakdown', 'laptop-battery', 'replacement-tenant'])
  assert.equal(right.followUps.length, 0)
  const peaceful = selectOpportunity(8, 1, 'Peaceful', profile.student)
  assert.deepEqual(advanceSandboxMonth(b, { ...options, opportunity: peaceful }).events.followUps, followUps)
})
