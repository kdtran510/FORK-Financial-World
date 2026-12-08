import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CarFront,
  ChevronLeft,
  ChevronRight,
  House,
  Landmark,
  Sprout,
  UserRound,
  X,
} from 'lucide-react'
import { accounts, activities, goals, landmarks, player, trailGt } from '../../data/mock'
import { outfits } from '../../game/player'
import { summarizeSandbox } from '../../game/sandbox'
import type { CarPurchase, SandboxState } from '../../game/sandbox'
import { dollars, estimateHousingMonthly, goalProgress, projectCompounding, sandboxDollars } from '../../lib/finance'
import { LANDMARK_ORDER } from '../../rendering/cameraFocus'
import type { LandmarkId } from '../../types/world'
import { AnimatedCurrency } from '../ui/AnimatedCurrency'
import { IconTile, Progress } from '../ui/display'
import { SandboxCar } from './Sandbox'
import type { Dashboard } from './useMenu'

const assetMeta: Record<LandmarkId, { icon: typeof House; tone: 'gold' | 'clay' | 'cyan' | 'green' | 'violet' }> = {
  house: { icon: House, tone: 'gold' },
  car: { icon: CarFront, tone: 'clay' },
  bank: { icon: Landmark, tone: 'cyan' },
  tree: { icon: Sprout, tone: 'green' },
  player: { icon: UserRound, tone: 'violet' },
}

function LessonStrip({ asset }: { asset: LandmarkId }) {
  const landmark = landmarks[asset]
  return (
    <div className="showcase-lesson">
      <h3><BookOpen size={14} aria-hidden="true" /> {landmark.lesson}</h3>
      <p>{landmark.explanation}</p>
    </div>
  )
}

function HouseShowcase({ run }: { run: SandboxState | null }) {
  const [downPercent, setDownPercent] = useState(15)
  const totals = run ? summarizeSandbox(run) : undefined
  const homePrice = totals && totals.homeValue > 0 ? totals.homeValue : 240000
  const homeGoal = goals[1]
  const goalPct = goalProgress(homeGoal.saved, homeGoal.target)
  const estimate = estimateHousingMonthly(homePrice, downPercent)

  const mortgagePct = estimate.total > 0 ? (estimate.mortgage / estimate.total) * 100 : 0
  const utilitiesPct = estimate.total > 0 ? (estimate.utilities / estimate.total) * 100 : 0
  const maintenancePct = estimate.total > 0 ? Math.max(0, 100 - mortgagePct - utilitiesPct) : 0

  return (
    <>
      <div className="showcase-hero-grid">
        <div className="showcase-stat-box">
          <span>{totals && totals.homeValue > 0 ? 'Owned home value' : 'Example home price'}</span>
          <strong>{dollars(homePrice)}</strong>
        </div>
        <div className="showcase-stat-box">
          <span>Down payment goal</span>
          <strong>{dollars(homeGoal.saved)} / {dollars(homeGoal.target)}</strong>
          <Progress value={goalPct} label="Home down payment goal" tone="gold" />
        </div>
      </div>

      <section className="showcase-card" aria-label="Housing cost explorer">
        <div className="showcase-card-head">
          <h3>Down payment explorer</h3>
          <span className="showcase-pill">{downPercent}% down</span>
        </div>

        <label className="deal-slider-field">
          <div className="deal-slider-head">
            <span>Upfront down payment</span>
            <strong>{dollars(estimate.downPayment)}</strong>
          </div>
          <input
            className="deal-slider"
            type="range"
            min={5}
            max={25}
            step={5}
            value={downPercent}
            onChange={event => setDownPercent(Number(event.target.value))}
          />
        </label>

        <div className="showcase-split-meta">
          <span>Estimated monthly cost</span>
          <strong>{dollars(estimate.total)}/mo</strong>
        </div>
        <div className="showcase-split-bar" role="img" aria-label={`Monthly housing total ${dollars(estimate.total)}`}>
          <span style={{ width: `${mortgagePct}%`, background: '#b47a27' }} />
          <span style={{ width: `${utilitiesPct}%`, background: '#1d708c' }} />
          <span style={{ width: `${maintenancePct}%`, background: '#5b8f68' }} />
        </div>
        <div className="showcase-legend">
          <span><i style={{ background: '#b47a27' }} />Mortgage {dollars(estimate.mortgage)}</span>
          <span><i style={{ background: '#1d708c' }} />Utilities {dollars(estimate.utilities)}</span>
          <span><i style={{ background: '#5b8f68' }} />Upkeep {dollars(estimate.maintenance)}</span>
        </div>
      </section>

      <LessonStrip asset="house" />
    </>
  )
}

function CarShowcase({
  run,
  onOpenSandbox,
  onBuyCar,
}: {
  run: SandboxState | null
  onOpenSandbox: () => void
  onBuyCar: (purchase: CarPurchase) => void
}) {
  if (run) {
    return (
      <>
        <SandboxCar run={run} onPurchase={onBuyCar} />
        <LessonStrip asset="car" />
      </>
    )
  }

  const monthlyTotal = trailGt.fuel + trailGt.insurance + trailGt.upkeep
  const fuelPct = (trailGt.fuel / monthlyTotal) * 100
  const insPct = (trailGt.insurance / monthlyTotal) * 100
  const upkeepPct = Math.max(0, 100 - fuelPct - insPct)
  const annualDep = Math.round(trailGt.value * trailGt.depreciationRate)

  return (
    <>
      <div className="showcase-hero-grid">
        <div className="showcase-stat-box">
          <span>Fictional vehicle value</span>
          <strong>{dollars(trailGt.value)}</strong>
        </div>
        <div className="showcase-stat-box">
          <span>Yearly depreciation</span>
          <strong className="tone-clay">-{dollars(annualDep)}/yr</strong>
          <small>~{Math.round(trailGt.depreciationRate * 100)}% per year</small>
        </div>
      </div>

      <section className="showcase-card" aria-label="Monthly ownership costs">
        <div className="showcase-card-head">
          <h3>Monthly ownership costs</h3>
          <span className="showcase-pill">{dollars(monthlyTotal)}/mo</span>
        </div>
        <div className="showcase-split-bar" role="img" aria-label={`Monthly car costs ${dollars(monthlyTotal)}`}>
          <span style={{ width: `${fuelPct}%`, background: '#b44d42' }} />
          <span style={{ width: `${insPct}%`, background: '#8e631b' }} />
          <span style={{ width: `${upkeepPct}%`, background: '#648791' }} />
        </div>
        <div className="showcase-legend">
          <span><i style={{ background: '#b44d42' }} />Fuel {dollars(trailGt.fuel)}</span>
          <span><i style={{ background: '#8e631b' }} />Insurance {dollars(trailGt.insurance)}</span>
          <span><i style={{ background: '#648791' }} />Upkeep {dollars(trailGt.upkeep)}</span>
        </div>
      </section>

      <LessonStrip asset="car" />

      <button className="text-button showcase-cta" type="button" onClick={onOpenSandbox}>
        Simulate Cash vs. Loan Purchase <ArrowUpRight size={15} aria-hidden="true" />
      </button>
    </>
  )
}

function BankShowcase({ run }: { run: SandboxState | null }) {
  const totals = run ? summarizeSandbox(run) : undefined
  const checking = totals?.checking ?? accounts.checking
  const savings = totals?.savings ?? accounts.savings
  const debt = totals?.debt ?? accounts.debt
  const expenses = totals?.expenses ?? accounts.expenses
  const maxTransfer = Math.max(0, Math.floor(checking / 50) * 50)
  const [transfer, setTransfer] = useState(() => Math.min(300, maxTransfer))
  const effectiveTransfer = Math.min(transfer, maxTransfer)

  const afterChecking = Math.max(0, checking - effectiveTransfer)
  const afterSavings = savings + effectiveTransfer
  const totalCash = Math.max(0, afterChecking) + afterSavings
  const checkingPct = totalCash > 0 ? (afterChecking / totalCash) * 100 : 0
  const savingsPct = totalCash > 0 ? Math.max(0, 100 - checkingPct) : 0

  const emergencyGoal = goals[0]
  const runwayMonths = expenses > 0 ? (Math.max(0, checking) + savings) / expenses : 0
  const runwayPct = Math.min(100, Math.round((runwayMonths / 6) * 100))

  return (
    <>
      <div className="showcase-hero-grid">
        <div className="showcase-stat-box">
          <span>Total liquid cash</span>
          {totals ? <AnimatedCurrency value={checking + savings} /> : <strong>{dollars(checking + savings)}</strong>}
          <small>Checking + Savings</small>
        </div>
        <div className="showcase-stat-box">
          <span>Outstanding debt</span>
          <strong className={debt > 0 ? 'tone-clay' : 'tone-green'}>{sandboxDollars(debt)}</strong>
        </div>
      </div>

      <section className="showcase-card" aria-label="Emergency cushion">
        <div className="showcase-card-head">
          <h3>{totals ? 'Expense runway' : 'Emergency fund goal'}</h3>
          <span className="showcase-pill">
            {totals ? `${runwayMonths.toFixed(1)} mo` : `${goalProgress(emergencyGoal.saved, emergencyGoal.target)}%`}
          </span>
        </div>
        <Progress
          value={totals ? runwayPct : goalProgress(emergencyGoal.saved, emergencyGoal.target)}
          label="Emergency cushion progress"
          tone="cyan"
        />
        <p className="showcase-note">
          {totals
            ? `Liquid cash covers ~${runwayMonths.toFixed(1)} months of ${sandboxDollars(expenses)}/mo expenses.`
            : `${dollars(emergencyGoal.saved)} saved toward your ${dollars(emergencyGoal.target)} emergency cushion.`}
        </p>
      </section>

      <section className="showcase-card" aria-label="Savings transfer planner">
        <div className="showcase-card-head">
          <h3>Plan a transfer</h3>
          <span className="showcase-pill">{sandboxDollars(effectiveTransfer)}</span>
        </div>
        {maxTransfer > 0 ? (
          <label className="deal-slider-field">
            <div className="deal-slider-head">
              <span>Move from checking to savings</span>
              <strong>{sandboxDollars(effectiveTransfer)}</strong>
            </div>
            <input
              className="deal-slider"
              type="range"
              min={0}
              max={maxTransfer}
              step={50}
              value={effectiveTransfer}
              onChange={event => setTransfer(Number(event.target.value))}
            />
          </label>
        ) : (
          <p className="showcase-note">Checking has no positive surplus to transfer right now.</p>
        )}
        <div className="showcase-split-bar" aria-hidden="true">
          <span style={{ width: `${checkingPct}%`, background: '#1d708c' }} />
          <span style={{ width: `${savingsPct}%`, background: '#8e631b' }} />
        </div>
        <div className="showcase-legend">
          <span><i style={{ background: '#1d708c' }} />Checking {sandboxDollars(checking - effectiveTransfer)}</span>
          <span><i style={{ background: '#8e631b' }} />Savings {sandboxDollars(afterSavings)}</span>
        </div>
      </section>

      <LessonStrip asset="bank" />
    </>
  )
}

function TreeShowcase({ run }: { run: SandboxState | null }) {
  const [monthly, setMonthly] = useState(250)
  const [years, setYears] = useState<5 | 10 | 20>(10)
  const startingBalance = run ? summarizeSandbox(run).investments : accounts.investments
  const projection = projectCompounding(startingBalance, monthly, 7, years)

  return (
    <>
      <div className="showcase-hero-grid">
        <div className="showcase-stat-box">
          <span>Current investments</span>
          <strong>{sandboxDollars(startingBalance)}</strong>
        </div>
        <div className="showcase-stat-box">
          <span>Projected in {years} yrs</span>
          <strong className="tone-green">{dollars(projection.total)}</strong>
          <small>at 7% illustrative avg.</small>
        </div>
      </div>

      <section className="showcase-card" aria-label="Compounding explorer">
        <div className="showcase-card-head">
          <h3>Compounding explorer</h3>
          <div className="showcase-pills-row" role="group" aria-label="Time horizon">
            {([5, 10, 20] as const).map(yr => (
              <button
                key={yr}
                type="button"
                className="journal-button showcase-mini-btn"
                aria-pressed={years === yr}
                onClick={() => setYears(yr)}
              >
                {yr} yr
              </button>
            ))}
          </div>
        </div>

        <label className="deal-slider-field">
          <div className="deal-slider-head">
            <span>Monthly contribution</span>
            <strong>{dollars(monthly)}/mo</strong>
          </div>
          <input
            className="deal-slider"
            type="range"
            min={50}
            max={1000}
            step={50}
            value={monthly}
            onChange={event => setMonthly(Number(event.target.value))}
          />
        </label>

        <div className="showcase-split-bar" role="img" aria-label={`Projected total ${dollars(projection.total)}`}>
          <span style={{ width: `${projection.principalPct}%`, background: '#52696b' }} />
          <span style={{ width: `${projection.contributionsPct}%`, background: '#1d708c' }} />
          <span style={{ width: `${projection.growthPct}%`, background: '#367343' }} />
        </div>
        <div className="showcase-legend">
          <span><i style={{ background: '#52696b' }} />Start {dollars(startingBalance)}</span>
          <span><i style={{ background: '#1d708c' }} />Added {dollars(projection.contributed)}</span>
          <span><i style={{ background: '#367343' }} />Growth +{dollars(projection.growth)}</span>
        </div>
      </section>

      <LessonStrip asset="tree" />
    </>
  )
}

function PlayerShowcase({
  outfit,
  onOutfit,
  onOpenJournal,
}: {
  outfit: string
  onOutfit: (color: string) => void
  onOpenJournal: (page: Dashboard) => void
}) {
  const xpPct = Math.round((player.earned / player.xpPerLevel) * 100)

  return (
    <>
      <section className="showcase-card" aria-label="Literacy progress">
        <div className="showcase-card-head">
          <h3>Financial literacy · Level {player.level}</h3>
          <span className="showcase-pill">{player.earned}/{player.xpPerLevel} XP</span>
        </div>
        <Progress value={xpPct} label="XP to next level" tone="gold" />
        <p className="showcase-note">{player.xp} total XP earned across {activities.length} completed activities.</p>
      </section>

      <section className="showcase-card" aria-label="Outfit studio">
        <div className="showcase-card-head">
          <h3>Outfit studio</h3>
          <span className="showcase-pill">Live preview</span>
        </div>
        <div className="outfits">
          <div className="flex flex-wrap gap-2">
            {outfits.map(({ name, color }) => (
              <button key={name} type="button" aria-pressed={outfit === color} onClick={() => onOutfit(color)}>
                <span style={{ backgroundColor: color }} aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="showcase-card" aria-label="Completed activities">
        <div className="showcase-card-head">
          <h3>Learning history</h3>
          <span className="showcase-pill">{activities.length} done</span>
        </div>
        <ul className="showcase-activity-list">
          {activities.map(activity => (
            <li key={activity.name}>
              <span>{activity.name}</span>
              <strong>+{activity.xp} XP</strong>
            </li>
          ))}
        </ul>
      </section>

      <LessonStrip asset="player" />

      <button className="text-button showcase-cta" type="button" onClick={() => onOpenJournal('progress')}>
        Open Field Journal <ArrowUpRight size={15} aria-hidden="true" />
      </button>
    </>
  )
}

export function AssetShowcase({
  asset,
  outfit,
  run,
  onOutfit,
  onSelectAsset,
  onClose,
  onOpenSandbox,
  onOpenJournal,
  onBuyCar,
}: {
  asset: LandmarkId
  outfit: string
  run: SandboxState | null
  onOutfit: (color: string) => void
  onSelectAsset: (id: LandmarkId) => void
  onClose: () => void
  onOpenSandbox: () => void
  onOpenJournal: (page: Dashboard) => void
  onBuyCar: (purchase: CarPurchase) => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const landmark = landmarks[asset]
  const { icon: Icon, tone } = assetMeta[asset]
  const index = LANDMARK_ORDER.indexOf(asset)
  const prevAsset = LANDMARK_ORDER[(index - 1 + LANDMARK_ORDER.length) % LANDMARK_ORDER.length]
  const nextAsset = LANDMARK_ORDER[(index + 1) % LANDMARK_ORDER.length]
  const totals = run ? summarizeSandbox(run) : undefined

  useEffect(() => {
    heading.current?.focus()
  }, [asset])

  return (
    <>
      <div className="showcase-stage-bar" role="region" aria-label="Asset camera controls">
        <button type="button" className="stage-back-btn" onClick={onClose}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Island</span>
          <kbd>Esc</kbd>
        </button>

        <div className="stage-tour" role="group" aria-label="Switch focused asset">
          <button
            type="button"
            className="stage-tour-btn"
            aria-label={`Previous asset: ${landmarks[prevAsset].name}`}
            onClick={() => onSelectAsset(prevAsset)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          <span className="stage-tour-label">
            {index + 1}/{LANDMARK_ORDER.length} · {landmark.name}
          </span>
          <button
            type="button"
            className="stage-tour-btn"
            aria-label={`Next asset: ${landmarks[nextAsset].name}`}
            onClick={() => onSelectAsset(nextAsset)}
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>

        {totals && run && (
          <div className="stage-sandbox-chip" role="status">
            <span>Age {totals.age} · Mo {run.monthsElapsed}</span>
            <strong>{sandboxDollars(totals.checking)}</strong>
          </div>
        )}
      </div>

      <aside className="asset-showcase" data-landmark={asset} aria-labelledby="showcase-heading">
        <div className="showcase-header">
          <div className="showcase-title-group">
            <IconTile icon={Icon} tone={tone} />
            <div>
              <p className="eyebrow">{landmark.category}</p>
              <h2 id="showcase-heading" ref={heading} tabIndex={-1}>{landmark.name}</h2>
            </div>
          </div>
          <button type="button" className="camera-button" aria-label="Return to island overview" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        <div className="showcase-body">
          {asset === 'house' && <HouseShowcase run={run} />}
          {asset === 'car' && <CarShowcase run={run} onOpenSandbox={onOpenSandbox} onBuyCar={onBuyCar} />}
          {asset === 'bank' && <BankShowcase run={run} />}
          {asset === 'tree' && <TreeShowcase run={run} />}
          {asset === 'player' && <PlayerShowcase outfit={outfit} onOutfit={onOutfit} onOpenJournal={onOpenJournal} />}
        </div>
      </aside>
    </>
  )
}
