export const dollars = (amount: number) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
}).format(amount)

const sandboxCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2,
})
export const sandboxDollars = (amount: number) => Number.isInteger(amount) ? dollars(amount) : sandboxCurrency.format(amount)

export function summarize(input: {
  checking: number; savings: number; investments: number; debt: number
  income: number; expenses: number
}) {
  return {
    netWorth: input.checking + input.savings + input.investments - input.debt,
    cashFlow: input.income - input.expenses,
  }
}

export function goalProgress(saved: number, target: number) {
  return target > 0 ? Math.round(Math.min(1, Math.max(0, saved / target)) * 100) : 0
}

export function estimateHousingMonthly(
  price: number,
  downPercent: number,
  annualRate = 6.2,
  termYears = 30,
  fixedMonthly = 430,
) {
  const clampedDown = Math.min(100, Math.max(0, downPercent))
  const safePrice = Math.max(0, price)
  const downPayment = Math.round(safePrice * (clampedDown / 100))
  const loanAmount = Math.max(0, safePrice - downPayment)
  const months = Math.max(0, Math.round(termYears * 12))
  const monthlyRate = Math.max(0, annualRate) / 1200

  let rawMortgage = 0
  if (loanAmount > 0 && months > 0) {
    rawMortgage = monthlyRate === 0
      ? loanAmount / months
      : (loanAmount * monthlyRate) / -Math.expm1(-months * Math.log1p(monthlyRate))
  }

  const mortgage = Math.round(rawMortgage)
  const safeFixed = Math.max(0, Math.round(fixedMonthly))
  const utilities = Math.round(safeFixed * 0.42)
  const maintenance = safeFixed - utilities

  return {
    downPayment,
    loanAmount,
    mortgage,
    utilities,
    maintenance,
    total: mortgage + safeFixed,
  }
}

export function projectCompounding(
  principal: number,
  monthlyContribution: number,
  annualRate: number,
  years: number,
) {
  const safePrincipal = Math.max(0, principal)
  const safeMonthly = Math.max(0, monthlyContribution)
  const months = Math.max(0, Math.round(years * 12))
  const r = Math.max(0, annualRate) / 1200

  let futureValue = safePrincipal
  if (months > 0) {
    if (r === 0) {
      futureValue = safePrincipal + safeMonthly * months
    } else {
      const growthFactor = (1 + r) ** months
      futureValue = safePrincipal * growthFactor + safeMonthly * ((growthFactor - 1) / r)
    }
  }

  const roundedPrincipal = Math.round(safePrincipal)
  const contributed = Math.round(safeMonthly * months)
  const total = Math.round(futureValue)
  const growth = Math.max(0, total - roundedPrincipal - contributed)

  if (total <= 0) {
    return { total: 0, contributed: 0, growth: 0, principalPct: 0, contributionsPct: 0, growthPct: 0 }
  }

  const principalPct = Math.min(100, Math.max(0, (roundedPrincipal / total) * 100))
  const contributionsPct = Math.min(100 - principalPct, Math.max(0, (contributed / total) * 100))
  const growthPct = Math.max(0, 100 - principalPct - contributionsPct)

  return { total, contributed, growth, principalPct, contributionsPct, growthPct }
}
