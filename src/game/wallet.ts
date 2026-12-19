import type { ForkPath, ForkSession } from './forks/session.ts'
import { summarizeSandbox, type SandboxState } from './sandbox.ts'

export const savingsCrest = 'Reached $3,000 in savings'
// Stable bookmark order, independent of the order achievements were earned.
const award = {
  bank: 'Opened a bank account',
  savings: savingsCrest,
  surplus: 'Finished a month with a surplus',
  payoff: 'Paid off a car loan',
  career: 'Started a career after graduation',
} as const
export const journalAwards = Object.values(award)
export const transferLabels = { deposit: 'Deposit to savings', withdraw: 'Withdraw to checking' } as const
type Direction = 'deposit' | 'withdraw'
type Transfer = { month: number; direction: Direction; amount: number }

const cents = (amount: number) => Math.round(amount * 100)
const exactCents = (amount: number) => Number.isSafeInteger(cents(amount)) && cents(amount) / 100 === amount

export function walletSummary(run: SandboxState) {
  const { checking, savings, expenses, income, carMonthlyTotal, eventPayment, eventExpenses } = summarizeSandbox(run)
  const available = cents(checking) - cents(expenses)
  const carCosts = run.car?.monthlyCosts ?? 0
  return {
    checking, savings, expenses, income,
    safe: Math.max(0, available) / 100,
    gap: Math.max(0, -available) / 100,
    projected: (available + cents(income)) / 100,
    carCosts,
    carPayment: (cents(carMonthlyTotal) - cents(carCosts)) / 100,
    installments: eventPayment,
    baseExpenses: (cents(run.profile.expenses) + cents(eventExpenses)) / 100,
  }
}

export function transferFunds(run: SandboxState, direction: Direction, amount: number): SandboxState | null {
  if (!run.unlockedAssets.bank || (direction !== 'deposit' && direction !== 'withdraw')
    || amount <= 0 || ![amount, run.checking, run.profile.savings].every(exactCents)) return null
  const change = direction === 'deposit' ? cents(amount) : -cents(amount)
  const checking = cents(run.checking) - change
  const savings = cents(run.profile.savings) + change
  if ((direction === 'deposit' && checking < 0) || savings < 0) return null
  // Extremely large balances can lose a cent when converted back to dollars.
  if (![checking, savings].every(value => Number.isSafeInteger(value) && cents(value / 100) === value)) return null
  return { ...run, checking: checking / 100, profile: { ...run.profile, savings: savings / 100 } }
}

function activeLog(session: ForkSession) {
  return [...session.prefix, ...session.paths[session.active].log]
}

export function transferHistory(session: ForkSession): Transfer[] {
  const log = activeLog(session)
  const result: Transfer[] = []
  for (let i = log.length - 1; i > 0; i--) {
    const { label, run } = log[i]
    if (label !== transferLabels.deposit && label !== transferLabels.withdraw) continue
    const delta = cents(run.profile.savings) - cents(log[i - 1].run.profile.savings)
    result.push({ month: run.monthsElapsed, direction: delta > 0 ? 'deposit' : 'withdraw', amount: Math.abs(delta) / 100 })
  }
  return result
}

export function earnedFromLog(log: ForkPath['log']): string[] {
  const earned = new Set<string>()
  for (const [i, { run }] of log.entries()) {
    const previous = log[i - 1]?.run
    if (run.unlockedAssets.bank) earned.add(award.bank)
    if (run.profile.savings >= 3000) earned.add(award.savings)
    if (run.lastMonth && run.lastMonth.income > run.lastMonth.expenses) earned.add(award.surplus)
    if (previous?.car?.balance && run.car?.balance === 0 && previous.events.vehicleVersion === run.events.vehicleVersion) {
      earned.add(award.payoff)
    }
    if (run.postGradStarted) earned.add(award.career)
  }
  return [...earned].reverse()
}

export function achievements(session: ForkSession): string[] {
  return earnedFromLog(activeLog(session))
}
