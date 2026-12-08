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
