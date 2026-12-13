import { drawOpportunity, followUpDraw } from './forks/calendar.ts'
import { EVENT_DECK, EVENT_FOLLOW_UPS } from '../data/events.ts'
import { defaultFredDataset } from '../data/fredBenchmarks.ts'
import { isMoney, nextInstallment, quoteMonthlyInstallment, roundMoney } from '../lib/installments.ts'
import { getAcademicStatus } from './collegeTimeline.ts'
import { advanceSandboxMonth, applyHousingQuote, quoteHousing, summarizeSandbox } from './sandbox.ts'
import type { SandboxState } from './sandbox.ts'
import type {
  EventChoiceQuote, EventDecisionPreview, EventDefinition, EventFollowUp, EventInstallment,
  EventMode, EventMonthOptions, EventOccurrence, EventPayment, EventPlan, EventReceipt,
  EventRecurringChange, EventRunState,
} from './eventTypes.ts'

export * from './eventTypes.ts'
export { EVENT_DECK, EVENT_FOLLOW_UPS } from '../data/events.ts'

export { EVENT_DRAW_CHANCE } from './forks/calendar.ts'
export const EVENT_REVEAL_LIMIT: Record<EventMode, number> = { Peaceful: 0, Realistic: 1, Challenging: 2 }
export const DEFAULT_EVENT_BENCHMARK = defaultFredDataset.series.fedFunds.latest

const eventDefinitions = new Map(
  [...EVENT_DECK, ...EVENT_FOLLOW_UPS].map((definition) => [definition.id, definition]),
)
const emptyPayment: EventPayment = { checking: 0, savings: 0, investments: 0, financed: 0, termMonths: 0 }

export function createEventRun(mode: EventMode = 'Realistic', seed = 0): EventRunState {
  return {
    mode, seed, sequence: 0, leaseVersion: 0, vehicleVersion: 0,
    pending: [], receipts: [], plans: [], followUps: [], recurring: [], lastNaturalMonth: {},
  }
}

export function getEventDefinition(eventId: string): EventDefinition | undefined {
  return eventDefinitions.get(eventId)
}

export function setEventMode(state: SandboxState, mode: EventMode): SandboxState {
  return state.events.mode === mode ? state : { ...state, events: { ...state.events, mode } }
}

function eventEligibility(
  state: SandboxState, definition: EventDefinition, context: 'manual' | 'natural' | 'pending',
): string | null {
  const { eligibility } = definition
  const { student } = state.profile
  const status = getAcademicStatus(state.monthsElapsed, student)
  if (eligibility.student && (!student || status.isGraduated)) return 'Available during college enrollment.'
  if (eligibility.car && !state.car) return 'Requires a car in this run.'
  if (eligibility.housing && (!student || !eligibility.housing.includes(student.housingStyle))) {
    return 'Requires an eligible housing plan in this run.'
  }
  if (eligibility.income && state.profile.income <= 0) return 'Requires regular income in this run.'
  if (context !== 'pending') {
    if (eligibility.minStudentMonthsRemaining && status.monthsRemaining < eligibility.minStudentMonthsRemaining) {
      return 'There is too little time left before graduation.'
    }
    if (eligibility.maxStudentMonthsRemaining && status.monthsRemaining > eligibility.maxStudentMonthsRemaining) {
      return 'Available close to graduation.'
    }
  }
  if (context === 'natural' && eligibility.monthsOfYear && !eligibility.monthsOfYear.includes(state.monthsElapsed % 12)) {
    return 'Available in a different part of the school year.'
  }
  return null
}

export function getEventEligibilityMessage(state: SandboxState, eventId: string): string | null {
  const definition = getEventDefinition(eventId)
  if (!definition || definition.followUpOnly) return 'Available through its original decision in the Field Journal.'
  if (state.events.pending.some((event) => event.eventId === eventId)) return 'This event is already pending.'
  if (state.events.receipts.some((receipt) =>
    receipt.eventId === eventId && receipt.origin === 'manual' && receipt.openedMonth === state.monthsElapsed)) {
    return 'You already simulated this card this month.'
  }
  return eventEligibility(state, definition, 'manual')
}

export function canOpenManualEvent(state: SandboxState, eventId: string): boolean {
  return getEventEligibilityMessage(state, eventId) === null
}

function matchesEventContext(state: SandboxState, context: { leaseVersion?: number; vehicleVersion?: number }) {
  return (context.leaseVersion === undefined || context.leaseVersion === state.events.leaseVersion)
    && (context.vehicleVersion === undefined || context.vehicleVersion === state.events.vehicleVersion)
}

function isAvailableOccurrence(state: SandboxState, occurrence: EventOccurrence) {
  const definition = getEventDefinition(occurrence.eventId)
  return Boolean(definition && matchesEventContext(state, occurrence) && !eventEligibility(state, definition, 'pending'))
}

export function getBlockingEvents(state: SandboxState): EventOccurrence[] {
  return state.events.pending.filter((occurrence) =>
    getEventDefinition(occurrence.eventId)?.urgency === 'emergency' && isAvailableOccurrence(state, occurrence))
}

function createOccurrence(
  state: SandboxState,
  definition: EventDefinition,
  origin: EventOccurrence['origin'],
  benchmarkApr: number,
  followUp?: EventFollowUp,
  recordReceipts = true,
  opportunityKey?: string,
): SandboxState {
  const sequence = state.events.sequence + 1
  const occurrence: EventOccurrence = {
    id: `event-${state.events.seed}-${sequence}`,
    eventId: definition.id,
    origin,
    ...(opportunityKey ? { opportunityKey } : {}),
    openedMonth: state.monthsElapsed,
    deadlineMonth: definition.deadlineMonths === undefined ? null : state.monthsElapsed + definition.deadlineMonths,
    benchmarkApr: isMoney(benchmarkApr) ? benchmarkApr : DEFAULT_EVENT_BENCHMARK,
    ...(definition.eligibility.housing ? { leaseVersion: state.events.leaseVersion } : {}),
    ...(definition.eligibility.car ? { vehicleVersion: state.events.vehicleVersion } : {}),
    ...(followUp ? {
      parentReceiptId: followUp.parentReceiptId,
      ...(followUp.leaseVersion === undefined ? {} : { leaseVersion: followUp.leaseVersion }),
      ...(followUp.vehicleVersion === undefined ? {} : { vehicleVersion: followUp.vehicleVersion }),
    } : {}),
  }
  const opened: SandboxState = {
    ...state,
    events: {
      ...state.events,
      sequence,
      pending: [...state.events.pending, occurrence],
      followUps: followUp ? state.events.followUps.filter((item) => item.id !== followUp.id) : state.events.followUps,
      lastNaturalMonth: origin === 'natural'
        ? { ...state.events.lastNaturalMonth, [definition.id]: state.monthsElapsed }
        : state.events.lastNaturalMonth,
    },
  }
  if (definition.urgency !== 'informational' || !definition.defaultChoiceId) return opened
  const preview = previewEventDecision(opened, occurrence.id, definition.defaultChoiceId, emptyPayment)
  return preview ? applyEventDecision(opened, preview, 'resolved', state.monthsElapsed, recordReceipts) : opened
}

export function openManualEvent(state: SandboxState, eventId: string, benchmarkApr = DEFAULT_EVENT_BENCHMARK): SandboxState | null {
  const definition = getEventDefinition(eventId)
  if (!definition || !canOpenManualEvent(state, eventId)) return null
  return createOccurrence(state, definition, 'manual', benchmarkApr)
}

function followUpApplicable(state: SandboxState, followUp: EventFollowUp): boolean {
  const definition = getEventDefinition(followUp.eventId)
  return Boolean(definition && matchesEventContext(state, followUp) && !eventEligibility(state, definition, 'pending'))
}

export function canTriggerEventFollowUp(state: SandboxState, followUpId: string): boolean {
  if (state.events.mode !== 'Peaceful') return false
  const followUp = state.events.followUps.find((item) => item.id === followUpId)
  return Boolean(followUp && followUpApplicable(state, followUp)
    && !state.events.pending.some((event) => event.eventId === followUp.eventId))
}

export function triggerEventFollowUp(
  state: SandboxState, followUpId: string, benchmarkApr = DEFAULT_EVENT_BENCHMARK,
): SandboxState | null {
  const followUp = state.events.followUps.find((item) => item.id === followUpId)
  if (!followUp || !canTriggerEventFollowUp(state, followUpId)) return null
  const definition = getEventDefinition(followUp.eventId)
  return definition ? createOccurrence(state, definition, 'manual', benchmarkApr, followUp) : null
}

export function getMonthlyEventBudget(state: SandboxState, month: number) {
  let income = 0
  let expenses = 0
  let leaseExpenses = 0
  for (const change of state.events.recurring) {
    if (change.startsMonth > month || (change.endsMonth !== null && change.endsMonth < month)) continue
    if (change.scope === 'lease' && change.leaseVersion !== state.events.leaseVersion) continue
    if ((change.scope === 'student' || change.scope === 'lease') && (state.postGradStarted
      || getAcademicStatus(month - 1, state.profile.student).isGraduated)) continue
    income += change.income ?? 0
    expenses += change.expenses ?? 0
    if (change.scope === 'lease') leaseExpenses += change.expenses ?? 0
  }
  return {
    leaseExpenses: roundMoney(leaseExpenses),
    income: roundMoney(Math.max(-state.profile.income, income)),
    expenses: roundMoney(Math.max(-state.profile.expenses, expenses)),
  }
}

function nextBudgetChanges(
  state: SandboxState, occurrence: EventOccurrence, choice: EventChoiceQuote['choice'], leaseVersion: number,
) {
  const month = state.monthsElapsed
  const budget = choice.budget
  let recurring = state.events.recurring
  if (state.events.leaseVersion !== leaseVersion) {
    recurring = recurring.filter((change) => change.scope !== 'lease')
  }
  if (budget?.endsEffectsFromParent && occurrence.parentReceiptId) {
    recurring = recurring.filter((change) => change.receiptId !== occurrence.parentReceiptId)
  }
  if (budget?.income || budget?.expenses) {
    const change: EventRecurringChange = {
      ...budget,
      receiptId: occurrence.id,
      startsMonth: month + 1,
      endsMonth: budget.months === undefined ? null : month + budget.months,
      ...(budget.scope === 'lease' ? { leaseVersion } : {}),
    }
    recurring = [...recurring, change]
  }
  return recurring
}

export function getEventChoiceQuote(state: SandboxState, occurrenceId: string, choiceId: string): EventChoiceQuote | null {
  const occurrence = state.events.pending.find((event) => event.id === occurrenceId)
  if (!occurrence || !isAvailableOccurrence(state, occurrence)) return null
  const definition = getEventDefinition(occurrence.eventId)
  const choice = definition?.choices.find((offer) => offer.id === choiceId)
  if (!choice) return null
  const housing = choice.housing ? quoteHousing(state, choice.housing, true) : null
  if (choice.housing && (!housing || !isMoney(housing.expenses))) return null
  const changedHousing = housing && choice.housing
    ? applyHousingQuote(state, choice.housing, housing)
    : state
  const originalBudget = getMonthlyEventBudget(state, state.monthsElapsed + 1)
  const recurring = nextBudgetChanges(state, occurrence, choice, changedHousing.events.leaseVersion)
  const newBudget = getMonthlyEventBudget({
    ...changedHousing,
    events: { ...changedHousing.events, recurring },
  }, state.monthsElapsed + 1)
  return {
    occurrenceId,
    eventId: occurrence.eventId,
    choice,
    cost: roundMoney((choice.cost ?? 0) + Math.max(0, housing?.due ?? 0)),
    income: choice.income ?? 0,
    depositRefund: roundMoney(Math.max(0, -(housing?.due ?? 0))),
    benchmarkApr: occurrence.benchmarkApr,
    annualRate: choice.financing ? roundMoney(occurrence.benchmarkApr + choice.financing.premium) : null,
    terms: choice.financing?.terms ?? [],
    balanceAvailable: {
      checking: Math.max(0, state.checking),
      savings: state.profile.savings,
      investments: state.profile.investments,
    },
    monthlyIncomeChange: roundMoney(newBudget.income - originalBudget.income),
    monthlyExpenseChange: roundMoney((housing?.monthlyChange ?? 0) + newBudget.expenses - originalBudget.expenses),
  }
}

function quoteEventPlan(
  quote: EventChoiceQuote, principal: number, termMonths: number, month: number,
): EventPlan | null {
  if (quote.annualRate === null || !quote.choice.financing || !quote.terms.includes(termMonths)) return null
  const monthlyPayment = roundMoney(quoteMonthlyInstallment(principal, quote.annualRate, termMonths))
  if (!isMoney(monthlyPayment)) return null
  let balance = principal
  let totalPayments = 0
  let totalInterest = 0
  let finalPayment = 0
  let payoffMonth = month
  for (let remaining = termMonths; remaining > 0 && balance > 0; remaining--) {
    const installment = nextInstallment(balance, quote.annualRate, monthlyPayment, remaining)
    totalPayments = roundMoney(totalPayments + installment.payment)
    totalInterest = roundMoney(totalInterest + installment.interest)
    balance = installment.balance
    finalPayment = installment.payment
    payoffMonth++
  }
  if (!isMoney(totalPayments) || !isMoney(totalInterest) || balance !== 0) return null
  return {
    id: quote.occurrenceId,
    eventId: quote.eventId,
    title: getEventDefinition(quote.eventId)?.title ?? quote.eventId,
    principal,
    balance: principal,
    annualRate: quote.annualRate,
    benchmarkApr: quote.benchmarkApr,
    premium: quote.choice.financing.premium,
    termMonths,
    monthlyPayment,
    monthsRemaining: termMonths,
    totalInterest,
    totalPayments,
    firstDueMonth: month + 1,
    nextDueMonth: month + 1,
    payoffMonth,
    finalPayment,
  }
}

export function previewEventDecision(
  state: SandboxState, occurrenceId: string, choiceId: string, payment: EventPayment,
): EventDecisionPreview | null {
  const quote = getEventChoiceQuote(state, occurrenceId, choiceId)
  if (!quote) return null
  const { checking, savings, investments, financed, termMonths } = payment
  if (![checking, savings, investments, financed].every(isMoney)
    || !Number.isSafeInteger(termMonths) || termMonths < 0) return null
  const split = {
    checking: roundMoney(checking),
    savings: roundMoney(savings),
    investments: roundMoney(investments),
    financed: roundMoney(financed),
    termMonths,
  }
  const cashDue = roundMoney(split.checking + split.savings + split.investments)
  if (split.checking > quote.balanceAvailable.checking || split.savings > quote.balanceAvailable.savings
    || split.investments > quote.balanceAvailable.investments
    || roundMoney(cashDue + split.financed) !== quote.cost
    || (!split.financed && split.termMonths !== 0)) return null

  const month = state.monthsElapsed
  const plan = split.financed ? quoteEventPlan(quote, split.financed, termMonths, month) : null
  if (split.financed && !plan) return null
  const nextChecking = roundMoney(state.checking - split.checking + quote.income + quote.depositRefund)
  if (!Number.isSafeInteger(Math.round(nextChecking * 100))) return null
  return {
    ...quote,
    month,
    payment: split,
    plan,
    cashDue,
    totalCost: roundMoney(quote.cost + (plan?.totalInterest ?? 0)),
    netWorthChange: roundMoney(quote.income - (quote.choice.cost ?? 0)),
  }
}

function applyEventDecision(
  state: SandboxState,
  preview: EventDecisionPreview,
  status: EventReceipt['status'],
  receiptMonth: number,
  recordReceipts: boolean,
): SandboxState {
  const occurrence = state.events.pending.find((event) => event.id === preview.occurrenceId)!
  const { choice, payment, plan } = preview
  const housing = choice.housing ? quoteHousing(state, choice.housing, true) : null
  const afterHousing = housing && choice.housing ? applyHousingQuote(state, choice.housing, housing) : state
  const recurring = nextBudgetChanges(state, occurrence, choice, afterHousing.events.leaseVersion)
  const followUps = [...afterHousing.events.followUps]
  if (choice.followUp) {
    const { eventId, afterMonths, chance } = choice.followUp
    const parent = occurrence.opportunityKey ?? `${occurrence.origin}-${occurrence.eventId}-${occurrence.openedMonth}`
    followUps.push({
      id: `follow-up-${occurrence.id}-${eventId}`,
      eventId,
      parentReceiptId: occurrence.id,
      dueMonth: receiptMonth + afterMonths,
      chance,
      leaseVersion: occurrence.leaseVersion,
      vehicleVersion: occurrence.vehicleVersion,
      automaticEligible: followUpDraw(state.events.seed, receiptMonth, parent, choice.id, eventId) < chance,
    })
  }
  const next: SandboxState = {
    ...afterHousing,
    checking: roundMoney(state.checking - payment.checking + preview.income + preview.depositRefund),
    profile: {
      ...afterHousing.profile,
      savings: roundMoney(state.profile.savings - payment.savings),
      investments: roundMoney(state.profile.investments - payment.investments),
    },
    events: {
      ...afterHousing.events,
      pending: afterHousing.events.pending.filter((item) => item.id !== occurrence.id),
      recurring,
      plans: plan ? [...state.events.plans, plan] : state.events.plans,
      followUps,
    },
  }
  if (!recordReceipts) return next
  const receipt: EventReceipt = {
    id: occurrence.id,
    occurrenceId: occurrence.id,
    eventId: occurrence.eventId,
    origin: occurrence.origin,
    opportunityKey: occurrence.opportunityKey,
    openedMonth: occurrence.openedMonth,
    deadlineMonth: occurrence.deadlineMonth,
    parentReceiptId: occurrence.parentReceiptId,
    month: receiptMonth,
    status,
    choiceId: choice.id,
    choiceTitle: choice.title,
    description: choice.description,
    cost: preview.cost,
    income: preview.income,
    depositRefund: preview.depositRefund,
    payment: { ...payment },
    plan: plan ? { ...plan } : null,
    cashDue: preview.cashDue,
    totalCost: preview.totalCost,
    netWorthChange: preview.netWorthChange,
    monthlyIncomeChange: preview.monthlyIncomeChange,
    monthlyExpenseChange: preview.monthlyExpenseChange,
    balancesAfter: receiptBalances(next),
  }
  return { ...next, events: { ...next.events, receipts: [...next.events.receipts, receipt] } }
}

function receiptBalances(state: SandboxState): EventReceipt['balancesAfter'] {
  const { checking, savings, investments, netWorth } = summarizeSandbox(state)
  return { checking, savings, investments, netWorth }
}

export function confirmEventDecision(
  state: SandboxState, preview: EventDecisionPreview, options: { recordReceipts?: boolean } = {},
): SandboxState | null {
  const current = previewEventDecision(state, preview.occurrenceId, preview.choice.id, preview.payment)
  if (!current || JSON.stringify(current) !== JSON.stringify(preview)) return null
  const record = options.recordReceipts !== false
  const next = applyEventDecision(state, current, 'resolved', current.month, record)
  return current.choice.housing ? reconcileEventContext(next, record) : next
}

export function previewEventNextMonth(state: SandboxState, preview: EventDecisionPreview): SandboxState['lastMonth'] {
  const confirmed = confirmEventDecision(state, preview, { recordReceipts: false })
  return confirmed
    ? advanceSandboxMonth(confirmed, { recordHistory: false, recordReceipts: false, ignoreBlockingEvents: true }).lastMonth
    : null
}

function expireWithoutChoice(
  state: SandboxState, occurrence: EventOccurrence, month: number, description: string, recordReceipts: boolean,
): SandboxState {
  const pending = state.events.pending.filter((item) => item.id !== occurrence.id)
  if (!recordReceipts) return { ...state, events: { ...state.events, pending } }
  const receipt: EventReceipt = {
    id: occurrence.id,
    occurrenceId: occurrence.id,
    eventId: occurrence.eventId,
    origin: occurrence.origin,
    opportunityKey: occurrence.opportunityKey,
    openedMonth: occurrence.openedMonth,
    deadlineMonth: occurrence.deadlineMonth,
    parentReceiptId: occurrence.parentReceiptId,
    month,
    status: 'expired',
    choiceId: null,
    choiceTitle: 'Expired',
    description,
    cost: 0,
    income: 0,
    depositRefund: 0,
    payment: { ...emptyPayment },
    plan: null,
    cashDue: 0,
    totalCost: 0,
    netWorthChange: 0,
    monthlyIncomeChange: 0,
    monthlyExpenseChange: 0,
    balancesAfter: receiptBalances(state),
  }
  return { ...state, events: { ...state.events, pending, receipts: [...state.events.receipts, receipt] } }
}

export function reconcileEventContext(state: SandboxState, recordReceipts = true): SandboxState {
  let next = state
  for (const occurrence of state.events.pending) {
    if (!isAvailableOccurrence(next, occurrence)) {
      next = expireWithoutChoice(next, occurrence, state.monthsElapsed, 'This card no longer applies to your situation.', recordReceipts)
    }
  }
  const followUps = next.events.followUps.filter((item) => followUpApplicable(next, item))
  return followUps.length === next.events.followUps.length ? next
    : { ...next, events: { ...next.events, followUps } }
}

export function resolveEventDeadlines(state: SandboxState, month: number, recordReceipts: boolean): SandboxState {
  let next = reconcileEventContext(state, recordReceipts)
  for (const occurrence of next.events.pending) {
    if (occurrence.deadlineMonth === null || occurrence.deadlineMonth > month) continue
    const choiceId = getEventDefinition(occurrence.eventId)?.defaultChoiceId
    const preview = choiceId ? previewEventDecision(next, occurrence.id, choiceId, emptyPayment) : null
    next = preview
      ? applyEventDecision(next, preview, 'expired', month, recordReceipts)
      : expireWithoutChoice(next, occurrence, month, 'The offer expired. No payment was made.', recordReceipts)
  }
  return next
}

export function getEventInstallments(state: SandboxState, month: number) {
  const installments: EventInstallment[] = []
  const plans: EventPlan[] = []
  for (const plan of state.events.plans) {
    if (plan.nextDueMonth > month) {
      plans.push(plan)
      continue
    }
    const installment = nextInstallment(plan.balance, plan.annualRate, plan.monthlyPayment, plan.monthsRemaining)
    installments.push({ ...installment, planId: plan.id, eventId: plan.eventId, title: plan.title })
    if (installment.balance > 0) {
      plans.push({
        ...plan,
        balance: installment.balance,
        monthsRemaining: plan.monthsRemaining - 1,
        nextDueMonth: month + 1,
      })
    }
  }
  return {
    installments,
    plans,
    payment: roundMoney(installments.reduce((total, installment) => total + installment.payment, 0)),
    interest: roundMoney(installments.reduce((total, installment) => total + installment.interest, 0)),
  }
}

function canDeliver(state: SandboxState, definition: EventDefinition): boolean {
  const last = state.events.lastNaturalMonth[definition.id]
  return !definition.followUpOnly && (last === undefined || state.monthsElapsed - last >= definition.cooldownMonths)
    && !state.events.pending.some((item) => item.eventId === definition.id)
    && !eventEligibility(state, definition, 'natural')
}

export function revealMonthlyEvents(state: SandboxState, options: EventMonthOptions): SandboxState {
  const recordReceipts = options.recordReceipts !== false
  let next = reconcileEventContext(state, recordReceipts)
  const { opportunity } = options
  const mode = opportunity?.mode ?? state.events.mode
  const limit = options.revealEvents ? EVENT_REVEAL_LIMIT[mode] : 0
  if (limit === 0) return next
  const month = state.monthsElapsed
  const seed = options.seed ?? state.events.seed
  const benchmarkApr = options.benchmarkApr ?? DEFAULT_EVENT_BENCHMARK
  if (opportunity?.eventId && opportunity.month === month) {
    const card = getEventDefinition(opportunity.eventId)
    if (card && canDeliver(next, card)) {
      next = createOccurrence(next, card, 'natural', benchmarkApr, undefined, recordReceipts, opportunity.key)
    }
  }
  const due = next.events.followUps
    .filter((item) => item.automaticEligible && item.dueMonth <= month)
    .sort((first, second) => first.dueMonth - second.dueMonth || first.parentReceiptId.localeCompare(second.parentReceiptId) || first.id.localeCompare(second.id))
  let revealed = 0
  for (const followUp of due) {
    const definition = getEventDefinition(followUp.eventId)
    if (!definition || !followUpApplicable(next, followUp)
      || next.events.pending.some((item) => item.eventId === followUp.eventId)) continue
    next = createOccurrence(next, definition, 'natural', benchmarkApr, followUp, recordReceipts)
    revealed++
    if (!opportunity && revealed === limit) return next
  }
  // A recorded quiet or skipped month also consumes the shared draw.
  if (opportunity) return next
  const candidate = drawOpportunity(seed, month, mode, (card) => canDeliver(next, card))
  return candidate ? createOccurrence(next, candidate, 'natural', benchmarkApr, undefined, recordReceipts) : next
}
