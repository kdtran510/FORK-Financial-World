export const roundMoney = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100

export const isMoney = (amount: number) => Number.isFinite(amount) && amount >= 0
  && Number.isSafeInteger(Math.round(amount * 100))

export function quoteMonthlyInstallment(principal: number, annualRate: number, termMonths: number) {
  if (principal === 0) return 0
  const monthlyRate = annualRate / 1200
  // Discounting avoids overflowing the compound-growth numerator.
  return monthlyRate === 0 ? principal / termMonths
    : principal * monthlyRate / -Math.expm1(-termMonths * Math.log1p(monthlyRate))
}

export function nextInstallment(
  balance: number, annualRate: number, monthlyPayment: number, monthsRemaining: number,
) {
  if (balance === 0) return { interest: 0, payment: 0, balance: 0 }
  const interest = roundMoney(balance * annualRate / 1200)
  const payoff = roundMoney(balance + interest)
  // The final payment clears any residual principal created by cent rounding.
  const payment = monthsRemaining <= 1 ? payoff : Math.min(monthlyPayment, payoff)
  return { interest, payment, balance: roundMoney(payoff - payment) }
}
