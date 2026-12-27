import { getAcademicStatus, getPostGradOffer, HOUSING_STYLES } from '../game/collegeTimeline.ts'
import { confirmEventDecision, getEventChoiceQuote, getEventDefinition, previewEventDecision } from '../game/events.ts'
import type { EventChoiceQuote, EventDecisionPreview, EventMode, EventOccurrence, EventPayment } from '../game/eventTypes.ts'
import { advanceSandboxMonth, launchPostGradCareer, summarizeSandbox } from '../game/sandbox.ts'
import type { SandboxState } from '../game/sandbox.ts'
import { isMoney, roundMoney } from './installments.ts'
import type { FredMacroModel } from './macroAnalytics.ts'
import { mulberry32, nextStandardNormal, percentile } from './monteCarlo.ts'
import type { ForecastPoint } from './monteCarlo.ts'

export const OUTLOOK_YEARS = 5
export const OUTLOOK_SIMULATIONS = 300
export const OUTLOOK_SEED = 108
export const MAX_OUTLOOK_COST_RATE_PCT = 100
export const ESSENTIAL_EXPENSE_SHARE = 0.70
export const JOB_DELAY_SCENARIOS = [
  { months: 0, share: 50 },
  { months: 3, share: 30 },
  { months: 6, share: 20 },
] as const

const MONTHS = OUTLOOK_YEARS * 12

export const BEHAVIOR_PROFILES = ['Frugal', 'Balanced', 'Flexible'] as const
export type BehaviorProfile = (typeof BEHAVIOR_PROFILES)[number]

type OutlookPoint = Pick<ForecastPoint, 'year' | 'label' | 'p10' | 'p50' | 'p90'>
type OutlookScenario = {
  points: OutlookPoint[]
  checkingShortfallPct: number
  endingNegativeCheckingPct: number
}

export type SandboxOutlook = {
  baseline: OutlookScenario
  riskAdjusted: OutlookScenario
  simulations: number
  eventMode: Exclude<EventMode, 'Peaceful'>
}

export type SandboxOutlookOptions = {
  run: SandboxState
  model: Pick<FredMacroModel, 'expectedNominalReturn' | 'expectedVolatility' | 'expectedInflationPct'>
  benchmarkApr: number
  behavior?: BehaviorProfile
  temporaryIncome?: number
  annualLivingCostPct?: number
  annualRentRenewalPct?: number
  simulations?: number
  seed?: number
  includeEvents?: boolean
  includeJobDelays?: boolean
}

export function getOutlookEventMode(mode: EventMode): SandboxOutlook['eventMode'] {
  return mode === 'Challenging' ? 'Challenging' : 'Realistic'
}

export function getJobSearchExpenses(run: SandboxState) {
  return roundMoney(getPostGradOffer(run.profile.student).expenses * ESSENTIAL_EXPENSE_SHARE)
}

export function drawJobDelay(draw: number) {
  let threshold = 0
  for (const { months, share } of JOB_DELAY_SCENARIOS) {
    threshold += share / 100
    if (draw < threshold) return months
  }
  return JOB_DELAY_SCENARIOS.at(-1)!.months
}

function splitCash(quote: EventChoiceQuote, cash: number, termMonths: number): EventPayment {
  const available = quote.balanceAvailable
  const checking = roundMoney(Math.min(available.checking, cash))
  const savings = roundMoney(Math.min(available.savings, Math.max(0, cash - checking)))
  return {
    checking,
    savings,
    investments: roundMoney(Math.max(0, cash - checking - savings)),
    financed: roundMoney(quote.cost - cash),
    termMonths,
  }
}

function candidatePayments(quote: EventChoiceQuote, reserve: number) {
  const { checking, savings, investments } = quote.balanceAvailable
  const liquid = roundMoney(checking + savings)
  const accessible = roundMoney(liquid + investments)
  const candidates = accessible >= quote.cost ? [splitCash(quote, quote.cost, 0)] : []
  const upfrontAmounts = new Set([
    0,
    Math.min(liquid, quote.cost),
    Math.min(accessible, quote.cost),
    roundMoney(Math.min(quote.cost, Math.max(0, liquid - reserve))),
  ])
  for (const term of quote.terms) {
    for (const upfront of upfrontAmounts) {
      if (upfront < quote.cost) candidates.push(splitCash(quote, upfront, term))
    }
  }
  return candidates
}

function decisionScore(preview: EventDecisionPreview, behavior: BehaviorProfile, reserve: number, remaining: number, studentRemaining: number) {
  const { choice, payment, plan } = preview
  const liquid = preview.balanceAvailable.checking + preview.balanceAvailable.savings
  const postPaymentLiquid = liquid - payment.checking - payment.savings + preview.depositRefund
  const reserveUsed = Math.max(0, Math.min(reserve, liquid) - postPaymentLiquid)
  const isStudentBudget = choice.budget?.scope === 'student' || choice.housing !== undefined
  const budgetMonths = Math.min(remaining, choice.budget?.months ?? remaining, isStudentBudget ? studentRemaining : remaining)
  const financialCost = -preview.netWorthChange + (plan?.totalInterest ?? 0)
    + (preview.monthlyExpenseChange - preview.monthlyIncomeChange) * budgetMonths
  if (behavior === 'Frugal') return financialCost + payment.financed * .05
  const convenience = choice.convenience ?? 0
  const monthlyPayment = plan?.monthlyPayment ?? 0
  return behavior === 'Flexible'
    ? financialCost + reserveUsed * .35 + payment.investments * .3 + monthlyPayment * .3 - convenience * 450
    : financialCost + reserveUsed * .75 + payment.investments * .3 + monthlyPayment * .5 - convenience * 85
}

function compareDecisions(a: EventDecisionPreview, b: EventDecisionPreview) {
  if (a.choice.id !== b.choice.id) return a.choice.id < b.choice.id ? -1 : 1
  return a.payment.financed - b.payment.financed || a.payment.termMonths - b.payment.termMonths
}

export function selectEventDecision(state: SandboxState, occurrence: EventOccurrence, behavior: BehaviorProfile, remainingMonths: number) {
  const definition = getEventDefinition(occurrence.eventId)
  const reserve = summarizeSandbox(state).expenses
  const studentRemaining = getAcademicStatus(state.monthsElapsed, state.profile.student).monthsRemaining
  let best: EventDecisionPreview | null = null
  let bestScore = Infinity
  for (const choice of definition?.choices ?? []) {
    const quote = getEventChoiceQuote(state, occurrence.id, choice.id)
    if (!quote) continue
    for (const payment of candidatePayments(quote, reserve)) {
      const preview = previewEventDecision(state, occurrence.id, choice.id, payment)
      if (!preview) continue
      const score = decisionScore(preview, behavior, reserve, remainingMonths, studentRemaining)
      if (score < bestScore || score === bestScore && best && compareDecisions(preview, best) < 0) {
        best = preview
        bestScore = score
      }
    }
  }
  return best
}

function resolveForecastEvents(state: SandboxState, behavior: BehaviorProfile, remainingMonths: number) {
  let next = state
  for (const occurrence of state.events.pending) {
    const preview = selectEventDecision(next, occurrence, behavior, remainingMonths)
    if (preview) next = confirmEventDecision(next, preview, { recordReceipts: false }) ?? next
  }
  return next
}

function cloneForecastRun(run: SandboxState, eventsEnabled: boolean, eventMode: EventMode, seed: number): SandboxState {
  const followUpRandom = mulberry32(seed ^ 0x4cf5ad43)
  return {
    ...run,
    lastMonth: null,
    history: [],
    events: {
      ...run.events,
      mode: eventMode,
      seed,
      pending: eventsEnabled ? [...run.events.pending] : [],
      followUps: eventsEnabled ? run.events.followUps.map(followUp => ({
        ...followUp,
        automaticEligible: followUpRandom() < followUp.chance,
      })) : [],
      receipts: [],
    },
  }
}

export function applyProjectedBudget(state: SandboxState, jobStartMonth: number, temporaryIncome: number, essentialCosts: number) {
  if (state.postGradStarted || !getAcademicStatus(state.monthsElapsed, state.profile.student).isGraduated) return state
  if (state.monthsElapsed >= jobStartMonth) return launchPostGradCareer(state) ?? state
  return { ...state, profile: { ...state.profile, income: temporaryIncome, expenses: essentialCosts } }
}

export function normalizeOutlookCostRate(value: number) {
  return Number.isFinite(value) ? Math.min(MAX_OUTLOOK_COST_RATE_PCT, Math.max(0, value)) : 0
}

// Charge only increases whose first bill is inside this forecast. The live game
// keeps the agreed budget, so elapsed renewals are never billed retroactively.
export function getForecastExpenseIncrease(
  state: SandboxState,
  forecastStartMonth: number,
  livingRate: number,
  rentRate: number,
) {
  const student = state.profile.student
  const currentMonth = state.monthsElapsed
  const rental = student && student.housingStyle !== 'commuter'
    && !state.postGradStarted && !getAcademicStatus(currentMonth, student).isGraduated
    ? HOUSING_STYLES[student.housingStyle]
    : undefined
  const rent = Math.min(state.profile.expenses, rental?.monthlyRent ?? 0)
  const otherCosts = state.profile.expenses - rent
  const livingYears = (currentMonth - forecastStartMonth) / 12
  // Starting rentals begin at month zero. For an older move with no date,
  // start the clock at the forecast origin rather than guessing tenure.
  const leaseStart = state.housingLeaseStartedAt ?? (state.events.leaseVersion === 0 ? 0 : forecastStartMonth)
  const renewalsToDate = Math.floor((currentMonth - leaseStart) / 12)
  const renewalsBeforeForecast = Math.floor(Math.max(0, forecastStartMonth - leaseStart - 1) / 12)
  const renewalsInForecast = Math.max(0, renewalsToDate - renewalsBeforeForecast)
  return roundMoney(
    otherCosts * ((1 + livingRate) ** livingYears - 1)
    + rent * ((1 + rentRate) ** renewalsInForecast - 1),
  )
}

function recordScenario(buckets: number[][], shortfalls: boolean[], endingShortfalls: boolean[]): OutlookScenario {
  const share = (flags: boolean[]) => 100 * flags.filter(Boolean).length / flags.length
  return {
    points: buckets.map((values, year) => {
      values.sort((a, b) => a - b)
      return {
        year,
        label: year === 0 ? 'Now' : `Year ${year}`,
        p10: Math.round(percentile(values, .1)),
        p50: Math.round(percentile(values, .5)),
        p90: Math.round(percentile(values, .9)),
      }
    }),
    checkingShortfallPct: share(shortfalls),
    endingNegativeCheckingPct: share(endingShortfalls),
  }
}

export function forecastSandboxOutlook({
  run,
  model,
  benchmarkApr,
  behavior = 'Balanced',
  temporaryIncome = 0,
  annualLivingCostPct = 0,
  annualRentRenewalPct = 0,
  simulations = OUTLOOK_SIMULATIONS,
  seed = OUTLOOK_SEED,
  includeEvents = true,
  includeJobDelays = true,
}: SandboxOutlookOptions): SandboxOutlook {
  const count = Number.isFinite(simulations) ? Math.max(1, Math.floor(simulations)) : OUTLOOK_SIMULATIONS
  const safeIncome = isMoney(temporaryIncome) ? roundMoney(temporaryIncome) : 0
  const eventMode = getOutlookEventMode(run.events.mode)
  const marketRandom = mulberry32(seed)
  const eventRandom = mulberry32(seed ^ 0x61c88647)
  const delayRandom = mulberry32(seed ^ 0x9e3779b9)
  const volatility = model.expectedVolatility
  const drift = (model.expectedNominalReturn - volatility ** 2 / 2) / 12
  const monthlyVolatility = volatility / Math.sqrt(12)
  const inflation = 1 + Math.max(0, model.expectedInflationPct) / 100
  const academic = getAcademicStatus(run.monthsElapsed, run.profile.student)
  const graduationBoundary = Math.max(run.monthsElapsed, academic.monthsToGraduation)
  const essentialCosts = getJobSearchExpenses(run)
  const currentNetWorth = summarizeSandbox(run).netWorth
  const livingRate = normalizeOutlookCostRate(annualLivingCostPct) / 100
  const rentRate = normalizeOutlookCostRate(annualRentRenewalPct) / 100
  const options = {
    benchmarkApr,
    recordHistory: false,
    recordReceipts: false,
    ignoreBlockingEvents: true,
    forecastExpenseIncrease: livingRate || rentRate
      ? (state: SandboxState) => getForecastExpenseIncrease(state, run.monthsElapsed, livingRate, rentRate)
      : undefined,
  }
  const baselineBuckets = Array.from({ length: OUTLOOK_YEARS + 1 }, () => new Array<number>(count))
  const riskBuckets = Array.from({ length: OUTLOOK_YEARS + 1 }, () => new Array<number>(count))
  const baselineShortfalls: boolean[] = []
  const riskShortfalls: boolean[] = []
  const baselineEnding: boolean[] = []
  const riskEnding: boolean[] = []

  for (let path = 0; path < count; path++) {
    const eventSeed = Math.floor(eventRandom() * 2 ** 32)
    const delay = includeJobDelays ? drawJobDelay(delayRandom()) : 0
    let baseline = cloneForecastRun(run, false, eventMode, eventSeed)
    let risk = cloneForecastRun(run, includeEvents, eventMode, eventSeed)
    let baselineShortfall = false
    let riskShortfall = false
    baselineBuckets[0][path] = riskBuckets[0][path] = currentNetWorth
    if (includeEvents) risk = resolveForecastEvents(risk, behavior, MONTHS)

    for (let month = 1; month <= MONTHS; month++) {
      const growth = Math.exp(drift + monthlyVolatility * nextStandardNormal(marketRandom))
      baseline = applyProjectedBudget(baseline, graduationBoundary, safeIncome, essentialCosts)
      risk = applyProjectedBudget(risk, graduationBoundary + delay, safeIncome, essentialCosts)
      baseline = advanceSandboxMonth(baseline, options)
      risk = advanceSandboxMonth(risk, { ...options, revealEvents: includeEvents })
      baselineShortfall ||= baseline.checking < 0
      riskShortfall ||= risk.checking < 0
      if (baseline.profile.investments > 0) {
        baseline = { ...baseline, profile: { ...baseline.profile, investments: roundMoney(baseline.profile.investments * growth) } }
      }
      if (risk.profile.investments > 0) {
        risk = { ...risk, profile: { ...risk.profile, investments: roundMoney(risk.profile.investments * growth) } }
      }
      if (includeEvents) risk = resolveForecastEvents(risk, behavior, MONTHS - month)
      riskShortfall ||= risk.checking < 0
      if (month % 12 === 0) {
        const year = month / 12
        const priceLevel = inflation ** year
        baselineBuckets[year][path] = summarizeSandbox(baseline).netWorth / priceLevel
        riskBuckets[year][path] = summarizeSandbox(risk).netWorth / priceLevel
      }
    }
    baselineShortfalls.push(baselineShortfall)
    riskShortfalls.push(riskShortfall)
    baselineEnding.push(baseline.checking < 0)
    riskEnding.push(risk.checking < 0)
  }

  return {
    baseline: recordScenario(baselineBuckets, baselineShortfalls, baselineEnding),
    riskAdjusted: recordScenario(riskBuckets, riskShortfalls, riskEnding),
    simulations: count,
    eventMode,
  }
}
