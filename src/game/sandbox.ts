import type { CarVisualSpec } from '../types/vehicle.ts'
import type { LandmarkId, UnlockedAssets } from '../types/world.ts'
import { getAcademicStatus, getPostGradOffer } from './collegeTimeline.ts'
import type { StudentContext } from './collegeTimeline.ts'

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
  monthsElapsed: number
  checking: number
  unlockedAssets: UnlockedAssets
  postGradStarted?: boolean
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

const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100
const validMoney = (amount: number) => Number.isFinite(amount) && amount >= 0
  && Number.isSafeInteger(Math.round(amount * 100))

export function createLockedAssets(): UnlockedAssets {
  return {
    house: false,
    car: false,
    bank: false,
    tree: false,
  }
}

export function startSandbox(profile: SandboxProfile): SandboxState {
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
    monthsElapsed: 0,
    checking: normalized.checking,
    unlockedAssets: createLockedAssets(),
    postGradStarted: false,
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
  const monthlyRate = annualRate / 1200
  // Discounting avoids overflowing the usual (1 + rate) ** term numerator.
  const payment = amountFinanced === 0 ? 0 : monthlyRate === 0
    ? amountFinanced / termMonths
    : amountFinanced * monthlyRate / -Math.expm1(-termMonths * Math.log1p(monthlyRate))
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
  return {
    ...state,
    checking: nextChecking,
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

export function acquireHome(
  state: SandboxState,
  options?: { price?: number; downPayment?: number },
): SandboxState | null {
  if (state.unlockedAssets.house) return null

  if (options?.price === undefined) {
    if (options?.downPayment !== undefined) return null
    return {
      ...state,
      unlockedAssets: { ...state.unlockedAssets, house: true },
    }
  }

  if (!validMoney(options.price) || cents(options.price) === 0) return null
  const price = cents(options.price)
  const rawDownPayment = options.downPayment ?? 0
  if (!validMoney(rawDownPayment)) return null
  const downPayment = cents(rawDownPayment)
  if (downPayment > price || downPayment > state.checking) return null

  const financed = cents(price - downPayment)
  const homeValue = cents(state.profile.homeValue + price)
  const existingDebt = cents(state.profile.existingDebt + financed)
  if (!validMoney(homeValue) || !validMoney(existingDebt)) return null

  return {
    ...state,
    checking: cents(state.checking - downPayment),
    profile: {
      ...state.profile,
      homeValue,
      existingDebt,
    },
    unlockedAssets: { ...state.unlockedAssets, house: true },
  }
}

export function isAssetUnlocked(state: SandboxState | null, id: LandmarkId): boolean {
  if (id === 'player' || state === null) return true
  return state.unlockedAssets[id]
}

function nextCarPayment(car: SandboxState['car']) {
  if (!car || car.balance === 0) return { interest: 0, payment: 0 }
  const interest = cents(car.balance * car.annualRate / 1200)
  const payoff = cents(car.balance + interest)
  return {
    interest,
    // The last payment clears any cents left by rounding the installment.
    payment: car.monthsRemaining <= 1 ? payoff : Math.min(car.monthlyPayment, payoff),
  }
}

export function advanceSandboxMonth(state: SandboxState): SandboxState {
  const { income, expenses: regularExpenses } = state.profile
  const { interest, payment } = nextCarPayment(state.car)
  const carCosts = state.car?.monthlyCosts ?? 0
  const expenses = cents(regularExpenses + payment + carCosts)
  const checking = cents(state.checking + income - expenses)
  const balance = state.car ? cents(state.car.balance + interest - payment) : 0
  const next: SandboxState = {
    ...state,
    monthsElapsed: state.monthsElapsed + 1,
    checking,
    car: state.car ? {
      ...state.car,
      balance,
      monthsRemaining: balance === 0 ? 0 : Math.max(0, state.car.monthsRemaining - 1),
    } : null,
    lastMonth: { income, expenses, carPayment: payment, carCosts, interest, closingChecking: checking },
  }
  const summary = next.lastMonth!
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
  return { ...next, history: [...state.history, record] }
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
  const debt = cents(profile.existingDebt + carDebt)
  const expenses = cents(profile.expenses + (car?.monthlyCosts ?? 0) + nextCarPayment(car).payment)
  return {
    age: profile.age + Math.floor(state.monthsElapsed / 12),
    checking: state.checking,
    savings: profile.savings,
    investments: profile.investments,
    homeValue: profile.homeValue,
    carValue,
    carDebt,
    debt,
    netWorth: cents(state.checking + profile.savings + profile.investments + profile.homeValue + carValue - debt),
    income: profile.income,
    expenses,
    cashFlow: cents(profile.income - expenses),
  }
}

export type SandboxTotals = ReturnType<typeof summarizeSandbox>
