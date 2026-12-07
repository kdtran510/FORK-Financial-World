export const dollars = (amount: number) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
}).format(amount)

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

export function literacy(completed: ReadonlyArray<{ xp: number }>) {
  const xp = completed.reduce((sum, activity) => sum + activity.xp, 0)
  const xpPerLevel = 200
  return { xp, level: Math.floor(xp / xpPerLevel) + 1, earned: xp % xpPerLevel, xpPerLevel }
}
