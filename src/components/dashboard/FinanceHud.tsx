import { ArrowUpRight, Flag, PiggyBank, Target, Wallet } from 'lucide-react'
import { accounts, goals, quest, summary } from '../../data/mock'
import { dollars, goalProgress, sandboxDollars } from '../../lib/finance'
import { IconTile, Progress } from '../ui/display'
import { AnimatedCurrency } from '../ui/AnimatedCurrency'
import type { SandboxTotals } from '../../game/sandbox'
import type { Dashboard } from './useMenu'

export function FinanceHud({ active, onOpen, onQuest, sandboxTotals, sandboxMonth }: {
  active: Dashboard | null
  onOpen: (dashboard: Dashboard, trigger: HTMLButtonElement) => void
  onQuest: (trigger: HTMLButtonElement) => void
  sandboxTotals?: SandboxTotals
  sandboxMonth?: number
}) {
  const balances = sandboxTotals ?? accounts
  const format = sandboxTotals ? sandboxDollars : dollars
  return (
    <>
      <aside className="hud-side hud-accounts" aria-label="Accounts summary">
        <button className="hud-heading" aria-label="Expand accounts" aria-expanded={active === 'accounts'}
          onClick={event => onOpen('accounts', event.currentTarget)}>
          <Wallet size={17} /><span>Accounts</span><ArrowUpRight size={16} />
        </button>
        <div className="hud-content">
          <div className="hud-wealth">
            <span>Net worth</span>
            {sandboxTotals ? (
              <AnimatedCurrency value={sandboxTotals.netWorth} />
            ) : (
              <strong>{dollars(summary.netWorth)}</strong>
            )}
          </div>
          <dl className="hud-balances">
            <div>
              <dt><IconTile icon={Wallet} tone="cyan" />Checking</dt>
              <dd>{sandboxTotals ? <AnimatedCurrency value={balances.checking} /> : format(balances.checking)}</dd>
            </div>
            <div><dt><IconTile icon={PiggyBank} tone="gold" />Savings</dt><dd>{format(balances.savings)}</dd></div>
          </dl>
          <p className="hud-note">{sandboxTotals ? 'Sandbox accounts' : 'Fictional practice accounts'}</p>
        </div>
      </aside>

      <aside className="hud-side hud-progress" aria-label="Progress summary">
        <button className="hud-heading" aria-label="Expand progress" aria-expanded={active === 'progress'}
          onClick={event => onOpen('progress', event.currentTarget)}>
          <Target size={17} /><span>Progress</span><ArrowUpRight size={16} />
        </button>
        <div className="hud-content">
          {sandboxTotals ? <>
            <div className="hud-wealth"><span>Sandbox journey</span><strong>{sandboxMonth ? `Month ${sandboxMonth}` : 'Start'}</strong></div>
            <p className="hud-note">Age {sandboxTotals.age} · {sandboxMonth ? 'View your month trail' : 'Advance your first month in Simulate'}</p>
          </> : <>
          {goals.map((goal, index) => {
            const percent = goalProgress(goal.saved, goal.target)
            const tone = index === 0 ? 'cyan' : 'gold'
            return (
              <div className="hud-goal" key={goal.name}>
                <p><span>{goal.name}</span><strong className={'tone-' + tone}>{percent}%</strong></p>
                <Progress value={percent} label={goal.name + ' progress'} tone={tone} />
              </div>
            )
          })}
          <div className="hud-quest">
            <p className="eyebrow"><Flag size={13} /> Daily quest</p>
            <p className="quest-name">{quest.name}</p>
            <button className="text-button" onClick={event => onQuest(event.currentTarget)}>
              Inspect the car <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
          </>}
        </div>
      </aside>
    </>
  )
}
