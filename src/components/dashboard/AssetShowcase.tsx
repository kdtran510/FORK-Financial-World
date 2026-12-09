import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CarFront,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  House,
  Landmark,
  Lock,
  Sprout,
  Unlock,
  UserRound,
  X,
} from 'lucide-react'
import { defaultFredDataset } from '../../data/fredBenchmarks'
import { ASSET_EDUCATION } from '../../data/assetEducation'
import { accounts, activities, goals, landmarks, player, trailGt } from '../../data/mock'
import {
  DEGREE_TRACKS,
  getAcademicStatus,
  getPlayerDisplayName,
  HOUSING_STYLE_ORDER,
  HOUSING_STYLES,
  SCHOOL_TYPES,
} from '../../game/collegeTimeline'
import type { HousingStyle } from '../../game/collegeTimeline'
import { outfits } from '../../game/player'
import { isAssetUnlocked, summarizeSandbox } from '../../game/sandbox'
import type { CarPurchase, SandboxState } from '../../game/sandbox'
import { dollars, estimateHousingMonthly, goalProgress, sandboxDollars } from '../../lib/finance'
import type { FredDataset } from '../../lib/fredData'
import { predictFredCalibratedGrowth, predictRealCashPower } from '../../lib/macroAnalytics'
import { LANDMARK_ORDER } from '../../rendering/cameraFocus'
import type { SeasonId } from '../../rendering/seasons'
import type { CarListing } from '../../types/vehicle'
import type { LandmarkId } from '../../types/world'
import { AnimatedCurrency } from '../ui/AnimatedCurrency'
import { VoxelFanChart } from '../ui/VoxelFanChart'
import { VoxelSparkline } from '../ui/VoxelSparkline'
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

function AssetExplanationPanel({
  asset,
  titleOverride,
  locked,
  open,
  onToggle,
  onNextStep,
}: {
  asset: LandmarkId
  titleOverride?: string
  locked: boolean
  open: boolean
  onToggle: () => void
  onNextStep: () => void
}) {
  const edu = ASSET_EDUCATION[asset]
  const headingTitle = titleOverride ?? edu.title

  if (!open) {
    return (
      <button type="button" className="text-button showcase-explain-toggle" onClick={onToggle}>
        <BookOpen size={14} aria-hidden="true" />
        <span>Read Full Explanation</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
    )
  }

  return (
    <section
      className="showcase-explanation"
      data-explanation-asset={asset}
      aria-label={`${headingTitle} financial explanation`}
    >
      <div className="showcase-explanation-head">
        <div>
          <p className="eyebrow">
            <BookOpen size={12} aria-hidden="true" /> {edu.subtitle}
          </p>
          <h3>{headingTitle}</h3>
        </div>
        <button
          type="button"
          className="journal-button showcase-mini-btn"
          onClick={onToggle}
          aria-expanded="true"
        >
          <span>Hide</span>
          <ChevronUp size={13} aria-hidden="true" />
        </button>
      </div>

      <p className="showcase-explanation-summary">{edu.summary}</p>

      <div className="showcase-explanation-block">
        <h4>Uses &amp; Options</h4>
        <ul className="showcase-explanation-list">
          {edu.usesOrOptions.map(item => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="showcase-explanation-block">
        <h4>Responsibilities &amp; Risks</h4>
        <ul className="showcase-explanation-list">
          {edu.responsibilities.map(item => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <button type="button" className="text-button showcase-explanation-next" onClick={onNextStep}>
        <span>{locked ? 'Next step: Unlock & Explore Options' : 'Next step: Explore Interactive Tools'}</span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </button>
    </section>
  )
}

function HouseShowcase({
  run,
  fred,
  onAcquireHome,
}: {
  run: SandboxState | null
  fred: FredDataset
  onAcquireHome?: (options?: { price?: number; downPayment?: number }) => void
}) {
  const [selectedHousing, setSelectedHousing] = useState<HousingStyle>(run?.profile.student?.housingStyle ?? 'dorm')
  const [downPercent, setDownPercent] = useState(15)
  const [unlockMode, setUnlockMode] = useState<'plan' | 'purchase'>('plan')
  const totals = run ? summarizeSandbox(run) : undefined
  const homePrice = totals && totals.homeValue > 0 ? totals.homeValue : 240000
  const moveInGoal = goals[1]
  const goalPct = goalProgress(moveInGoal.saved, moveInGoal.target)
  const mortgageRate = fred.series.mortgage30.latest
  const rentCpi = fred.series.rentInflation.latest
  const estimate = estimateHousingMonthly(homePrice, downPercent, mortgageRate)
  const housingSpec = HOUSING_STYLES[selectedHousing]
  const isLocked = Boolean(run && !run.unlockedAssets.house)
  const purchaseDown = 12000
  const canAffordPurchase = Boolean(run && run.checking >= purchaseDown)

  const mortgagePct = estimate.total > 0 ? (estimate.mortgage / estimate.total) * 100 : 0
  const utilitiesPct = estimate.total > 0 ? (estimate.utilities / estimate.total) * 100 : 0
  const maintenancePct = estimate.total > 0 ? Math.max(0, 100 - mortgagePct - utilitiesPct) : 0

  return (
    <>
      {isLocked && run && (
        <section className="showcase-unlock-card" aria-label="Unlock Cedar Cottage">
          <div className="showcase-card-head">
            <h3><Lock size={14} aria-hidden="true" /> Unlock Housing Plan</h3>
            <span className="showcase-pill">Locked</span>
          </div>
          <p className="showcase-note">
            Reveal Cedar Cottage on the island by unlocking your student housing plan now, or plan an off-campus/post-grad purchase.
          </p>
          <div className="showcase-unlock-options" role="group" aria-label="Housing unlock options">
            <button
              type="button"
              className="journal-button showcase-mini-btn"
              aria-pressed={unlockMode === 'plan'}
              onClick={() => setUnlockMode('plan')}
            >
              Student plan ($0 upfront)
            </button>
            <button
              type="button"
              className="journal-button showcase-mini-btn"
              aria-pressed={unlockMode === 'purchase'}
              disabled={!canAffordPurchase}
              onClick={() => setUnlockMode('purchase')}
            >
              Buy ({dollars(purchaseDown)} down)
            </button>
          </div>
          {!canAffordPurchase && (
            <p className="showcase-note">
              Checking ({sandboxDollars(run.checking)}) is below {dollars(purchaseDown)}; unlock your student housing plan first.
            </p>
          )}
          <button
            type="button"
            className="text-button showcase-cta"
            onClick={() => {
              if (unlockMode === 'purchase' && canAffordPurchase) {
                onAcquireHome?.({ price: 240000, downPayment: purchaseDown })
              } else {
                onAcquireHome?.()
              }
            }}
          >
            Acquire Cedar Cottage
          </button>
        </section>
      )}

      <div className="showcase-hero-grid">
        <div className="showcase-stat-box">
          <span>{housingSpec.label} est.</span>
          <strong>{dollars(housingSpec.monthlyRent + housingSpec.utilities)}/mo</strong>
          <small>Deposit: {dollars(housingSpec.deposit)}</small>
        </div>
        <div className="showcase-stat-box">
          <span>Post-grad move-in fund</span>
          <strong>{dollars(moveInGoal.saved)} / {dollars(moveInGoal.target)}</strong>
          <Progress value={goalPct} label="Post-grad move-in goal" tone="gold" />
        </div>
      </div>

      <section className="showcase-card" aria-label="Campus housing explorer">
        <div className="showcase-card-head">
          <h3>Campus housing options</h3>
          <span className="showcase-pill">Rent CPI +{rentCpi.toFixed(1)}%</span>
        </div>

        <div className="housing-option-grid" role="group" aria-label="Compare campus housing">
          {HOUSING_STYLE_ORDER.map(style => {
            const opt = HOUSING_STYLES[style]
            return (
              <button
                key={style}
                type="button"
                className="journal-button showcase-mini-btn"
                aria-pressed={selectedHousing === style}
                onClick={() => setSelectedHousing(style)}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        <div className="showcase-legend">
          <span>Rent {dollars(housingSpec.monthlyRent)}/mo</span>
          <span>Utilities {dollars(housingSpec.utilities)}/mo</span>
          <span>Upfront deposit {dollars(housingSpec.deposit)}</span>
        </div>

        <VoxelSparkline
          label="10-Yr US Rent Inflation (FRED)"
          points={fred.series.rentInflation.trend}
          latest={rentCpi}
          tone="gold"
        />
      </section>

      <details className="sandbox-customizer">
        <summary>Looking ahead: first home after college (FRED {mortgageRate.toFixed(2)}%)</summary>
        <div className="showcase-card" style={{ marginTop: 8 }}>
          <label className="deal-slider-field">
            <div className="deal-slider-head">
              <span>{downPercent}% down on {dollars(homePrice)}</span>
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
            <span>Est. post-grad monthly</span>
            <strong>{dollars(estimate.total)}/mo</strong>
          </div>
          <div className="showcase-split-bar" role="img" aria-label={`Monthly housing total ${dollars(estimate.total)}`}>
            <span style={{ width: `${mortgagePct}%`, background: '#b47a27' }} />
            <span style={{ width: `${utilitiesPct}%`, background: '#1d708c' }} />
            <span style={{ width: `${maintenancePct}%`, background: '#5b8f68' }} />
          </div>
        </div>
      </details>

      <LessonStrip asset="house" />
    </>
  )
}

function CarShowcase({
  run,
  fred,
  season,
  selectedListing,
  onOpenSandbox,
  onBuyCar,
  onTradeInCar,
  onOpenMarketplace,
  onClearSelectedListing,
}: {
  run: SandboxState | null
  fred: FredDataset
  season?: SeasonId
  selectedListing?: CarListing | null
  onOpenSandbox: () => void
  onBuyCar: (purchase: CarPurchase) => void
  onTradeInCar?: (purchase: CarPurchase) => void
  onOpenMarketplace?: () => void
  onClearSelectedListing?: () => void
}) {
  if (run) {
    return (
      <>
        {!run.unlockedAssets.car && (
          <section className="showcase-unlock-card" aria-label="Locked Trail GT placeholder">
            <div className="showcase-card-head">
              <h3><Lock size={14} aria-hidden="true" /> Locked Vehicle Slot</h3>
              <span className="showcase-pill">Locked</span>
            </div>
            <p className="showcase-note">
              Compare paying cash vs. financing with an auto loan below, or shop any real-world car in the Marketplace.
            </p>
            {onOpenMarketplace && (
              <button type="button" className="text-button deal-marketplace-btn" onClick={onOpenMarketplace}>
                Browse Car Marketplace <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            )}
          </section>
        )}
        <SandboxCar
          run={run}
          fred={fred}
          season={season}
          selectedListing={selectedListing}
          onPurchase={onBuyCar}
          onTradeIn={onTradeInCar}
          onOpenMarketplace={onOpenMarketplace}
          onClearSelectedListing={onClearSelectedListing}
        />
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

function BankShowcase({
  run,
  fred,
  onOpenBank,
}: {
  run: SandboxState | null
  fred: FredDataset
  onOpenBank?: () => void
}) {
  const totals = run ? summarizeSandbox(run) : undefined
  const checking = totals?.checking ?? accounts.checking
  const savings = totals?.savings ?? accounts.savings
  const debt = totals?.debt ?? accounts.debt
  const expenses = totals?.expenses ?? accounts.expenses
  const maxTransfer = Math.max(0, Math.floor(checking / 50) * 50)
  const [transfer, setTransfer] = useState(() => Math.min(300, maxTransfer))
  const effectiveTransfer = Math.min(transfer, maxTransfer)
  const isLocked = Boolean(run && !run.unlockedAssets.bank)
  const cashPower = predictRealCashPower(Math.max(1000, checking + savings), fred, 5)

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
      {isLocked && (
        <section className="showcase-unlock-card" aria-label="Unlock Fernwood Bank">
          <div className="showcase-card-head">
            <h3><Lock size={14} aria-hidden="true" /> Locked Banking Slot</h3>
            <span className="showcase-pill">Locked</span>
          </div>
          <p className="showcase-note">
            Open your Fernwood Bank checking and savings access to reveal the bank on the island and manage your cash cushion.
          </p>
          <button
            type="button"
            className="text-button showcase-cta"
            onClick={() => onOpenBank?.()}
          >
            Open Checking &amp; Savings Account
          </button>
        </section>
      )}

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

      <section className="showcase-card" aria-label="5-year buying power vs inflation">
        <div className="showcase-card-head">
          <h3>5-yr buying power (FRED)</h3>
          <span className="showcase-pill">{cashPower.inflationPct.toFixed(1)}% CPI</span>
        </div>
        <div className="bank-buying-power">
          <div>
            <span>If left in Checking (0.1%)</span>
            <strong className="tone-clay">{dollars(cashPower.checkingReal)}</strong>
          </div>
          <div>
            <span>In High-Yield Savings ({cashPower.hysaYieldPct.toFixed(1)}%)</span>
            <strong className="tone-green">{dollars(cashPower.hysaReal)}</strong>
          </div>
        </div>
        <p className="showcase-note">
          At current FRED Fed Funds ({fred.series.fedFunds.latest.toFixed(2)}%) &amp; CPI, HYSA preserves +{dollars(cashPower.hysaAdvantage)} more real buying power over 5 yrs.
        </p>
        <VoxelSparkline
          label="10-Yr Fed Funds Rate (FRED)"
          points={fred.series.fedFunds.trend}
          latest={fred.series.fedFunds.latest}
          tone="cyan"
        />
      </section>

      <LessonStrip asset="bank" />
    </>
  )
}

function TreeShowcase({
  run,
  fred,
  onOpenInvestments,
}: {
  run: SandboxState | null
  fred: FredDataset
  onOpenInvestments?: (initialContribution?: number) => void
}) {
  const [monthly, setMonthly] = useState(75)
  const [years, setYears] = useState<4 | 10 | 30>(10)
  const [contribution, setContribution] = useState<0 | 250>(0)
  const startingBalance = run ? summarizeSandbox(run).investments : accounts.investments
  const { forecast, model } = useMemo(
    () => predictFredCalibratedGrowth({ principal: startingBalance, monthlyContribution: monthly, years, fred, realDollars: true, simulations: 400, seed: 42 }),
    [startingBalance, monthly, years, fred],
  )
  const realAddedCash = Math.max(0, forecast.finalBaseline - startingBalance)
  const medianRealGain = Math.max(0, forecast.finalP50 - startingBalance - realAddedCash)
  const isLocked = Boolean(run && !run.unlockedAssets.tree)
  const canContribute250 = Boolean(run && run.checking >= 250)
  const effectiveContribution = contribution === 250 && canContribute250 ? 250 : 0

  return (
    <>
      {isLocked && (
        <section className="showcase-unlock-card" aria-label="Unlock Growth Oak">
          <div className="showcase-card-head">
            <h3><Lock size={14} aria-hidden="true" /> Locked Investment Slot</h3>
            <span className="showcase-pill">Locked</span>
          </div>
          <p className="showcase-note">
            Open your Growth Oak investment account to reveal it on the island and put long-term funds to work.
          </p>
          <div className="showcase-unlock-options" role="group" aria-label="Initial investment contribution">
            <button
              type="button"
              className="journal-button showcase-mini-btn"
              aria-pressed={effectiveContribution === 0}
              onClick={() => setContribution(0)}
            >
              Open with $0 added
            </button>
            <button
              type="button"
              className="journal-button showcase-mini-btn"
              aria-pressed={effectiveContribution === 250}
              disabled={!canContribute250}
              onClick={() => setContribution(250)}
            >
              Add $250 from checking
            </button>
          </div>
          <button
            type="button"
            className="text-button showcase-cta"
            onClick={() => onOpenInvestments?.(effectiveContribution)}
          >
            Open Investment Account
          </button>
        </section>
      )}

      <div className="showcase-hero-grid">
        <div className="showcase-stat-box">
          <span>Current investments</span>
          <strong>{sandboxDollars(startingBalance)}</strong>
        </div>
        <div className="showcase-stat-box">
          <span>Typical in {years} yrs (today&apos;s $)</span>
          <strong className="tone-green">{dollars(forecast.finalP50)}</strong>
          <small>10%–90%: {dollars(forecast.finalP10)}–{dollars(forecast.finalP90)}</small>
        </div>
      </div>

      <section className="showcase-card" aria-label="FRED-calibrated growth forecast">
        <div className="showcase-card-head">
          <h3>Starter Roth IRA (FRED)</h3>
          <div className="showcase-pills-row" role="group" aria-label="Time horizon">
            {([4, 10, 30] as const).map(yr => (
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
            <span>Monthly student contribution</span>
            <strong>{dollars(monthly)}/mo</strong>
          </div>
          <input
            className="deal-slider"
            type="range"
            min={25}
            max={300}
            step={25}
            value={monthly}
            onChange={event => setMonthly(Number(event.target.value))}
          />
        </label>

        <VoxelFanChart points={forecast.points} baselineLabel="Cash put in (real)" tone="green" />

        <div className="fan-risk-pills">
          <span className="is-good">Beat inflation: <strong>{forecast.probBeatBaseline}%</strong> of runs</span>
          <span className="is-warn">Typical max drop: <strong>-{forecast.medianMaxDrawdownPct}%</strong></span>
        </div>

        <div className="showcase-legend">
          <span><i style={{ background: '#52696b' }} />Start {dollars(startingBalance)}</span>
          <span><i style={{ background: '#1d708c' }} />Added {dollars(realAddedCash)}</span>
          <span><i style={{ background: '#367343' }} />Real gain +{dollars(medianRealGain)}</span>
        </div>
        <p className="showcase-note">
          Calibrated automatically with FRED Fed Funds ({fred.series.fedFunds.latest.toFixed(1)}%) &amp; {model.expectedInflationPct.toFixed(1)}% CPI inflation as of {fred.asOf}.
        </p>
      </section>

      <LessonStrip asset="tree" />
    </>
  )
}

function PlayerShowcase({
  run,
  outfit,
  onOutfit,
  onOpenJournal,
}: {
  run: SandboxState | null
  outfit: string
  onOutfit: (color: string) => void
  onOpenJournal: (page: Dashboard) => void
}) {
  const xpPct = Math.round((player.earned / player.xpPerLevel) * 100)
  const academic = run ? getAcademicStatus(run.monthsElapsed, run.profile.student) : null
  const studentInfo = run?.profile.student

  return (
    <>
      {academic && (
        <section className="showcase-card" aria-label="Academic status">
          <div className="showcase-card-head">
            <h3>{academic.termLabel}</h3>
            <span className="showcase-pill">{academic.isGraduated ? 'Graduated' : `${academic.monthsRemaining} mo left`}</span>
          </div>
          <Progress value={academic.progressPct} label="Progress toward graduation" tone="violet" />
          <p className="showcase-note">
            {studentInfo
              ? `${studentInfo.schoolName || SCHOOL_TYPES[studentInfo.schoolType].label} · ${DEGREE_TRACKS[studentInfo.degreeTrack].label}`
              : 'College Sandbox run'}
          </p>
        </section>
      )}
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
  fred = defaultFredDataset,
  season = 'summer',
  selectedCarListing,
  showExplanation = false,
  onOutfit,
  onSelectAsset,
  onClose,
  onOpenSandbox,
  onOpenJournal,
  onBuyCar,
  onTradeInCar,
  onOpenMarketplace,
  onClearSelectedCarListing,
  onOpenBank,
  onOpenInvestments,
  onAcquireHome,
}: {
  asset: LandmarkId
  outfit: string
  run: SandboxState | null
  fred?: FredDataset
  season?: SeasonId
  selectedCarListing?: CarListing | null
  showExplanation?: boolean
  onOutfit: (color: string) => void
  onSelectAsset: (id: LandmarkId) => void
  onClose: () => void
  onOpenSandbox: () => void
  onOpenJournal: (page: Dashboard) => void
  onBuyCar: (purchase: CarPurchase) => void
  onTradeInCar?: (purchase: CarPurchase) => void
  onOpenMarketplace?: () => void
  onClearSelectedCarListing?: () => void
  onOpenBank?: () => void
  onOpenInvestments?: (initialContribution?: number) => void
  onAcquireHome?: (options?: { price?: number; downPayment?: number }) => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const toolsAnchor = useRef<HTMLDivElement>(null)
  const [explainOpen, setExplainOpen] = useState(showExplanation)
  const landmark = landmarks[asset]
  const { icon: Icon, tone } = assetMeta[asset]
  const index = LANDMARK_ORDER.indexOf(asset)
  const prevAsset = LANDMARK_ORDER[(index - 1 + LANDMARK_ORDER.length) % LANDMARK_ORDER.length]
  const nextAsset = LANDMARK_ORDER[(index + 1) % LANDMARK_ORDER.length]
  const totals = run ? summarizeSandbox(run) : undefined
  const unlocked = isAssetUnlocked(run, asset)
  const locked = Boolean(run && asset !== 'player' && !unlocked)
  const displayNameFor = (id: LandmarkId) => {
    if (id === 'car') return selectedCarListing?.displayName ?? run?.car?.name ?? landmarks.car.name
    if (id === 'player' && run?.profile.student?.playerName) return getPlayerDisplayName(run.profile.student)
    return landmarks[id].name
  }
  const currentTitle = displayNameFor(asset)

  useEffect(() => {
    heading.current?.focus()
  }, [asset])

  useEffect(() => {
    setExplainOpen(showExplanation)
  }, [asset, showExplanation])

  function handleNextStep() {
    const container = toolsAnchor.current
    if (!container) return
    container.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
    const focusTarget = container.querySelector<HTMLElement>('button:not(:disabled), input:not(:disabled)')
    focusTarget?.focus()
  }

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
            aria-label={`Previous asset: ${displayNameFor(prevAsset)}`}
            onClick={() => onSelectAsset(prevAsset)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          <span className="stage-tour-label">
            {index + 1}/{LANDMARK_ORDER.length} · {currentTitle}
          </span>
          <button
            type="button"
            className="stage-tour-btn"
            aria-label={`Next asset: ${displayNameFor(nextAsset)}`}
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
              <div className="showcase-eyebrow-row">
                <p className="eyebrow">{landmark.category}</p>
                {run && asset !== 'player' && (
                  <span className={'showcase-status-badge ' + (locked ? 'is-locked' : 'is-unlocked')}>
                    {locked ? <Lock size={10} aria-hidden="true" /> : <Unlock size={10} aria-hidden="true" />}
                    {locked ? 'Locked' : 'Unlocked'}
                  </span>
                )}
              </div>
              <h2 id="showcase-heading" ref={heading} tabIndex={-1}>{currentTitle}</h2>
            </div>
          </div>
          <button type="button" className="camera-button" aria-label="Return to island overview" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        <div className="showcase-body">
          <AssetExplanationPanel
            asset={asset}
            titleOverride={asset === 'car' || asset === 'player' ? currentTitle : undefined}
            locked={locked}
            open={explainOpen}
            onToggle={() => setExplainOpen(open => !open)}
            onNextStep={handleNextStep}
          />

          <div ref={toolsAnchor} className="showcase-tools-section">
            {asset === 'house' && <HouseShowcase run={run} fred={fred} onAcquireHome={onAcquireHome} />}
            {asset === 'car' && (
              <CarShowcase
                run={run}
                fred={fred}
                season={season}
                selectedListing={selectedCarListing}
                onOpenSandbox={onOpenSandbox}
                onBuyCar={onBuyCar}
                onTradeInCar={onTradeInCar}
                onOpenMarketplace={onOpenMarketplace}
                onClearSelectedListing={onClearSelectedCarListing}
              />
            )}
            {asset === 'bank' && <BankShowcase run={run} fred={fred} onOpenBank={onOpenBank} />}
            {asset === 'tree' && <TreeShowcase run={run} fred={fred} onOpenInvestments={onOpenInvestments} />}
            {asset === 'player' && <PlayerShowcase run={run} outfit={outfit} onOutfit={onOutfit} onOpenJournal={onOpenJournal} />}
          </div>
        </div>
      </aside>
    </>
  )
}
