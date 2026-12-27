import { isMoney as validMoney, nextInstallment, quoteMonthlyInstallment, roundMoney as cents } from '../lib/installments.ts'
import type { CarVisualSpec } from '../types/vehicle.ts'
import type { LandmarkId, UnlockedAssets } from '../types/world.ts'
import { getAcademicStatus, getPostGradOffer, HOUSING_STYLES } from './collegeTimeline.ts'
import type { HousingStyle, StudentContext } from './collegeTimeline.ts'
import {
  createEventRun, getBlockingEvents, getEventInstallments, getMonthlyEventBudget,
  reconcileEventContext, resolveEventDeadlines, revealMonthlyEvents,
} from './events.ts'
import type { EventInstallment, EventMode, EventMonthOptions, EventRunState } from './eventTypes.ts'

export type SandboxProfile = {
  age: number
  checking: number
  savings: number
  investments: number
  homeValue: number
  existingDebt: number
  income: number
  expenses: number
  student?: StudentContext
}

export type CarPurchase = {
  price: number
  downPayment: number
  annualRate: number
  termMonths: number
  monthlyCosts: number
  name?: string
  visual?: CarVisualSpec
}

export type SandboxState = {
  profile: SandboxProfile
  startingProfile: SandboxProfile
  events: EventRunState
  housingDeposit: number
  housingLeaseStartedAt?: number
  monthsElapsed: number
  checking: number
  unlockedAssets: UnlockedAssets
  postGradStarted?: boolean
  personalBike?: boolean
  researchLab?: boolean
  car: null | {
    name?: string
    visual?: CarVisualSpec
    value: number
    monthlyCosts: number
    balance: number
    monthlyPayment: number
    annualRate: number
    monthsRemaining: number
  }
  lastMonth: null | {
    income: number
    expenses: number
    carPayment: number
    carCosts: number
    interest: number
    closingChecking: number
    eventInstallments?: EventInstallment[]
    eventPayment?: number
    eventInterest?: number
    eventIncome?: number
    eventExpenses?: number
  }
  history: SandboxMonthRecord[]
}

export type SandboxMonthRecord = {
  month: number
  age: number
  netWorth: number
  totalDebt: number
  carDebt: number
  carPurchased: boolean
  carPaidOff: boolean
  graduated?: boolean
  summary: NonNullable<SandboxState['lastMonth']>
}

export function createLockedAssets(): UnlockedAssets {
  return {
    house: false,
    car: false,
    bank: false,
    tree: false,
  }
}

export function startSandbox(profile: SandboxProfile, options: { mode?: EventMode; seed?: number } = {}): SandboxState {
  const { age, student, ...balances } = profile
  if (!Number.isSafeInteger(age) || age < 0 || !Object.values(balances).every(validMoney)) {
    throw new RangeError('Starting age must be a whole number and monetary values must be finite and nonnegative.')
  }
  const normalized: SandboxProfile = {
    ...profile,
    student: student ? { ...student } : undefined,
  }
  for (const key of Object.keys(balances) as (keyof typeof balances)[]) {
    normalized[key] = cents(profile[key])
  }
  return {
    profile: normalized,
    startingProfile: { ...normalized, student: normalized.student ? { ...normalized.student } : undefined },
    events: createEventRun(options.mode, options.seed),
    housingDeposit: 0,
    monthsElapsed: 0,
    checking: normalized.checking,
    unlockedAssets: createLockedAssets(),
    postGradStarted: false,
    personalBike: false,
    researchLab: false,
    car: null,
    lastMonth: null,
    history: [],
  }
}

export function quoteCarPurchase(purchase: CarPurchase): {
  amountFinanced: number
  monthlyPayment: number
  monthlyTotal: number
} | null {
  const { price, downPayment, annualRate, termMonths, monthlyCosts } = purchase
  if (![price, downPayment, monthlyCosts].every(validMoney) || cents(price) === 0
    || !Number.isFinite(annualRate) || annualRate < 0
    || !Number.isSafeInteger(termMonths) || termMonths < 0
    || downPayment > price) return null

  const amountFinanced = cents(cents(price) - cents(downPayment))
  if (amountFinanced > 0 && termMonths === 0) return null
  const payment = quoteMonthlyInstallment(amountFinanced, annualRate, termMonths)
  if (!validMoney(payment) || !validMoney(payment + cents(monthlyCosts))) return null
  const monthlyPayment = cents(payment)
  return { amountFinanced, monthlyPayment, monthlyTotal: cents(monthlyPayment + cents(monthlyCosts)) }
}

export function buyCar(state: SandboxState, purchase: CarPurchase): SandboxState | null {
  const quote = quoteCarPurchase(purchase)
  if (!quote || state.car || state.unlockedAssets.car || cents(purchase.downPayment) > state.checking) return null
  return {
    ...state,
    checking: cents(state.checking - cents(purchase.downPayment)),
    events: { ...state.events, vehicleVersion: state.events.vehicleVersion + 1 },
    unlockedAssets: { ...state.unlockedAssets, car: true },
    car: {
      name: purchase.name?.trim() || 'Trail GT',
      visual: purchase.visual ? { ...purchase.visual } : undefined,
      value: cents(purchase.price),
      monthlyCosts: cents(purchase.monthlyCosts),
      balance: quote.amountFinanced,
      monthlyPayment: quote.monthlyPayment,
      annualRate: purchase.annualRate,
      monthsRemaining: quote.amountFinanced > 0 ? purchase.termMonths : 0,
    },
  }
}

export function tradeInCar(state: SandboxState, purchase: CarPurchase): SandboxState | null {
  if (!state.car) return null
  const quote = quoteCarPurchase(purchase)
  if (!quote) return null
  const tradeInEquity = cents(state.car.value - state.car.balance)
  const nextChecking = cents(state.checking + tradeInEquity - cents(purchase.downPayment))
  if (nextChecking < 0 || !validMoney(nextChecking)) return null
  return reconcileEventContext({
    ...state,
    checking: nextChecking,
    events: { ...state.events, vehicleVersion: state.events.vehicleVersion + 1 },
    unlockedAssets: { ...state.unlockedAssets, car: true },
    car: {
      name: purchase.name?.trim() || 'Trail GT',
      visual: purchase.visual ? { ...purchase.visual } : undefined,
      value: cents(purchase.price),
      monthlyCosts: cents(purchase.monthlyCosts),
      balance: quote.amountFinanced,
      monthlyPayment: quote.monthlyPayment,
      annualRate: purchase.annualRate,
      monthsRemaining: quote.amountFinanced > 0 ? purchase.termMonths : 0,
    },
  })
}

export function openBankAccount(state: SandboxState): SandboxState | null {
  if (state.unlockedAssets.bank) return null
  return {
    ...state,
    unlockedAssets: { ...state.unlockedAssets, bank: true },
  }
}

export function openInvestmentAccount(state: SandboxState, initialContribution = 0): SandboxState | null {
  if (state.unlockedAssets.tree || !validMoney(initialContribution)) return null
  const contribution = cents(initialContribution)
  if (contribution > 0 && contribution > state.checking) return null
  const investments = cents(state.profile.investments + contribution)
  if (!validMoney(investments)) return null
  return {
    ...state,
    checking: cents(state.checking - contribution),
    profile: { ...state.profile, investments },
    unlockedAssets: { ...state.unlockedAssets, tree: true },
  }
}

export const PERSONAL_BIKE_COST = 210
export const RESEARCH_LAB_STIPEND = 120

export function contributeToInvestments(state: SandboxState, amount: number): SandboxState | null {
  if (!state.unlockedAssets.tree || !validMoney(amount) || amount <= 0 || amount > state.checking) {
    return null
  }
  const investments = cents(state.profile.investments + amount)
  if (!validMoney(investments)) return null
  return {
    ...state,
    checking: cents(state.checking - amount),
    profile: { ...state.profile, investments },
  }
}

export function buyPersonalBike(state: SandboxState, cost = PERSONAL_BIKE_COST): SandboxState | null {
  if (state.personalBike || !validMoney(cost) || cost <= 0 || cost > state.checking) {
    return null
  }
  return {
    ...state,
    personalBike: true,
    checking: cents(state.checking - cost),
  }
}

export function joinResearchLab(state: SandboxState, monthlyStipend = RESEARCH_LAB_STIPEND): SandboxState | null {
  const status = getAcademicStatus(state.monthsElapsed, state.profile.student)
  if (state.researchLab || status.isGraduated || !validMoney(monthlyStipend) || monthlyStipend <= 0) {
    return null
  }
  return {
    ...state,
    researchLab: true,
    profile: {
      ...state.profile,
      income: cents(state.profile.income + monthlyStipend),
    },
  }
}

// The starting budget already covers housing. Only moves made during the run
// exchange refundable deposits, so opening the panel never creates free cash.
export function quoteHousing(state: SandboxState, style: HousingStyle, forceMove = false) {
  const student = state.profile.student
  if (!student || !Object.hasOwn(HOUSING_STYLES, style)) return null
  const current = HOUSING_STYLES[student.housingStyle]
  const target = HOUSING_STYLES[style]
  const moving = forceMove || style !== student.housingStyle
  const deposit = moving ? target.deposit : state.housingDeposit
  const due = deposit - state.housingDeposit
  const monthlyChange = target.monthlyRent + target.utilities - current.monthlyRent - current.utilities
  const expenses = cents(state.profile.expenses + monthlyChange)
  const checking = cents(state.checking - due)
  const leaseExpenses = getMonthlyEventBudget(state, state.monthsElapsed + 1).leaseExpenses
  const expenseChange = cents(monthlyChange - (moving ? leaseExpenses : 0))
  return { moving, deposit, due, monthlyChange, expenseChange, expenses, checking }
}

export function applyHousingPlan(state: SandboxState, style: HousingStyle): SandboxState | null {
  const quote = quoteHousing(state, style)
  const student = state.profile.student
  if (!student || !quote || (!quote.moving && state.unlockedAssets.house)
    || !validMoney(quote.expenses) || (quote.due > 0 && quote.checking < 0)) return null

  return reconcileEventContext(applyHousingQuote(state, style, quote))
}

export function applyHousingQuote(
  state: SandboxState, style: HousingStyle, quote: NonNullable<ReturnType<typeof quoteHousing>>,
): SandboxState {
  const student = state.profile.student
  if (!student) return state
  return {
    ...state,
    checking: quote.checking,
    housingDeposit: quote.deposit,
    ...(quote.moving ? { housingLeaseStartedAt: state.monthsElapsed } : {}),
    profile: {
      ...state.profile,
      student: { ...student, housingStyle: style },
      expenses: quote.expenses,
    },
    unlockedAssets: { ...state.unlockedAssets, house: true },
    events: quote.moving ? {
      ...state.events,
      leaseVersion: state.events.leaseVersion + 1,
      recurring: state.events.recurring.filter((change) => change.scope !== 'lease'),
    } : state.events,
  }
}

export function isAssetUnlocked(state: SandboxState | null, id: LandmarkId): boolean {
  if (id === 'player' || state === null) return true
  return state.unlockedAssets[id]
}

function nextCarPayment(car: SandboxState['car']) {
  return car ? nextInstallment(car.balance, car.annualRate, car.monthlyPayment, car.monthsRemaining)
    : { interest: 0, payment: 0, balance: 0 }
}

type SandboxMonthOptions = EventMonthOptions & {
  forecastExpenseIncrease?: (prepared: SandboxState) => number
}

export function advanceSandboxMonth(state: SandboxState, options: SandboxMonthOptions = {}): SandboxState {
  if (!options.ignoreBlockingEvents && getBlockingEvents(state).length) return state
  const month = state.monthsElapsed + 1
  const prepared = resolveEventDeadlines(state, month, options.recordReceipts !== false)
  const { income: baseIncome, expenses: regularExpenses } = prepared.profile
  const baseExpenses = regularExpenses + (options.forecastExpenseIncrease?.(prepared) ?? 0)
  const budget = getMonthlyEventBudget(prepared, month)
  const event = getEventInstallments(prepared, month)
  const { interest, payment, balance } = nextCarPayment(prepared.car)
  const carCosts = prepared.car?.monthlyCosts ?? 0
  const income = cents(baseIncome + budget.income)
  const expenses = cents(baseExpenses + budget.expenses + payment + carCosts + event.payment)
  const checking = cents(prepared.checking + income - expenses)
  const summary: NonNullable<SandboxState['lastMonth']> = {
    income, expenses, carPayment: payment, carCosts, interest, closingChecking: checking,
    ...(event.installments.length ? {
      eventInstallments: event.installments,
      eventPayment: event.payment,
      eventInterest: event.interest,
    } : {}),
    ...(budget.income ? { eventIncome: budget.income } : {}),
    ...(budget.expenses ? { eventExpenses: budget.expenses } : {}),
  }
  let next: SandboxState = {
    ...prepared,
    monthsElapsed: month,
    checking,
    car: prepared.car ? {
      ...prepared.car,
      balance,
      monthsRemaining: balance === 0 ? 0 : Math.max(0, prepared.car.monthsRemaining - 1),
    } : null,
    events: {
      ...prepared.events,
      plans: event.plans,
      recurring: prepared.events.recurring.filter((change) => change.endsMonth === null || change.endsMonth > month),
    },
    lastMonth: summary,
  }
  if (options.recordHistory !== false) {
    const totals = summarizeSandbox(next)
    const carOwnedPreviously = state.history.some((item) => item.carPurchased || item.carDebt > 0)
    const prevAcademic = getAcademicStatus(state.monthsElapsed, state.profile.student)
    const nextAcademic = getAcademicStatus(next.monthsElapsed, next.profile.student)
    const graduated = !prevAcademic.isGraduated && nextAcademic.isGraduated
    const record: SandboxMonthRecord = {
      month: next.monthsElapsed,
      age: totals.age,
      netWorth: totals.netWorth,
      totalDebt: totals.debt,
      carDebt: totals.carDebt,
      carPurchased: totals.carValue > 0 && !carOwnedPreviously,
      carPaidOff: (state.car?.balance ?? 0) > 0 && totals.carDebt === 0,
      ...(graduated ? { graduated: true } : {}),
      summary: { ...summary },
    }
    next = { ...next, history: [...state.history, record] }
  }
  return revealMonthlyEvents(next, options)
}

export function launchPostGradCareer(state: SandboxState): SandboxState | null {
  const status = getAcademicStatus(state.monthsElapsed, state.profile.student)
  if (!status.isGraduated || state.postGradStarted) return null
  const offer = getPostGradOffer(state.profile.student)
  return {
    ...state,
    postGradStarted: true,
    profile: {
      ...state.profile,
      income: cents(offer.income),
      expenses: cents(offer.expenses),
    },
  }
}

export function summarizeSandbox(state: SandboxState) {
  const { profile, car } = state
  const carValue = car?.value ?? 0
  const carDebt = car?.balance ?? 0
  const eventDebt = cents(state.events.plans.reduce((total, plan) => total + plan.balance, 0))
  const debt = cents(profile.existingDebt + carDebt + eventDebt)
  const month = state.monthsElapsed + 1
  const eventPayment = getEventInstallments(state, month).payment
  const budget = getMonthlyEventBudget(state, month)
  const carMonthlyTotal = cents((car?.monthlyCosts ?? 0) + nextCarPayment(car).payment)
  const income = cents(profile.income + budget.income)
  const expenses = cents(profile.expenses + budget.expenses + carMonthlyTotal + eventPayment)
  return {
    age: profile.age + Math.floor(state.monthsElapsed / 12),
    checking: state.checking,
    savings: profile.savings,
    investments: profile.investments,
    homeValue: profile.homeValue,
    carValue,
    carDebt,
    carMonthlyTotal,
    eventDebt,
    eventPayment,
    eventIncome: budget.income,
    eventExpenses: budget.expenses,
    leaseExpenses: budget.leaseExpenses,
    debt,
    netWorth: cents(state.checking + state.housingDeposit + profile.savings + profile.investments + profile.homeValue + carValue - debt),
    income,
    expenses,
    cashFlow: cents(income - expenses),
  }
}

export type SandboxTotals = ReturnType<typeof summarizeSandbox>
