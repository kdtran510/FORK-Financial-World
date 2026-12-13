import { WalletPage, WalletContext, Stamps } from './Wallet'
import { LocationScene } from '../ui/LocationScene'
import { ForkLink } from '../forks/ForkActions'
import { useContext, useMemo, useState } from 'react'
import { ArrowUpRight, BookOpen, Briefcase, CarFront, GraduationCap, House, ReceiptText, RefreshCw, Sparkles, Sprout, Wallet } from 'lucide-react'
import { defaultFredDataset } from '../../data/fredBenchmarks'
import { accounts, player, summary, trailGt } from '../../data/mock'
import { DEGREE_TRACKS, HOUSING_STYLES, getAcademicStatus, getPostGradOffer, SCHOOL_TYPES } from '../../game/collegeTimeline'
import { startSandbox, summarizeSandbox } from '../../game/sandbox'
import type { SandboxMonthRecord, SandboxState } from '../../game/sandbox'
import type { FredSource } from '../../game/useFredBenchmarks'
import { dollars, sandboxDollars as money } from '../../lib/finance'
import type { FredDataset } from '../../lib/fredData'
import { rankSavingsRate } from '../../lib/macroAnalytics'
import { SEASONS } from '../../rendering/seasons'
import type { SeasonId } from '../../rendering/seasons'
import type { LandmarkId } from '../../types/world'
import { Progress } from '../ui/display'
import { LearningProgress } from './Finances'
import { JOURNAL_TO_LANDMARK, JournalArt } from './JournalArt'
import type { JournalAssetId } from './JournalArt'
import { JournalOutlook } from './JournalOutlook'
import type { Dashboard } from './useMenu'

const slots = [
  { id: 'cash', label: 'Cash', Icon: Wallet },
  { id: 'car', label: 'Car', Icon: CarFront },
  { id: 'home', label: 'Housing', Icon: House },
  { id: 'investments', label: 'Investments', Icon: Sprout },
] as const

function Values({ rows }: { rows: [string, number][] }) {
  return <dl className="journal-values">
    {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}
  </dl>
}

function JournalAssets({
  run,
  season = 'summer',
  pedestalSnapshots,
  onInspectLandmark,
}: {
  run: SandboxState | null
  season?: SeasonId
  pedestalSnapshots?: Partial<Record<LandmarkId, string>>
  onInspectLandmark?: (id: LandmarkId) => void
}) {
  const [selected, setSelected] = useState<JournalAssetId>('car')
  const totals = run ? summarizeSandbox(run) : undefined
  const funds = totals ?? accounts
  const car = run?.car
  const housing = HOUSING_STYLES[run?.profile.student?.housingStyle ?? 'dorm']
  const assetDetails: Record<JournalAssetId, { title: string; tag?: string; statusTone: 'owned' | 'unlocked' | 'locked' | 'practice'; rows: [string, number][] }> = {
    cash: {
      title: 'Fernwood Bank',
      tag: run ? (run.unlockedAssets.bank ? 'Unlocked' : 'Locked slot') : 'Practice example',
      statusTone: run ? (run.unlockedAssets.bank ? 'unlocked' : 'locked') : 'practice',
      rows: [['Checking', funds.checking], ['Savings', funds.savings]],
    },
    car: {
      title: car?.name ?? 'Trail GT',
      tag: run ? (car ? 'Owned vehicle' : run.unlockedAssets.car ? 'Unlocked' : 'Locked slot') : 'Practice example',
      statusTone: run ? (car ? 'owned' : run.unlockedAssets.car ? 'unlocked' : 'locked') : 'practice',
      rows: run && car && totals ? [
        ['Value', car.value], ['Loan left', car.balance], ['Monthly car costs', totals.carMonthlyTotal],
      ] : [['Example value', trailGt.value], ['Example monthly costs', trailGt.fuel + trailGt.insurance + trailGt.upkeep]],
    },
    home: {
      title: housing.label,
      tag: run ? (run.unlockedAssets.house ? 'Student housing' : 'Locked slot') : 'Practice example',
      statusTone: run ? (run.unlockedAssets.house ? 'unlocked' : 'locked') : 'practice',
      rows: [['Monthly rent', housing.monthlyRent], ['Monthly utilities', housing.utilities],
        ...(totals?.leaseExpenses ? [['Lease changes', totals.leaseExpenses] as [string, number]] : []),
        ['Deposit held', run?.housingDeposit ?? 0]],
    },
    investments: {
      title: 'Growth Oak',
      tag: run ? (run.unlockedAssets.tree ? 'Unlocked' : 'Locked slot') : 'Practice example',
      statusTone: run ? (run.unlockedAssets.tree ? 'unlocked' : 'locked') : 'practice',
      rows: [['Investment balance', funds.investments]],
    },
  }
  const item = assetDetails[selected]
  const landmarkId = JOURNAL_TO_LANDMARK[selected]
  const isLocked = Boolean(run && !run.unlockedAssets[landmarkId])

  return <section aria-labelledby="journal-assets-heading">
    <div className="journal-section-heading">
      <h3 id="journal-assets-heading">Assets</h3>
      <p>{run ? `${SEASONS[season].label} · Current Sandbox run` : `${SEASONS[season].label} · Fictional practice accounts`}</p>
    </div>
    <div className="journal-slots" role="group" aria-label="Select an asset">
      {slots.map(({ id, label, Icon }) => <button type="button" className="journal-button" key={id} aria-pressed={selected === id} onClick={() => setSelected(id)}>
        <Icon size={17} aria-hidden="true" />{label}
      </button>)}
    </div>
    <div className="journal-asset-card">
      <button type="button" className="fern-sprite" disabled={!onInspectLandmark}
        aria-label={'Inspect '+item.title+' on island'} onClick={()=>onInspectLandmark?.(landmarkId)}>
        <JournalArt
          key={`${selected}-${season}-${car?.name ?? 'default'}`}
          asset={selected}
          season={season}
          locked={isLocked}
          snapshot={pedestalSnapshots?.[landmarkId]}
          carVisual={car?.visual}
          label={item.title}
        />
      </button>
      <div className="journal-asset-detail" aria-live="polite">
        {item.tag && <span className={`journal-status-badge is-${item.statusTone}`}>{item.tag}</span>}
        <h4>{item.title}</h4>
        <Values rows={item.rows} />
        {onInspectLandmark && (
          <button
            type="button"
            className="text-button journal-inspect-btn"
            onClick={() => onInspectLandmark(landmarkId)}
          >
            <span>Inspect on Island</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        )}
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
  if (!month.carPaidOff && !month.carPurchased && !month.graduated) return null
  return <div className="journal-milestone">
    <Sparkles size={18} aria-hidden="true" />
    <div>
      {month.graduated && <p>College Graduation!</p>}
      {month.carPurchased && <p>First car purchased</p>}
      {month.carPaidOff && <p>Car loan paid off</p>}
    </div>
  </div>
}

function Journey({
  run,
  fred,
  fredSource,
  fredLoading,
  onRefreshFred,
  onLaunchPostGrad,
  onQuest,
}: {
  run: SandboxState | null
  fred: FredDataset
  fredSource: FredSource
  fredLoading: boolean
  onRefreshFred?: () => void
  onLaunchPostGrad?: () => void
  onQuest: (trigger: HTMLButtonElement) => void
}) {
  const [choice, setChoice] = useState<number | null>(null)
  const history = run?.history ?? []
  const latest = history.at(-1)
  const selected = choice === 0 ? undefined : history.find(record => record.month === choice) ?? latest
  const activeMonth = selected?.month ?? 0
  const recent = history.slice(-4)
  const visibleMonths = selected && !recent.includes(selected) ? [selected, ...recent] : recent
  const starting = run ? summarizeSandbox(startSandbox(run.startingProfile ?? run.profile)) : null
  const currentTotals = run ? summarizeSandbox(run) : null
  const savingsRatePct = currentTotals && currentTotals.income > 0
    ? (currentTotals.cashFlow / currentTotals.income) * 100
    : 0
  const savingsRank = useMemo(
    () => rankSavingsRate(savingsRatePct, fred),
    [savingsRatePct, fred],
  )
  const academic = run ? getAcademicStatus(run.monthsElapsed, run.profile.student) : null
  const postGradOffer = run ? getPostGradOffer(run.profile.student) : null

  return <section aria-labelledby="journal-journey-heading">
    <div className="journal-section-heading">
      <h3 id="journal-journey-heading">Journey</h3>
      <p>{academic ? `${academic.termLabel} · Sandbox timeline` : 'College timeline'}</p>
    </div>
    {starting ? <>
      {academic && run && (
        <div className="fred-benchmark-box" style={{ marginBottom: 8 }}>
          <div className="showcase-split-meta">
            <span>
              {run.profile.student
                ? `${run.profile.student.schoolName || SCHOOL_TYPES[run.profile.student.schoolType].label} · ${DEGREE_TRACKS[run.profile.student.degreeTrack].label}`
                : 'College Sandbox'}
            </span>
            <strong>{academic.isGraduated ? 'Graduated' : `${academic.monthsRemaining} mo to grad`}</strong>
          </div>
          <Progress value={academic.progressPct} label="Progress toward graduation" tone="gold" />
        </div>
      )}
      {academic?.isGraduated && run && currentTotals && postGradOffer && (
        <section className="graduation-card" aria-label="Graduation report card">
          <div className="showcase-card-head">
            <h4><GraduationCap size={16} aria-hidden="true" /> Graduation Report Card</h4>
            <span className="showcase-pill">{run.postGradStarted ? 'Career active' : 'Ready for post-grad'}</span>
          </div>
          <Values rows={[
            ['Graduation net worth', currentTotals.netWorth],
            ['Total debt', currentTotals.debt],
            ['Cash cushion', currentTotals.checking + currentTotals.savings],
          ]} />
          {!run.postGradStarted && onLaunchPostGrad && (
            <button type="button" className="text-button setup-start-btn" onClick={onLaunchPostGrad}>
              <Briefcase size={14} aria-hidden="true" />
              Start First Post-Grad Job ({dollars(postGradOffer.income)}/mo)
            </button>
          )}
        </section>
      )}
      <div className="journal-trail" role="group" aria-label="Select a month">
        <button type="button" className="journal-button" aria-pressed={activeMonth === 0} onClick={() => setChoice(0)}>Start</button>
        {visibleMonths.map(month => <button key={month.month} type="button" className="journal-button" aria-pressed={activeMonth === month.month}
          onClick={() => setChoice(month === latest ? null : month.month)}>
          {(month.carPurchased || month.carPaidOff || month.graduated) && <Sparkles size={15} aria-label="Milestone" />}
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
            ...(selected.summary.carPayment > 0 ? [['Car loan payment', selected.summary.carPayment], ['Car interest', selected.summary.interest]] as [string, number][] : []),
            ...(selected.summary.eventInstallments ?? []).map(({ title, payment, interest, balance }): [string, number][] => [
              [`${title} installment`, payment], [`${title} interest`, interest], [`${title} balance`, balance],
            ]).flat(),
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
      {run && (
        <JournalOutlook run={run} fred={fred} fredSource={fredSource}>
          <div className="fred-benchmark-box">
            <div className="showcase-split-meta">
              <span>Your savings rate vs. US history (FRED)</span>
              <strong>{savingsRatePct.toFixed(0)}% · {savingsRank.percentile}th %ile</strong>
            </div>
            <Progress value={savingsRank.percentile} label="US savings rate percentile" tone="cyan" />
            <p className="journal-note">
              {savingsRank.tier} (US historical median {savingsRank.usMedian.toFixed(1)}%, z = {savingsRank.zScore >= 0 ? '+' : ''}{savingsRank.zScore}).
            </p>
          </div>
          <div className="fred-stamp">
            <span>
              As of {fred.asOf} · Rent CPI {fred.series.rentInflation.latest.toFixed(1)}% · Auto {fred.series.auto48.latest.toFixed(2)}%
            </span>
            {onRefreshFred && (
              <button
                type="button"
                className="journal-button showcase-mini-btn"
                onClick={onRefreshFred}
                disabled={fredLoading}
                aria-label="Refresh live FRED data"
                title="Refresh live FRED data"
              >
                <RefreshCw size={12} aria-hidden="true" />
              </button>
            )}
          </div>
        </JournalOutlook>
      )}
    </> : <div className="journal-month"><h4>A new journey</h4><p>Start a Sandbox run from Simulate to record your first month here.</p></div>}
    <details className="journal-disclosure">
      <summary><BookOpen size={16} aria-hidden="true" /> Practice goals &amp; learning XP <span>Level {player.level}</span></summary>
      <LearningProgress onQuest={onQuest} />
    </details>
  </section>
}

export function FieldJournal({
  page,
  run,
  season = 'summer',
  pedestalSnapshots,
  fred = defaultFredDataset,
  fredSource = 'snapshot',
  fredLoading = false,
  onRefreshFred,
  onLaunchPostGrad,
  onEvents,
  onPage,
  onInspectLandmark,
  onQuest,
}: {
  page: Dashboard
  run: SandboxState | null
  season?: SeasonId
  pedestalSnapshots?: Partial<Record<LandmarkId, string>>
  fred?: FredDataset
  fredSource?: FredSource
  fredLoading?: boolean
  onRefreshFred?: () => void
  onLaunchPostGrad?: () => void
  onEvents?: () => void
  onPage: (page: Dashboard) => void
  onInspectLandmark?: (id: LandmarkId) => void
  onQuest: (trigger: HTMLButtonElement) => void
}) {
  const wallet = useContext(WalletContext)
  return <div className="journal-content">
    <nav className="journal-nav" aria-label="Field Journal pages">
      {run && <button type="button" className="journal-button" aria-current={page === 'wallet' ? 'page' : undefined} onClick={() => onPage('wallet')}><Wallet size={16} aria-hidden="true"/> Wallet</button>}
      <button type="button" className="journal-button" aria-current={page === 'accounts' ? 'page' : undefined} onClick={() => onPage('accounts')}><Briefcase size={16} aria-hidden="true" /> Assets</button>
      <button type="button" className="journal-button" aria-current={page === 'progress' ? 'page' : undefined} onClick={() => onPage('progress')}><BookOpen size={16} aria-hidden="true" /> Journey</button>
      {run && <ForkLink />}
      {run && onEvents && <button type="button" className="journal-button journal-events-link" onClick={onEvents}>
        <ReceiptText size={16} aria-hidden="true" /> Events &amp; payments{run.events.pending.length > 0 && ` (${run.events.pending.length} pending)`}
      </button>}
    </nav>
    {page === 'wallet' && run ? <WalletPage run={run} visit={()=>onInspectLandmark?.('bank')}/> : page === 'accounts'
      ? <JournalAssets run={run} season={season} pedestalSnapshots={pedestalSnapshots} onInspectLandmark={onInspectLandmark} />
      : <>
        <LocationScene place="journal" collapsed earned={!!wallet?.awards.length} actions={[
          {label:'Assets',onClick:()=>onPage('accounts')},
          ...(run ? [{label:'Wallet',onClick:()=>onPage('wallet')}] : []),
        ]}/>
        <Journey run={run} fred={fred} fredSource={fredSource} fredLoading={fredLoading} onRefreshFred={onRefreshFred} onLaunchPostGrad={onLaunchPostGrad} onQuest={onQuest} />
        <Stamps/>
      </>}
  </div>
}
