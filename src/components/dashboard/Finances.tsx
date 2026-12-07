import {
  ArrowDownLeft, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, BookOpen, ChevronRight,
  CircleDollarSign, Flag, Landmark, PiggyBank, ShieldCheck, Sprout, Target, Wallet,
} from 'lucide-react'
import { accounts, activities, goals, player, quest, summary } from '../../data/mock'
import { dollars, goalProgress } from '../../lib/finance'
import { IconTile, Progress } from '../ui/display'

export function Accounts() {
  const balances = [
    { name: 'Checking', value: accounts.checking, icon: Wallet, tone: 'green' },
    { name: 'Savings', value: accounts.savings, icon: PiggyBank, tone: 'gold' },
    { name: 'Investments', value: accounts.investments, icon: Sprout, tone: 'green' },
    { name: 'Outstanding debt', value: accounts.debt, icon: Landmark, tone: 'clay' },
  ]

  return (
    <aside className="left-rail flex flex-col gap-3" aria-labelledby="accounts-heading">
      <h2 className="rail-heading" id="accounts-heading"><Wallet size={15} /> Financial accounts</h2>
      <section className="panel net-worth" aria-labelledby="net-worth-heading">
        <div className="flex items-center justify-between">
          <h3 id="net-worth-heading">Net worth</h3><CircleDollarSign size={17} aria-hidden="true" />
        </div>
        <strong>{dollars(summary.netWorth)}</strong>
        <p>Account assets minus debt</p>
      </section>
      <section className="panel account-list" aria-label="Account balances">
        <dl>
          {balances.map(({ name, value, icon, tone }) => (
            <div key={name} className="account-row">
              <dt><IconTile icon={icon} tone={tone} />{name}</dt>
              <dd>{dollars(value)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="panel monthly-panel" aria-labelledby="monthly-heading">
        <h3 id="monthly-heading">Monthly budget</h3>
        <dl>
          <div className="account-row"><dt><IconTile icon={ArrowDownLeft} />Income</dt><dd>{dollars(accounts.income)}</dd></div>
          <div className="account-row"><dt><IconTile icon={ArrowUpRight} tone="clay" />Expenses</dt><dd>{dollars(accounts.expenses)}</dd></div>
        </dl>
      </section>
      <p className="practice-note"><span className="status-dot" /> Fictional practice accounts</p>
    </aside>
  )
}

export function Status({ onQuest }: { onQuest: (trigger: HTMLButtonElement) => void }) {
  const incomePercentage = accounts.income > 0 ? goalProgress(accounts.expenses, accounts.income) : 0
  const CashIcon = summary.cashFlow >= 0 ? ArrowUpRight : ArrowDownRight

  return (
    <aside className="right-rail flex flex-col gap-3" aria-labelledby="status-heading">
      <h2 className="rail-heading" id="status-heading"><Flag size={15} /> Financial status</h2>
      <section className="panel side-panel savings-panel" aria-labelledby="goals-heading">
        <h3 id="goals-heading"><Target size={15} /> Savings goals</h3>
        {goals.map((goal, index) => {
          const percent = goalProgress(goal.saved, goal.target)
          const tone = index === 0 ? 'green' : 'gold'
          return (
            <div className="goal" key={goal.name}>
              <div className="flex items-center justify-between gap-2"><span>{goal.name}</span><span className={'goal-percent tone-' + tone}>{percent}%</span></div>
              <Progress value={percent} label={goal.name + ' progress'} tone={tone} />
              <p>{dollars(goal.saved)} <span>/ {dollars(goal.target)}</span></p>
            </div>
          )
        })}
      </section>
      <section className="panel side-panel journey-panel" aria-labelledby="literacy-heading">
        <h3 id="literacy-heading"><BookOpen size={15} /> Financial literacy <span className="level-tag">LVL {player.level}</span></h3>
        <p>{activities.length} learning activities completed</p>
        <div className="quest">
          <div className="quest-label flex items-center justify-between gap-2"><span><Flag size={12} /> Daily quest</span><span>{quest.xp} XP</span></div>
          <strong>{quest.name}</strong>
          <p>{quest.prompt}</p>
          <button className="text-button" onClick={event => onQuest(event.currentTarget)}>Inspect the car <ChevronRight size={14} /></button>
        </div>
      </section>
      <section className="panel side-panel achievements" aria-labelledby="achievements-heading">
        <h3 id="achievements-heading"><BadgeCheck size={15} /> Recent achievements</h3>
        <ul>
          {activities.slice(-3).reverse().map(({ name }, index) => {
            const Icon = [Sprout, BookOpen, ShieldCheck][index]
            return <li key={name}><Icon size={14} aria-hidden="true" />{name}</li>
          })}
        </ul>
      </section>
      <section className="panel side-panel cash-panel" aria-labelledby="cash-heading">
        <h3 id="cash-heading">Monthly cash flow</h3>
        <div className="cash-total"><strong>{summary.cashFlow > 0 ? '+' : ''}{dollars(summary.cashFlow)}</strong><CashIcon aria-hidden="true" size={19} /></div>
        <Progress value={incomePercentage} label="Share of monthly income spent" />
        <p>Income <ArrowRight size={11} /> Expenses <ArrowRight size={11} /> Cash flow</p>
      </section>
    </aside>
  )
}
