import { getAcademicStatus } from '../game/collegeTimeline.ts'
import { confirmEventDecision, getEventDefinition, previewEventDecision } from '../game/events.ts'
import type { EventPayment } from '../game/eventTypes.ts'
import { followUpDraw, selectOpportunity, type CalendarMonth } from '../game/forks/calendar.ts'
import { atMonth, type ForkPath } from '../game/forks/session.ts'
import { advanceSandboxMonth, summarizeSandbox, type SandboxState } from '../game/sandbox.ts'
import { isMoney, roundMoney } from './installments.ts'
import { mulberry32, nextStandardNormal, percentile } from './monteCarlo.ts'
import {
  applyProjectedBudget, drawJobDelay, getJobSearchExpenses, OUTLOOK_SEED, OUTLOOK_SIMULATIONS,
  OUTLOOK_YEARS, selectEventDecision, type SandboxOutlookOptions,
} from './sandboxOutlook.ts'

type Options = Omit<SandboxOutlookOptions, 'run' | 'includeEvents'> & {
  mode?: SandboxState['events']['mode']
  a: ForkPath
  b: ForkPath
  month: number
  calendar: Record<number, CalendarMonth>
  rates: Record<number, number>
}

function visibleSnapshot(path: ForkPath, month: number) {
  const run = atMonth(path, month)
  // Legacy event and plan IDs embed the live seed. Preserve their links using
  // only the local sequence number, including references in historical entries.
  const snapshot = {
    ...run,
    events: {
      ...run.events,
      seed: 0,
      followUps: run.events.followUps.map(item => ({ ...item, automaticEligible: false })),
    },
  }
  return JSON.parse(JSON.stringify(snapshot, (key, value) =>
    /^(id|.*Id)$/.test(key) && typeof value === 'string'
      ? value.replace(/event--?\d+-(\d+)/, 'visible-$1') : value)) as SandboxState
}

export function createPairedRequest({ a, b, month, calendar, rates, ...options }: Options) {
  const origin = a.log[0].run
  const lead = Math.max(a.run.monthsElapsed, b.run.monthsElapsed)
  if (!Number.isInteger(month) || month < origin.monthsElapsed || month > lead + OUTLOOK_YEARS * 12) {
    throw new RangeError('Select a month from the fork through five years after the latest played month.')
  }
  return {
    ...options, month, calendar, rates,
    a: visibleSnapshot(a, month), b: visibleSnapshot(b, month),
    historyStart: origin.history.length, receiptStart: origin.events.receipts.length,
    mode: options.mode ?? (a.run.monthsElapsed >= b.run.monthsElapsed ? a : b).run.events.mode,
  }
}
export type PairedRequest = ReturnType<typeof createPairedRequest>

type Decision = {
  month: number
  label: string
  source: 'Mirrored' | 'Substituted' | 'Estimated'
  payment: EventPayment
}

function random(seed: number, month: number, purpose: string) {
  let hash = seed ^ Math.imul(month, 0x9e3779b9)
  for (const char of purpose) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return mulberry32(hash)
}

function project(request: PairedRequest, run: SandboxState, peer: SandboxState, seed: number) {
  const { month, behavior = 'Balanced', model, temporaryIncome = 0 } = request
  const details: Decision[] = []
  const followUps = run.events.followUps.map(item => {
    const parent = run.events.receipts.find(receipt => receipt.id === item.parentReceiptId)
    const key = parent?.opportunityKey ?? `${parent?.origin}-${parent?.eventId}-${parent?.openedMonth}`
    const draw = followUpDraw(seed, parent?.month ?? item.dueMonth, key, parent?.choiceId ?? '', item.eventId)
    return { ...item, automaticEligible: draw < item.chance }
  })
  let state: SandboxState = { ...run, events: { ...run.events, seed, followUps } }
  const graduation = getAcademicStatus(run.monthsElapsed, run.profile.student).monthsToGraduation
  const delay = request.includeJobDelays === false ? 0 : drawJobDelay(random(seed, graduation, 'career')())
  const essential = getJobSearchExpenses(run)
  const income = isMoney(temporaryIncome) ? roundMoney(temporaryIncome) : 0
  const volatility = model.expectedVolatility
  const drift = (model.expectedNominalReturn - volatility ** 2 / 2) / 12
  const history = run.history.slice(request.historyStart).map(item => item.summary)
  let shortfall = run.checking < 0 || history.some(item => item.closingChecking < 0)
  let gains = 0

  function respond() {
    for (const card of state.events.pending) {
      const known = card.opportunityKey && peer.events.receipts.find(receipt =>
        receipt.opportunityKey === card.opportunityKey && receipt.eventId === card.eventId
        && receipt.openedMonth === card.openedMonth
        && (receipt.status === 'resolved' || receipt.month === card.deadlineMonth))
      if (known && known.month > state.monthsElapsed) continue
      const mirrored = known && known.month === state.monthsElapsed && known.choiceId
        ? previewEventDecision(state, card.id, known.choiceId, known.payment) : null
      const preview = mirrored ?? selectEventDecision(state, card, behavior, month - state.monthsElapsed)
      if (!preview) continue
      const next = confirmEventDecision(state, preview)
      if (!next) continue
      details.push({
        month: state.monthsElapsed, label: (getEventDefinition(card.eventId)?.title ?? card.eventId) + ' · ' + preview.choice.title,
        payment: preview.payment, source: mirrored ? 'Mirrored' : known ? 'Substituted' : 'Estimated',
      })
      state = next
      shortfall ||= state.checking < 0
    }
  }

  // An exact snapshot includes the player's unresolved cards. Only decide when projecting forward.
  if (state.monthsElapsed < month) respond()
  for (let date = run.monthsElapsed + 1; date <= month; date++) {
    const opportunity = request.calendar[date] ?? selectOpportunity(seed, date, request.mode, run.profile.student)
    state = applyProjectedBudget(state, graduation + delay, income, essential)
    state = advanceSandboxMonth({ ...state, events: { ...state.events, mode: opportunity.mode } }, {
      benchmarkApr: request.rates[date] ?? request.benchmarkApr, opportunity, revealEvents: true, recordHistory: false,
    })
    if (state.monthsElapsed !== date) throw new Error('No legal response to a blocking card')
    history.push(state.lastMonth!)
    shortfall ||= state.checking < 0
    if (state.profile.investments > 0) {
      const growth = Math.exp(drift + volatility / Math.sqrt(12) * nextStandardNormal(random(seed, date, 'market')))
      const investments = roundMoney(state.profile.investments * growth)
      gains += investments - state.profile.investments
      state = { ...state, profile: { ...state.profile, investments } }
    }
    respond()
  }
  const totals = summarizeSandbox(state)
  const categories = { Earnings: 0, Consumption: 0, 'Car running costs': 0, Interest: 0, 'Investment gains': gains }
  for (const bill of history) {
    categories.Earnings += bill.income
    categories.Consumption -= bill.expenses - bill.carCosts - bill.carPayment - (bill.eventPayment ?? 0)
    categories['Car running costs'] -= bill.carCosts
    categories.Interest -= bill.interest + (bill.eventInterest ?? 0)
  }
  for (const receipt of state.events.receipts.slice(request.receiptStart)) {
    categories.Earnings += receipt.income
    // Event costs can include refundable deposits. Only the expense changes net worth.
    categories.Consumption += receipt.netWorthChange - receipt.income
  }
  return {
    categories, details,
    values: {
      netWorth: totals.netWorth, debt: totals.debt, cashFlow: totals.cashFlow,
      assets: totals.checking + totals.savings + totals.investments + totals.homeValue + totals.carValue + state.housingDeposit,
      checking: totals.checking, savings: totals.savings, investments: totals.investments,
      checkingShortfallPct: shortfall ? 100 : 0, endingNegativeCheckingPct: state.checking < 0 ? 100 : 0,
      mirrored: details.filter(item => item.source === 'Mirrored').length,
      estimated: details.filter(item => item.source === 'Estimated').length,
      substituted: details.filter(item => item.source === 'Substituted').length,
    },
  }
}

function add<T extends Record<string, number>>(target: T, values: T) {
  for (const key in values) target[key] = (target[key] + values[key]) as T[typeof key]
}
function mean<T extends Record<string, number>>(values: T, count: number) {
  for (const key in values) values[key] = (values[key] / count) as T[typeof key]
  return values
}

export function forecastPair(request: PairedRequest) {
  const { a, b, month, seed = OUTLOOK_SEED, simulations = OUTLOOK_SIMULATIONS } = request
  const played = a.monthsElapsed === month && b.monthsElapsed === month
  const count = played ? 1 : Number.isFinite(simulations) ? Math.max(1, Math.floor(simulations)) : OUTLOOK_SIMULATIONS
  const gaps: number[] = []
  const breakdown: Record<string, number> = {}
  let left!: ReturnType<typeof project>
  let right!: ReturnType<typeof project>
  for (let trial = 0; trial < count; trial++) {
    const trialSeed = seed ^ Math.imul(trial + 1, 0x85ebca6b)
    const first = project(request, a, b, trialSeed)
    const second = project(request, b, a, trialSeed)
    gaps.push(Math.round((first.values.netWorth - second.values.netWorth) * 100))
    for (const key of Object.keys(first.categories) as (keyof typeof first.categories)[]) {
      breakdown[key] = (breakdown[key] ?? 0) + Math.round((first.categories[key] - second.categories[key]) * 100)
    }
    if (!trial) {
      left = first
      right = second
    } else {
      add(left.categories, first.categories)
      add(right.categories, second.categories)
      add(left.values, first.values)
      add(right.values, second.values)
    }
  }
  gaps.sort((x, y) => x - y)
  const gap = gaps.reduce((sum, value) => sum + value, 0) / (100 * count)
  mean(breakdown, 100 * count)
  const residual = gap - Object.values(breakdown).reduce((sum, value) => sum + value, 0)
  if (Math.abs(residual) > 1e-7) breakdown['Other changes and rounding'] = residual
  return {
    a: { ...mean(left.values, count), categories: mean(left.categories, count), details: left.details },
    b: { ...mean(right.values, count), categories: mean(right.categories, count), details: right.details },
    simulations: count, breakdown, gap, p10: percentile(gaps, .1) / 100, p90: percentile(gaps, .9) / 100,
    aLeadsPct: 100 * gaps.filter(value => value > 0).length / count,
    bLeadsPct: 100 * gaps.filter(value => value < 0).length / count,
    tiesPct: 100 * gaps.filter(value => value === 0).length / count,
  }
}
export type PairedResult = ReturnType<typeof forecastPair>
