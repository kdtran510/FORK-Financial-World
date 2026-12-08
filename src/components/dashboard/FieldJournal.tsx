import { useState } from 'react'
import { BookOpen, CarFront, House, Sparkles, Sprout, Wallet } from 'lucide-react'
import { accounts, player, summary, trailGt } from '../../data/mock'
import { startSandbox, summarizeSandbox } from '../../game/sandbox'
import type { SandboxMonthRecord, SandboxState } from '../../game/sandbox'
import { sandboxDollars as money } from '../../lib/finance'
import { LearningProgress } from './Finances'
import { JournalArt } from './JournalArt'
import type { JournalAssetId } from './JournalArt'
import type { Dashboard } from './useMenu'

const slots = [
  { id: 'cash', label: 'Cash', Icon: Wallet },
  { id: 'car', label: 'Car', Icon: CarFront },
  { id: 'home', label: 'Home', Icon: House },
  { id: 'investments', label: 'Investments', Icon: Sprout },
] as const

function Values({ rows }: { rows: [string, number][] }) {
  return <dl className="journal-values">
    {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}
  </dl>
}

function JournalAssets({ run }: { run: SandboxState | null }) {
  const [selected, setSelected] = useState<JournalAssetId>('car')
  const totals = run ? summarizeSandbox(run) : undefined
  const funds = totals ?? accounts
  const car = run?.car
  const homeValue = totals?.homeValue ?? 0
  const assetDetails: Record<JournalAssetId, { title: string; tag?: string; rows: [string, number][] }> = {
    cash: { title: 'Cash', rows: [['Checking', funds.checking], ['Savings', funds.savings]] },
    car: {
      title: 'Trail GT', tag: run ? (car ? 'Owned' : 'Not owned') : 'Practice example',
      rows: run && car && totals ? [
        ['Value', car.value], ['Loan left', car.balance], ['Monthly car costs', totals.expenses - run.profile.expenses],
      ] : [['Example value', trailGt.value], ['Example monthly costs', trailGt.fuel + trailGt.insurance + trailGt.upkeep]],
    },
    home: {
      title: 'Cedar Cottage', tag: run ? (homeValue > 0 ? 'Owned home' : 'Not owned') : 'Practice example',
      rows: homeValue > 0 ? [['Home value', homeValue]] : [['Example home value', 240000]],
    },
    investments: { title: 'Growth Oak', rows: [['Investment balance', funds.investments]] },
  }
  const item = assetDetails[selected]

  return <section aria-labelledby="journal-assets-heading">
    <div className="journal-section-heading"><h3 id="journal-assets-heading">Assets</h3><p>{run ? 'Current Sandbox run' : 'Fictional practice accounts'}</p></div>
    <div className="journal-slots" role="group" aria-label="Select an asset">
      {slots.map(({ id, label, Icon }) => <button type="button" className="journal-button" key={id} aria-pressed={selected === id} onClick={() => setSelected(id)}>
        <Icon size={19} aria-hidden="true" />{label}
      </button>)}
    </div>
    <div className="journal-asset-card">
      <JournalArt key={selected} asset={selected} />
      <div className="journal-asset-detail" aria-live="polite">
        {item.tag && <p className="journal-note">{item.tag}</p>}
        <h4>{item.title}</h4>
        <Values rows={item.rows} />
      </div>
    </div>
    <div className="journal-account-summary">
      <div><span>Net worth</span><strong>{money(totals?.netWorth ?? summary.netWorth)}</strong></div>
      <div><span>Total debt</span><strong>{money(funds.debt)}</strong></div>
      <div><span>Monthly cash flow</span><strong>{money(totals?.cashFlow ?? summary.cashFlow)}</strong></div>
    </div>
    <details className="journal-disclosure"><summary>Monthly budget details</summary><Values rows={[
      ['Income', funds.income], ['Expenses', funds.expenses],
    ]} /></details>
  </section>
}

function Milestone({ month }: { month: SandboxMonthRecord }) {
  if (!month.carPaidOff && !month.carPurchased) return null
  return <div className="journal-milestone">
    <Sparkles size={18} aria-hidden="true" />
    <div>{month.carPurchased && <p>First car purchased</p>}{month.carPaidOff && <p>Car loan paid off</p>}</div>
  </div>
}

function Journey({ run, onQuest }: { run: SandboxState | null; onQuest: (trigger: HTMLButtonElement) => void }) {
  const [choice, setChoice] = useState<number | null>(null)
  const history = run?.history ?? []
  const latest = history.at(-1)
  const selected = choice === 0 ? undefined : history.find(record => record.month === choice) ?? latest
  const activeMonth = selected?.month ?? 0
  const recent = history.slice(-4)
  const visibleMonths = selected && !recent.includes(selected) ? [selected, ...recent] : recent
  const starting = run ? summarizeSandbox(startSandbox(run.profile)) : null

  return <section aria-labelledby="journal-journey-heading">
    <div className="journal-section-heading"><h3 id="journal-journey-heading">Journey</h3><p>Sandbox timeline</p></div>
    {starting ? <>
      <div className="journal-trail" role="group" aria-label="Select a month">
        <button type="button" className="journal-button" aria-pressed={activeMonth === 0} onClick={() => setChoice(0)}>Start</button>
        {visibleMonths.map(month => <button key={month.month} type="button" className="journal-button" aria-pressed={activeMonth === month.month}
          onClick={() => setChoice(month === latest ? null : month.month)}>
          {(month.carPurchased || month.carPaidOff) && <Sparkles size={15} aria-label="Milestone" />}
          Month {month.month}{month === latest && <span className="journal-current">Latest</span>}
        </button>)}
      </div>
      {history.length > 4 && <label className="journal-history-picker">Jump to month <select value={activeMonth} onChange={event => {
        const month = Number(event.target.value)
        setChoice(month === latest?.month ? null : month)
      }}><option value={0}>Start</option>{history.map(month => <option key={month.month} value={month.month}>Month {month.month}</option>)}</select></label>}
      <div className="journal-month" aria-live="polite">
        {selected ? <>
          <p className="journal-note">Age {selected.age}{selected === latest ? ' · Latest completed month' : ' · Past snapshot'}</p>
          <h4>Month {selected.month}</h4>
          <Milestone month={selected} />
          {selected.summary.carPayment > 0 && <p>{money(selected.summary.carPayment - selected.summary.interest)} paid toward the car balance.</p>}
          {selected.summary.closingChecking < 0 && <p className="sandbox-alert">Cash shortfall: {money(-selected.summary.closingChecking)}</p>}
          <Values rows={[
            ['Ending checking', selected.summary.closingChecking], ['Net worth', selected.netWorth],
            ['Total debt', selected.totalDebt], ['Income', selected.summary.income], ['Expenses', selected.summary.expenses],
            ...(selected.summary.carPayment > 0 ? [['Loan payment', selected.summary.carPayment], ['Interest', selected.summary.interest]] as [string, number][] : []),
          ]} />
        </> : <>
          <p className="journal-note">Starting age {starting.age}</p>
          <h4>Starting point</h4>
          {history.length === 0 && <p>Advance a month in Simulate to add your first entry.</p>}
          <Values rows={[
            ['Starting checking', starting.checking], ['Net worth', starting.netWorth], ['Total debt', starting.debt],
          ]} />
        </>}
      </div>
    </> : <div className="journal-month"><h4>A new journey</h4><p>Start a Sandbox run from Simulate to record your first month here.</p></div>}
    <details className="journal-disclosure">
      <summary><BookOpen size={16} aria-hidden="true" /> Practice goals &amp; learning XP <span>Level {player.level}</span></summary>
      <LearningProgress onQuest={onQuest} />
    </details>
  </section>
}

export function FieldJournal({ page, run, onPage, onQuest }: {
  page: Dashboard; run: SandboxState | null; onPage: (page: Dashboard) => void; onQuest: (trigger: HTMLButtonElement) => void
}) {
  return <div className="journal-content">
    <nav className="journal-nav" aria-label="Field Journal pages">
      <button type="button" className="journal-button" aria-current={page === 'accounts' ? 'page' : undefined} onClick={() => onPage('accounts')}><Wallet size={17} aria-hidden="true" /> Assets</button>
      <button type="button" className="journal-button" aria-current={page === 'progress' ? 'page' : undefined} onClick={() => onPage('progress')}><BookOpen size={17} aria-hidden="true" /> Journey</button>
    </nav>
    {page === 'accounts' ? <JournalAssets run={run} /> : <Journey run={run} onQuest={onQuest} />}
  </div>
}
