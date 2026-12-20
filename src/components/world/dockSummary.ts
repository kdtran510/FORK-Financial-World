import { goals, summary } from '../../data/mock.ts'
import type { SandboxState } from '../../game/sandbox.ts'
import { journalAwards } from '../../game/wallet.ts'
import { dollars, goalProgress, sandboxDollars } from '../../lib/finance.ts'
import type { DockArt } from '../../rendering/pedestalSpec.ts'

const compact = [1, 0].map(maximumFractionDigits => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits,
}))

export function balanceLabels(amount: number) {
  const exact = sandboxDollars(amount)
  // A few cents in either direction should never look like a zero balance.
  if (Math.abs(amount) < 1) return [exact]
  return [exact, dollars(amount), ...compact.map(format => format.format(amount))]
}

export function dockSummary(run: Pick<SandboxState, 'checking' | 'monthsElapsed'> | null, awards: string[] = [], spending?: {safe: number, gap: number}) {
  const amount = run?.checking ?? summary.netWorth
  const art: DockArt = {
    coins: amount >= 3000 ? 3 : amount >= 1000 ? 2 : amount > 0 ? 1 : 0,
    bookmarks: journalAwards.reduce((mask, label, i) => awards.includes(label) ? mask | (1 << i) : mask, 0),
  }
  const month = run?.monthsElapsed
  const progress = run
    ? month ? ['Month ' + month, 'Mo ' + month] : ['Start']
    : [goalProgress(goals[0].saved, goals[0].target) + '%']
  const metric = spending ? (spending.gap > 0 ? 'Short on bills' : 'Safe to spend') : undefined
  const wallet = balanceLabels(spending ? spending.gap || spending.safe : amount)
  return { art, wallet, metric, progress, practice: !run }
}
export type DockSummary = ReturnType<typeof dockSummary>
