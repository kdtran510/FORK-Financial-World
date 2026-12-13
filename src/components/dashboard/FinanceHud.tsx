import { ArrowUpRight, Flag, Target, Wallet } from 'lucide-react'
import { accounts, goals, quest, summary } from '../../data/mock'
import { dollars, goalProgress, sandboxDollars } from '../../lib/finance'
import type { SandboxTotals } from '../../game/sandbox'
import type { SeasonId } from '../../rendering/seasons'
import { AnimatedCurrency } from '../ui/AnimatedCurrency'
import { Progress } from '../ui/display'
import { PixelSnowCap, StatIslandBase } from './StatIslandBase'
import type { Dashboard } from './useMenu'

export function FinanceHud({
  active,
  season = 'summer',
  onOpen,
  onQuest,
  sandboxTotals,
  sandboxMonth,
}: {
  active: Dashboard | null
  season?: SeasonId
  onOpen: (dashboard: Dashboard, trigger: HTMLButtonElement) => void
  onQuest: (trigger: HTMLButtonElement) => void
  sandboxTotals?: SandboxTotals
  sandboxMonth?: number
}) {
  const balances = sandboxTotals ?? accounts
  const format = sandboxTotals ? sandboxDollars : dollars
  const snow = season === 'winter'
  const compact = (amount: number) => format(amount).length <= 10 ? format(amount) :
    new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1}).format(amount)
  const monthCompactLabel = sandboxTotals
    ? sandboxMonth && sandboxMonth > 0
      ? `Mo ${sandboxMonth}`
      : 'Start'
    : `${goalProgress(goals[0].saved, goals[0].target)}%`

  return (
    <>
      <aside className="hud-side hud-accounts" data-season={season} aria-label="Accounts summary">
        <div className="stat-island-float">
          <button
            type="button"
            className="stat-island-trigger hud-heading"
            aria-label="Expand accounts"
            aria-description={sandboxTotals && [
              'Wallet', 'Checking '+format(balances.checking), 'Savings '+format(balances.savings),
              'Monthly flow '+format(sandboxTotals.cashFlow), 'Net worth '+format(sandboxTotals.netWorth),
            ].join('. ')}
            aria-expanded={active === 'accounts' || active === 'wallet'}
            onClick={event => onOpen(sandboxTotals ? 'wallet' : 'accounts', event.currentTarget)}
          >
            <span className="stat-sign-stack is-accounts">
              <span className="stat-posts" aria-hidden="true">
                <span className="stat-post is-left" />
                <span className="stat-post is-right" />
              </span>

              <span className="stat-plank-header">
                <Wallet className="stat-header-icon" size={15} strokeWidth={2.3} aria-hidden="true" />
                <span className="stat-header-label">{sandboxTotals ? 'Wallet' : 'Accounts'}</span>
                <span className="stat-mobile-val">{compact(sandboxTotals?.checking ?? summary.netWorth)}</span>
                <ArrowUpRight className="stat-mobile-arrow" size={14} aria-hidden="true" />
              </span>
              {snow && <PixelSnowCap wide />}

              <span className="stat-board-hero">
                <span className="stat-board-label">{sandboxTotals ? 'Checking' : 'Net worth'}</span>
                <span className="stat-board-value">
                  {sandboxTotals ? (
                    <AnimatedCurrency value={sandboxTotals.checking} format={compact} />
                  ) : (
                    <strong>{dollars(summary.netWorth)}</strong>
                  )}
                </span>
              </span>

              <span className="stat-plank-rows">
                <span className="stat-plank-row">
                  <span className="stat-row-label">{sandboxTotals ? 'Monthly flow' : 'Checking'}</span>
                  <span className="stat-row-val">
                    {sandboxTotals ? (
                      <strong>{sandboxTotals.cashFlow > 0 && '+'}{compact(sandboxTotals.cashFlow)}</strong>
                    ) : (
                      <strong>{format(balances.checking)}</strong>
                    )}
                  </span>
                </span>
                <span className="stat-plank-row">
                  <span className="stat-row-label">{sandboxTotals ? 'Net worth' : 'Savings'}</span>
                  <span className="stat-row-val">
                    <strong>{compact(sandboxTotals?.netWorth ?? balances.savings)}</strong>
                  </span>
                </span>
              </span>
            </span>
          </button>

          <StatIslandBase season={season} variant="accounts" />
        </div>
      </aside>

      <aside className="hud-side hud-progress" data-season={season} aria-label="Progress summary">
        <div className="stat-island-float">
          <button
            type="button"
            className="stat-island-trigger hud-heading"
            aria-label="Expand progress"
            aria-expanded={active === 'progress'}
            onClick={event => onOpen('progress', event.currentTarget)}
          >
            <span className="stat-sign-stack is-progress">
              <span className="stat-posts is-single" aria-hidden="true">
                <span className="stat-post is-center" />
              </span>

              <span className="stat-plank-header">
                <Target className="stat-header-icon is-progress-icon" size={15} strokeWidth={2.3} aria-hidden="true" />
                <span className="stat-header-label">Progress</span>
                <span className="stat-mobile-val">{monthCompactLabel}</span>
                <ArrowUpRight className="stat-mobile-arrow" size={14} aria-hidden="true" />
              </span>
              {snow && <PixelSnowCap />}

              {sandboxTotals ? (
                <>
                  <span className="stat-banner-wrap">
                    <span className="stat-banner-bar" aria-hidden="true" />
                    <span className="stat-banner-body">
                      <span className="stat-banner-kicker">
                        {sandboxMonth && sandboxMonth > 0 ? 'Month' : 'Sandbox'}
                      </span>
                      <strong className="stat-banner-value">
                        {sandboxMonth && sandboxMonth > 0 ? sandboxMonth : 'Start'}
                      </strong>
                    </span>
                  </span>

                  <span className="stat-age-stake">
                    <span>Age {sandboxTotals.age}</span>
                  </span>
                </>
              ) : (
                <span className="stat-practice-board">
                  {goals.map((goal, index) => {
                    const percent = goalProgress(goal.saved, goal.target)
                    const tone = index === 0 ? 'cyan' : 'gold'
                    return (
                      <span className="stat-practice-goal" key={goal.name}>
                        <span className="stat-practice-goal-row">
                          <span>{goal.name}</span>
                          <strong className={'tone-' + tone}>{percent}%</strong>
                        </span>
                        <Progress value={percent} label={goal.name + ' progress'} tone={tone} />
                      </span>
                    )
                  })}
                </span>
              )}
            </span>
          </button>

          {!sandboxTotals && (
            <div className="stat-practice-quest">
              <p className="eyebrow">
                <Flag size={12} aria-hidden="true" /> Daily quest
              </p>
              <p className="quest-name">{quest.name}</p>
              <button type="button" className="text-button" onClick={event => onQuest(event.currentTarget)}>
                Inspect the car <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          <StatIslandBase season={season} variant="progress" />
        </div>
      </aside>
    </>
  )
}
