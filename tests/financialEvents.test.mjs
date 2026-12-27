import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startSandbox, advanceSandboxMonth, summarizeSandbox, applyHousingPlan, quoteHousing, buyCar, tradeInCar } from '../src/game/sandbox.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'
import { getCashFlowBreakdown } from '../src/game/sandboxEffects.ts'
import {
  EVENT_DECK, EVENT_FOLLOW_UPS, openManualEvent, getEventDefinition, triggerEventFollowUp,
  previewEventDecision, confirmEventDecision, previewEventNextMonth, revealMonthlyEvents, setEventMode,
} from '../src/game/events.ts'
import { getRunCollection, mergeEventCollections, parseEventCollection } from '../src/components/events/eventCollection.ts'
import { forecastSandboxOutlook, getForecastExpenseIncrease } from '../src/lib/sandboxOutlook.ts'
import { getPostGradOffer } from '../src/game/collegeTimeline.ts'

const start = (i = 0) => startSandbox(sandboxPresets[i].profile, { mode: 'Peaceful', seed: 108 })
const zero = { checking: 0, savings: 0, investments: 0, financed: 0, termMonths: 0 }
const split = { ...zero, checking: 300, savings: 200, financed: 600, termMonths: 6 }
const car = { price: 1200, downPayment: 0, annualRate: 0, termMonths: 12, monthlyCosts: 30 }
function decide(state, event, choice, payment = zero) {
  const next = openManualEvent(state, event, 4)
  const preview = previewEventDecision(next, next.events.pending.at(-1).id, choice, payment)
  assert.ok(preview, event)
  return confirmEventDecision(next, preview)
}

test('all 25 cards have distinct illustrations, valid branches, defaults and emergency exits', () => {
  assert.equal(new Set(EVENT_DECK.map(card => card.id)).size, 25)
  assert.equal(new Set(EVENT_DECK.map(card => card.artwork)).size, 25)
  assert.deepEqual(Object.values(Object.groupBy(EVENT_DECK, card => card.category)).map(group => group.length), [5,5,5,5,5])
  for (const card of [...EVENT_DECK, ...EVENT_FOLLOW_UPS]) {
    assert.equal(new Set(card.choices.map(choice => choice.id)).size, card.choices.length)
    if (card.urgency === 'emergency') assert.ok(card.choices.some(choice => !choice.cost && !choice.housing))
    if (card.urgency === 'deadline' || card.urgency === 'informational') {
      assert.ok(card.choices.some(choice => choice.id === card.defaultChoiceId && !choice.cost))
    }
    for (const choice of card.choices) {
      if (choice.followUp) assert.ok(getEventDefinition(choice.followUp.eventId).followUpOnly)
    }
  }
})

test('October laptop quote, receipt, next month and payoff reconcile to cents without double booking', () => {
  const run = openManualEvent(advanceSandboxMonth(start()), 'laptop-breakdown', 4)
  assert.equal(advanceSandboxMonth(run), run)
  const id = run.events.pending[0].id
  const before = structuredClone(run)
  const preview = previewEventDecision(run, id, 'new', split)
  const predicted = previewEventNextMonth(run, preview)
  assert.deepEqual(run, before)
  assert.equal(preview.totalCost, 1121.16)
  assert.equal(preview.plan.annualRate, 12)
  let result = confirmEventDecision(run, preview)
  assert.equal(confirmEventDecision(result, preview), null)
  assert.equal(confirmEventDecision({...run, checking: run.checking + 1}, preview), null)
  assert.equal(result.checking, run.checking - 300)
  assert.equal(result.profile.savings, run.profile.savings - 200)
  assert.equal(summarizeSandbox(result).eventDebt, 600)
  assert.equal(summarizeSandbox(result).netWorth, summarizeSandbox(run).netWorth - 1100)
  assert.equal(result.events.receipts[0].balancesAfter.netWorth, summarizeSandbox(result).netWorth)
  result = advanceSandboxMonth(result)
  assert.deepEqual(result.lastMonth, predicted)
  assert.equal(result.lastMonth.eventInterest, 6)
  assert.equal(result.lastMonth.eventPayment, 103.53)
  assert.equal(result.events.plans[0].balance, 502.47)
  for (let i = 0; i < 5; i++) result = advanceSandboxMonth(result)
  assert.equal(result.monthsElapsed, 7)
  assert.equal(result.lastMonth.eventPayment, 103.51)
  assert.equal(result.events.receipts[0].plan.balance, 600)
  assert.equal(result.events.plans.length, 0)
  assert.equal(advanceSandboxMonth(result).lastMonth.eventPayment, undefined)
})

test('invalid funding and unavailable terms fail, while zero cash and investment withdrawals work', () => {
  const run = openManualEvent(startSandbox({...start().profile, checking: 0, savings: 0, investments: 1100}), 'laptop-breakdown')
  const id = run.events.pending[0].id
  for (const payment of [split, zero, {...zero, financed:1100, termMonths:9}, {...zero, investments:NaN}]) {
    assert.equal(previewEventDecision(run, id, 'new', payment), null)
  }
  assert.ok(previewEventDecision(run, id, 'borrow', zero))
  const cash = previewEventDecision(run, id, 'new', {...zero, investments:1100})
  assert.equal(confirmEventDecision(run, cash).profile.investments, 0)
  const concert = openManualEvent(start(), 'concert')
  const choice = getEventDefinition('concert').choices.find(option => option.cost)
  assert.equal(previewEventDecision(concert, concert.events.pending[0].id, choice.id, {...zero, financed:choice.cost, termMonths:6}), null)
})

test('car costs stay separate from multiple plans and old engine trouble expires on trade', () => {
  let run = buyCar(start(), car)
  run = decide(run, 'laptop-breakdown', 'new', split)
  run = decide(run, 'dental-visit', 'office', {...zero, financed:620, termMonths:6})
  const totals = summarizeSandbox(run)
  assert.equal(getCashFlowBreakdown(totals, run.profile).carMonthlyTotal, 130)
  run = tradeInCar(openManualEvent(run, 'engine-trouble'), car)
  assert.equal(run.events.pending.length, 0)
  assert.equal(run.events.receipts.at(-1).status, 'expired')
  run = advanceSandboxMonth(run)
  assert.equal(run.lastMonth.eventInstallments.length, 2)
  assert.equal(run.lastMonth.carPayment, 100)
  assert.equal(run.lastMonth.eventPayment, totals.eventPayment)
})

test('deadlines post once, new leases retire prior obligations and invalidate other lease cards', () => {
  let run = openManualEvent(start(2), 'rent-increase')
  run = advanceSandboxMonth(run)
  assert.equal(run.events.receipts[0].status, 'expired')
  assert.equal(run.lastMonth.eventExpenses, 90)
  assert.equal(advanceSandboxMonth(run).lastMonth.eventExpenses, 90)
  const move = quoteHousing(run, 'commuter')
  const flow = summarizeSandbox(run).cashFlow
  run = openManualEvent(run, 'utility-spike')
  run = decide(run, 'roommate-departure', 'move')
  assert.equal(run.events.pending.length, 0)
  assert.equal(summarizeSandbox(run).eventExpenses, 0)
  assert.equal(run.profile.student.housingStyle, 'commuter')
  assert.equal(summarizeSandbox(run).cashFlow, flow - move.expenseChange)
})

test('Peaceful keeps scheduled pay and allows manual follow-ups from the parent receipt', () => {
  let run = decide(start(), 'summer-internship', 'accept')
  run = decide(run, 'laptop-breakdown', 'refurbished', {...zero, checking:650})
  for (let i = 0; i < 4; i++) {
    run = advanceSandboxMonth(run, {revealEvents:true})
    assert.equal(run.lastMonth.eventIncome ?? 0, i === 3 ? 0 : 420)
    assert.equal(run.events.pending.length, 0)
  }
  const child = triggerEventFollowUp(run, run.events.followUps[0].id)
  assert.equal(child.events.pending[0].parentReceiptId, run.events.receipts.at(-1).id)
  assert.deepEqual(getRunCollection(child.events).discovered, [])
})

test('draw frequencies across 10,000 eligible seeds and overlaps respect mode limits', () => {
  for (const [mode, probability] of [['Peaceful',0],['Realistic',.35],['Challenging',.65]]) {
    const run = setEventMode(start(2), mode)
    let draws = 0
    for (let seed = 0; seed < 10000; seed++) draws += revealMonthlyEvents(run, {seed, revealEvents:true}).events.sequence
    assert.ok(Math.abs(draws/10000 - probability) < .015)
    const followUps = EVENT_FOLLOW_UPS.map((card, i) => ({
      id:String(i), eventId:card.id, parentReceiptId:String(i), dueMonth:0, automaticEligible:true, chance:1,
    }))
    const next = revealMonthlyEvents({...run, events:{...run.events, followUps}}, {revealEvents:true})
    const limit = ['Peaceful','Realistic','Challenging'].indexOf(mode)
    assert.equal(next.events.sequence, limit)
    assert.equal(next.events.followUps.length, 2-limit)
    if (limit) assert.equal(next.events.pending[0].eventId, 'laptop-battery')
  }
})

test('only natural encounters earn discovery and persisted badges merge in either order', () => {
  const manual = getRunCollection(decide(start(), 'laptop-breakdown', 'borrow').events)
  const natural = getRunCollection({pending:[{eventId:'laptop-breakdown',origin:'natural'}], receipts:[]})
  const merged = mergeEventCollections(manual,natural)
  assert.deepEqual(merged, mergeEventCollections(natural, manual))
  assert.deepEqual(merged.discovered, ['laptop-breakdown'])
  assert.deepEqual(merged.simulated, ['laptop-breakdown'])
  assert.deepEqual(merged.outcomes, ['laptop-breakdown/borrow'])
  assert.deepEqual(parseEventCollection(JSON.stringify(merged)), merged)
  assert.deepEqual(parseEventCollection('{bad').discovered, [])
})

const model = {expectedNominalReturn:0, expectedVolatility:0, expectedInflationPct:0}
const options = {model, benchmarkApr:4, simulations:24, seed:108}
test('paired paths are deterministic, isolated, and identical without shocks', () => {
  const run = decide(start(2), 'laptop-breakdown', 'new', split)
  const copy = structuredClone(run)
  const args = {...options, run, model:{...model, expectedVolatility:.2}}
  const pair = forecastSandboxOutlook({...args, includeEvents:false, includeJobDelays:false})
  assert.deepEqual(pair.baseline, pair.riskAdjusted)
  const result = forecastSandboxOutlook(args)
  assert.deepEqual(result, forecastSandboxOutlook(args))
  assert.notDeepEqual(result.baseline, result.riskAdjusted)
  assert.deepEqual(run, copy)
})

test('graduation replaces college pay, retains debt and distinguishes recovered shortfalls', () => {
  const profile = {...start(2).profile, checking:0, income:0, expenses:100}
  let run = startSandbox(profile)
  for (let i = 0; i < 23; i++) run = advanceSandboxMonth(run)
  run = decide(run, 'laptop-breakdown', 'new', {...zero, financed:1100, termMonths:6})
  const args = {...options, run, includeEvents:false}
  const {baseline, riskAdjusted} = forecastSandboxOutlook(args)
  const career = getPostGradOffer(profile.student)
  const end = summarizeSandbox(run).netWorth - 100 + 59*(career.income-career.expenses) - run.events.plans[0].totalInterest
  assert.equal(baseline.points[5].p50, Math.round(end))
  assert.equal(baseline.checkingShortfallPct, 100)
  assert.equal(baseline.endingNegativeCheckingPct, 0)
  const support = forecastSandboxOutlook({...args, temporaryIncome:800})
  assert.ok(support.riskAdjusted.points[5].p10 > riskAdjusted.points[5].p10)
  assert.deepEqual(support.baseline, baseline)
})

test('forecast rent increases start with bill 13 and follow the current lease', () => {
  const dorm = start()
  const monthlyIncrease = (run, forecastStart = 0) => getForecastExpenseIncrease(run, forecastStart, 0, .05)
  assert.equal(monthlyIncrease({ ...dorm, monthsElapsed: 11 }), 0)
  assert.equal(monthlyIncrease({ ...dorm, monthsElapsed: 12 }), 38)
  assert.equal(monthlyIncrease({ ...dorm, monthsElapsed: 12 }, 12), 38)
  assert.equal(monthlyIncrease({ ...dorm, monthsElapsed: 13 }, 13), 0)
  assert.equal(monthlyIncrease({ ...dorm, monthsElapsed: 24 }, 13), 38)
  assert.equal(monthlyIncrease({ ...dorm, monthsElapsed: 48 }), 0)

  const apartment = applyHousingPlan({ ...dorm, monthsElapsed: 15 }, 'shared_apt')
  assert.ok(apartment)
  assert.equal(apartment.housingLeaseStartedAt, 15)
  assert.equal(monthlyIncrease({ ...apartment, monthsElapsed: 26 }), 0)
  assert.equal(monthlyIncrease({ ...apartment, monthsElapsed: 27 }), 41)
  const { housingLeaseStartedAt: _, ...legacyMovedRun } = apartment
  assert.equal(monthlyIncrease({ ...legacyMovedRun, monthsElapsed: 27 }, 16), 0)
  assert.equal(monthlyIncrease({ ...legacyMovedRun, monthsElapsed: 28 }, 16), 41)
  assert.equal(monthlyIncrease({ ...start(1), monthsElapsed: 12 }), 0)
})

test('budget assumptions affect both forecast paths without changing game bills', () => {
  const run = decide(start(2), 'laptop-breakdown', 'new', split)
  const stored = structuredClone(run)
  const args = { ...options, run, includeEvents: false }
  const current = forecastSandboxOutlook(args)
  assert.deepEqual(forecastSandboxOutlook({ ...args, annualLivingCostPct: 0, annualRentRenewalPct: 0 }), current)
  const costs = { ...args, annualLivingCostPct: 3.26, annualRentRenewalPct: 2.78 }
  const stressed = forecastSandboxOutlook(costs)
  const supported = forecastSandboxOutlook({ ...costs, temporaryIncome: 500 })
  assert.ok(stressed.baseline.points[5].p50 < current.baseline.points[5].p50)
  assert.ok(stressed.riskAdjusted.points[5].p50 < current.riskAdjusted.points[5].p50)
  assert.deepEqual(supported.baseline, stressed.baseline)
  assert.ok(supported.riskAdjusted.points[5].p10 > stressed.riskAdjusted.points[5].p10)

  const bills = { ...run, monthsElapsed: 12 }
  const ordinary = advanceSandboxMonth(bills, { revealEvents: false })
  const projected = advanceSandboxMonth(bills, {
    revealEvents: false,
    forecastExpenseIncrease: prepared => getForecastExpenseIncrease(prepared, 0, .0326, .0278),
  })
  assert.deepEqual(projected.events.plans, ordinary.events.plans)
  assert.deepEqual(projected.profile, ordinary.profile)
  assert.equal(Math.round((ordinary.checking - projected.checking) * 100), 3910)
  assert.deepEqual(run, stored)
})
