export type SandboxProfile = {
  age: number
  checking: number
  savings: number
  investments: number
  homeValue: number
  existingDebt: number
  income: number
  expenses: number
}

export type CarPurchase = {
  price: number
  downPayment: number
  annualRate: number
  termMonths: number
  monthlyCosts: number
}

export type SandboxState = {
  profile: SandboxProfile
  monthsElapsed: number
  checking: number
  car: null | {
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
  summary: NonNullable<SandboxState['lastMonth']>
}

const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100
const validMoney = (amount: number) => Number.isFinite(amount) && amount >= 0
  && Number.isSafeInteger(Math.round(amount * 100))

export function startSandbox(profile: SandboxProfile): SandboxState {
  const { age, ...balances } = profile
  if (!Number.isSafeInteger(age) || age < 0 || !Object.values(balances).every(validMoney)) {
    throw new RangeError('Starting age must be a whole number and monetary values must be finite and nonnegative.')
  }
  const normalized = { ...profile }
  for (const key of Object.keys(balances) as (keyof typeof balances)[]) {
    normalized[key] = cents(profile[key])
  }
  return { profile: normalized, monthsElapsed: 0, checking: normalized.checking, car: null, lastMonth: null, history: [] }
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
  if (!quote || state.car || cents(purchase.downPayment) > state.checking) return null
  return {
    ...state,
    checking: cents(state.checking - cents(purchase.downPayment)),
    car: {
      value: cents(purchase.price),
      monthlyCosts: cents(purchase.monthlyCosts),
      balance: quote.amountFinanced,
      monthlyPayment: quote.monthlyPayment,
      annualRate: purchase.annualRate,
      monthsRemaining: quote.amountFinanced > 0 ? purchase.termMonths : 0,
    },
  }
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
  const record: SandboxMonthRecord = {
    month: next.monthsElapsed,
    age: totals.age,
    netWorth: totals.netWorth,
    totalDebt: totals.debt,
    carDebt: totals.carDebt,
    carPurchased: totals.carValue > 0 && !carOwnedPreviously,
    carPaidOff: (state.car?.balance ?? 0) > 0 && totals.carDebt === 0,
    summary: { ...summary },
  }
  return { ...next, history: [...state.history, record] }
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
