import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultFredDataset as rates } from '../src/data/fredBenchmarks.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'
import { buyCar, openBankAccount, startSandbox, summarizeSandbox } from '../src/game/sandbox.ts'
import { confirmEventDecision, openManualEvent, previewEventDecision, setEventMode } from '../src/game/events.ts'
import { advanceSession, atMonth, commitPath, createPair, markMonth, playPath, previewPair,
  recordRun, restorePair, startSession } from '../src/game/forks/session.ts'

const car = { price: 6000, downPayment: 1000, termMonths: 36, annualRate: 6, monthlyCosts: 155 }
const profile = {
  ...sandboxPresets[0].profile, checking: 3200, savings: 1800, investments: 0,
  existingDebt: 2000, homeValue: 0, income: 1650, expenses: 1180,
}
const start = (seed = 0) => startSession(startSandbox(profile, { seed }), rates)
const active = session => session.paths[session.active].run
const step = session => advanceSession(session, rates)
const worth = run => summarizeSandbox(run).netWorth

// Fix the three opportunities for the worked examples while using the real payment and posting logic.
function schedule(session) {
  const calendar = {}
  for (const [month, eventId] of [[1, 'scholarship'], [2, null], [3, 'required-textbooks']]) {
    calendar[month] = { month, mode: 'Realistic', eventId, key: month + ':' + (eventId ?? 'quiet') }
  }
  return { ...session, calendar }
}

function resolve(run, eventId, choice, checking) {
  const pending = run.events.pending.find(item => item.eventId === eventId)
  assert.ok(pending, eventId)
  const preview = previewEventDecision(run, pending.id, choice,
    { checking, savings: 0, investments: 0, financed: 0, termMonths: 0 })
  assert.ok(preview)
  return confirmEventDecision(run, preview)
}

function advanceBoth(session, order) {
  for (const index of order) {
    const sibling = structuredClone(session.paths[1-index])
    session = step(playPath(session, index))
    assert.deepEqual(session.paths[1-index], sibling)
  }
  return session
}

test('the commute gap is upkeep plus interest regardless of the order of play', () => {
  const session = schedule(start())
  const original = active(session)
  const snapshot = structuredClone(session)
  const preview = previewPair(session, 'Commute', [['Bike', original], ['Drive', buyCar(original, car)]])
  assert.deepEqual(session, snapshot)
  const paired = createPair(session, preview, 0)
  const february = advanceBoth(paired, [1, 1, 0, 1, 0, 0])
  assert.deepEqual(february.paths, advanceBoth(paired, [0, 0, 0, 1, 1, 1]).paths)
  const [a, b] = february.paths.map(path => resolve(path.run, 'required-textbooks', 'rent', 72))
  assert.deepEqual([a.checking, worth(a), b.checking, worth(b)], [5288, 5088, 3366.67, 4549.91])
  assert.deepEqual([b.car.monthlyPayment, b.car.balance], [152.11, 4616.76])
  assert.equal(b.history.reduce((sum, row) => sum + Math.round(row.summary.interest * 100), 0), 7309)
  const buyBooks = resolve(february.paths[0].run, 'required-textbooks', 'buy', 168)
  assert.equal(Math.round((worth(buyBooks) - worth(b)) * 100), 44209)
  assert.deepEqual(session, snapshot)
})

test('only the refurbished laptop can need a battery alongside shared February books', () => {
  const initial = schedule(start())
  const pending = openManualEvent(active(initial), 'laptop-breakdown')
  const session = recordRun(initial, pending, 'Laptop')
  const fresh = resolve(pending, 'laptop-breakdown', 'new', 1100)
  const used = resolve(pending, 'laptop-breakdown', 'refurbished', 650)
  const followUps = used.events.followUps.map(item => ({ ...item, automaticEligible: true }))
  const pair = previewPair(session, 'Laptop', [
    ['New', fresh], ['Refurbished', { ...used, events: { ...used.events, followUps } }],
  ])
  const february = advanceBoth(createPair(session, pair, 0), [0, 1, 0, 1, 0, 1])
  assert.equal(step(february), february)
  const [a, b] = february.paths.map(path => resolve(path.run, 'required-textbooks', 'rent', 72))
  assert.equal(a.events.pending.length, 0)
  assert.equal(worth(a), 3988)
  assert.equal(worth(resolve(b, 'laptop-battery', 'replace', 125)), 4313)
  assert.equal(worth(resolve(b, 'laptop-battery', 'outlets', 0)) - worth(a), 450)
})

test('same-month checkpoints retain action order, older commit and archive stay at their played dates', () => {
  let session = step(schedule(start()))
  session = markMonth(session)
  const first = session.bookmarks[0]
  const bank = openBankAccount(active(session))
  session = markMonth(recordRun(session, bank, 'Bank'))
  const second = session.bookmarks[0]
  assert.equal(markMonth(session), session)
  assert.equal(first.month, second.month)
  session = step(step(recordRun(session, buyCar(bank, car), 'Drive')))
  assert.equal(restorePair(session, first.id).paths[1].run.unlockedAssets.bank, false)
  const pair = restorePair(session, second.id)
  assert.equal(pair.origin, 1)
  assert.equal(pair.paths[1].run, bank)
  assert.equal(pair.paths[0].run, active(session))
  assert.equal(atMonth(pair.paths[0], 1).car.balance, 5000)
  const paired = createPair(session, pair, 1)
  assert.equal(restorePair(paired, first.id), undefined)
  assert.equal(createPair(paired, pair, 0), paired)
  const archive = Object.freeze({ title: pair.title, origin: pair.origin, kept: 1, month: 3 })
  const kept = commitPath(paired, 1, archive)
  assert.equal(kept.paths.length, 1)
  assert.equal(active(kept), bank)
  assert.equal(kept.paths[0].log[0].label, 'Start')
  assert.deepEqual(kept.bookmarks, [second, first])
  const resumed = step(kept)
  assert.equal(active(resumed).monthsElapsed, 2)
  assert.equal(active(resumed).car, null)
  assert.equal(resumed.archives[0], archive)
  const again = restorePair(resumed, first.id)
  assert.ok(again.paths.every(path => path.id > pair.paths[1].id))
  assert.deepEqual(start().archives, [])
  assert.deepEqual(start().bookmarks, [])
})

test('replay respects earlier quiet months and original rates across mode and data changes', () => {
  const initial = start()
  const session = markMonth(recordRun(initial, setEventMode(active(initial), 'Peaceful'), 'Peaceful'))
  const played = step(session)
  const changed = recordRun(played, setEventMode(active(played), 'Challenging'), 'Challenging')
  const paired = createPair(changed, restorePair(changed, session.bookmarks[0].id), 1)
  const refreshed = { ...rates, series: { ...rates.series, fedFunds: { ...rates.series.fedFunds, latest: 14 } } }
  const replay = advanceSession(paired, refreshed)
  assert.equal(replay.calendar[1], played.calendar[1])
  assert.equal(replay.calendar[1].eventId, null)
  assert.equal(replay.datasets[1], rates)
  const future = advanceSession(replay, refreshed)
  assert.equal(future.calendar[2].mode, 'Challenging')
  assert.equal(future.rates[2], 14)
})

test('a failed second choice and stale confirmation cannot replace the current run', () => {
  const session = start()
  const run = active(session)
  const invalid = buyCar(run, { ...car, downPayment: 5000 })
  assert.equal(invalid, null)
  const failed = previewPair(session, 'Commute', [['Bike', run], ['Drive', invalid]])
  assert.equal(createPair(session, failed, 0), session)
  const choice = previewPair(session, 'Commute', [['Bike', run], ['Drive', buyCar(run, car)]])
  const updated = recordRun(session, openBankAccount(run), 'Bank')
  assert.equal(createPair(updated, choice, 1), updated)
  assert.equal(active(updated).unlockedAssets.bank, true)
  assert.equal(active(updated).car, null)
})

test('a bookmark preserves financed plans and pending offers at the exact action boundary', () => {
  const initial = schedule(start())
  const laptop = openManualEvent(active(initial), 'laptop-breakdown', 4)
  const quote = previewEventDecision(laptop, laptop.events.pending[0].id, 'new',
    { checking: 300, savings: 200, investments: 0, financed: 600, termMonths: 6 })
  const financed = confirmEventDecision(laptop, quote)
  const offered = openManualEvent(financed, 'required-textbooks', 7)
  const marked = markMonth(recordRun(initial, offered, 'Pending books'))
  const checkpoint = structuredClone(offered)
  const advanced = step(step(marked))
  const paired = createPair(advanced, restorePair(advanced, marked.bookmarks[0].id), 0)
  assert.equal(active(paired).events.plans[0].nextDueMonth, 3)
  assert.equal(active(paired).events.pending.length, 0)
  assert.deepEqual(paired.paths[1].run, checkpoint)
  assert.equal(paired.paths[1].run.events.pending[0].benchmarkApr, 7)
  assert.equal(paired.paths[1].run.events.plans[0].nextDueMonth, 1)
})
