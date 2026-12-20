import { BankDesk } from './Wallet'
import { LocationScene } from '../ui/LocationScene'
import { ForkButton } from '../forks/ForkActions'
import { applyHousingPlan, openInvestmentAccount } from '../../game/sandbox'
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
import { deriveIslandProgression } from '../../game/islandProgression'
import { buildStudentReportCard } from '../../game/reportCard'
import { outfits } from '../../game/player'
import {
  isAssetUnlocked,
  PERSONAL_BIKE_COST,
  quoteHousing,
  RESEARCH_LAB_STIPEND,
  summarizeSandbox,
} from '../../game/sandbox'
import type { CarPurchase, SandboxState } from '../../game/sandbox'
import { dollars, goalProgress, sandboxDollars } from '../../lib/finance'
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
import { OakProjector } from './OakProjector'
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
  selectedHousing,
  setSelectedHousing,
  run,
  fred,
  onApplyHousingPlan,
}: {
  run: SandboxState | null
  fred: FredDataset
  selectedHousing: HousingStyle
  setSelectedHousing: (style: HousingStyle) => void
  onApplyHousingPlan?: (style: HousingStyle) => void
}) {
  const current = run?.profile.student?.housingStyle
  const housingSpec = HOUSING_STYLES[selectedHousing]
  const quote = run && quoteHousing(run, selectedHousing)
  const leaseExpenses = run && current === selectedHousing ? summarizeSandbox(run).leaseExpenses : 0
  const rentCpi = fred.series.rentInflation.latest
  const locked = run && !run.unlockedAssets.house
  const shortfall = quote && quote.due > 0 && quote.checking < 0

  return (
    <>
      <section className="showcase-card" aria-label="Campus housing explorer">
        <div className="showcase-card-head">
          <h3>{locked ? 'Unlock Housing Plan' : 'Student housing'}</h3>
          <span className="showcase-pill">US rent CPI {rentCpi.toFixed(1)}%</span>
        </div>
        {current && <p className="showcase-note">Current plan · {HOUSING_STYLES[current].label}. Rent and utilities are already in your monthly budget.</p>}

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
                <span>{opt.label}</span>
                <strong>{dollars(opt.monthlyRent + opt.utilities)}/mo</strong>
              </button>
            )
          })}
        </div>

        <div className="showcase-legend">
          <span>Rent {dollars(housingSpec.monthlyRent)}/mo</span>
          <span>Utilities {dollars(housingSpec.utilities)}/mo</span>
          {leaseExpenses !== 0 && <span>Lease changes {sandboxDollars(leaseExpenses)}/mo</span>}
          <span>Total {dollars(housingSpec.monthlyRent + housingSpec.utilities + leaseExpenses)}/mo</span>
        </div>

        {quote && run && (
          <>
            <div className="showcase-hero-grid" aria-live="polite">
              <div className="showcase-stat-box">
                <span>Checking after deposit</span>
                <strong>{sandboxDollars(quote.checking)}</strong>
                <small>{quote.due < 0 ? 'Refund' : 'Due now'} {dollars(Math.abs(quote.due))}</small>
              </div>
              <div className="showcase-stat-box">
                <span>Monthly cash flow</span>
                <strong>{sandboxDollars(summarizeSandbox(run).cashFlow - quote.expenseChange)}</strong>
                <small>{quote.expenseChange === 0 ? 'No change' : dollars(Math.abs(quote.expenseChange)) + (quote.expenseChange > 0 ? ' more rent & utilities' : ' less rent & utilities')}</small>
              </div>
            </div>
            <p className="showcase-note">
              {quote.moving
                ? `New deposit ${dollars(quote.deposit)}. You get ${dollars(run.housingDeposit)} back from your current plan.`
                : `Refundable deposit held · ${dollars(run.housingDeposit)}.`}
            </p>
            {shortfall && <p className="sandbox-alert">Save {sandboxDollars(-quote.checking)} more for this deposit.</p>}
            {quote.expenses < 0 && <p className="sandbox-alert">Your custom expenses are too low for this rent reduction.</p>}
            <button className="text-button showcase-cta" type="button"
              disabled={Boolean(shortfall || quote.expenses < 0 || (!locked && !quote.moving))}
              onClick={() => onApplyHousingPlan?.(selectedHousing)}>
              {quote.moving ? `Move to ${housingSpec.label}` : locked ? 'Keep plan & unlock' : 'Current plan'}
            </button>
            {quote.moving && !shortfall && quote.expenses >= 0 &&
              <ForkButton title="Student housing" keep="Stay put" alternative={housingSpec.label}
                run={run} next={()=>applyHousingPlan(run,selectedHousing)}/>}
          </>
        )}
        <VoxelSparkline
          label="10-Yr US Rent Inflation (FRED)"
          points={fred.series.rentInflation.trend}
          latest={rentCpi}
          tone="gold"
        />
      </section>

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
        <SandboxCar
          key={selectedListing?.id ?? 'trail-gt'}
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
  onWallet,
  run,
  fred,
  onOpenBank,
}: {
  onWallet: () => void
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
      {run && <BankDesk run={run} open={onOpenBank} wallet={onWallet}/>}
      {isLocked && (
        <section className="showcase-unlock-card" aria-label="Unlock Fernwood Bank">
          <h3>Locked Banking Slot</h3>
          <p className="showcase-note">Move money between checking and savings at any time. Transfers keep your net worth and game month the same.</p>
          <button
            type="button"
            className="text-button showcase-cta"
            onClick={() => onOpenBank?.()}
          >
            Open Checking &amp; Savings Account
          </button>
        </section>
      )}

      <details className="bank-insights" open={!run}>
        <summary>Cash reserves &amp; buying power</summary>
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

        {!run && <section className="showcase-card" aria-label="Savings transfer planner">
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
        </section>}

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
      </details>
    </>
  )
}

function TreeShowcase({
  run,
  fred,
  onOpenInvestments,
  onContributeInvestments,
}: {
  run: SandboxState | null
  fred: FredDataset
  onOpenInvestments?: (initialContribution?: number) => void
  onContributeInvestments?: (amount: number) => void
}) {
  const [monthly, setMonthly] = useState(75)
  const [years, setYears] = useState<4 | 10 | 30>(10)
  const [contribution, setContribution] = useState<0 | 250>(0)
  const startingBalance = run ? summarizeSandbox(run).investments : accounts.investments
  const { forecast, model } = useMemo(
    () => predictFredCalibratedGrowth({ principal: startingBalance, monthlyContribution: monthly, years, fred, realDollars: true, simulations: 400, seed: 42 }),
    [startingBalance, monthly, years, fred],
  )
  const realAddedCash = forecast.finalBaseline - startingBalance
  const medianRealGain = forecast.finalP50 - forecast.finalBaseline
  const isLocked = Boolean(run && !run.unlockedAssets.tree)
  const canContribute250 = Boolean(run && run.checking >= 250)
  const effectiveContribution = contribution === 250 && canContribute250 ? 250 : 0
  const progression = deriveIslandProgression(run)

  return (
    <>
      {isLocked && (
        <section className="showcase-unlock-card" aria-label="Unlock Growth Oak">
          <div className="showcase-card-head">
            <h3><Lock size={14} aria-hidden="true" /> Locked Investment Slot</h3>
          </div>
          <p className="showcase-note">
            Choose your opening deposit. You can add more from checking later.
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
          {run && <ForkButton title="Investments" keep="Keep cash" alternative="Open account"
            run={run} next={()=>openInvestmentAccount(run,effectiveContribution)}/>}
        </section>
      )}

      <div className="showcase-hero-grid" aria-live="polite">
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

      <OakProjector
        currentBalance={startingBalance}
        currentStage={progression.oakStage}
        projectedP50={forecast.finalP50}
        monthlyContribution={monthly}
        years={years}
        canDeposit={Boolean(run && !isLocked)}
        checking={run?.checking ?? 0}
        onContribute={onContributeInvestments}
      />

      <section className="showcase-card" aria-label="FRED-calibrated growth forecast">
        <div className="showcase-card-head">
          <h3>Roth IRA forecast</h3>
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
            <span>Forecast contribution</span>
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

        <p className="showcase-note">Changing this estimate leaves your checking balance untouched.</p>
        <VoxelFanChart points={forecast.points} baselineLabel="Contributions in today’s dollars" tone="green" />

        <div className="fan-risk-pills">
          <span className="is-good">Beat inflation: <strong>{forecast.probBeatInflation}%</strong> of runs</span>
          <span className="is-warn">Typical max drop: <strong>-{forecast.medianMaxDrawdownPct}%</strong></span>
        </div>

        <div className="showcase-legend">
          <span><i style={{ background: '#52696b' }} />Start {dollars(startingBalance)}</span>
          <span><i style={{ background: '#1d708c' }} />Added {dollars(realAddedCash)}</span>
          <span><i style={{ background: '#367343' }} />Median real change {dollars(medianRealGain)}</span>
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
  fred,
  outfit,
  onOutfit,
  onOpenJournal,
  onOpenBulletin,
  onBuyPersonalBike,
  onJoinResearchLab,
}: {
  run: SandboxState | null
  fred: FredDataset
  outfit: string
  onOutfit: (color: string) => void
  onOpenJournal: (page: Dashboard) => void
  onOpenBulletin?: () => void
  onBuyPersonalBike?: () => void
  onJoinResearchLab?: () => void
}) {
  const xpPct = Math.round((player.earned / player.xpPerLevel) * 100)
  const academic = run ? getAcademicStatus(run.monthsElapsed, run.profile.student) : null
  const studentInfo = run?.profile.student
  const progression = deriveIslandProgression(run)
  const reportCard = run ? buildStudentReportCard(run, fred) : null

  return (
    <>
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

      {academic && (
        <section className="showcase-card" aria-label="Academic status">
          <div className="showcase-card-head">
            <h3>{academic.termLabel}</h3>
            <span className="showcase-pill">{academic.isGraduated ? 'Graduated' : `${academic.monthsRemaining} mo left`}</span>
          </div>
          <Progress value={academic.progressPct} label="Progress toward graduation" tone="violet" />
          <div className="showcase-split-meta">
            <p className="showcase-note" style={{ margin: 0 }}>
              {studentInfo
                ? `${studentInfo.schoolName || SCHOOL_TYPES[studentInfo.schoolType].label} · ${DEGREE_TRACKS[studentInfo.degreeTrack].label}`
                : 'College Sandbox run'}
            </p>
            {reportCard && (
              <span className="diegetic-stamp is-gold">
                {reportCard.overallGrade} · {reportCard.standing}
              </span>
            )}
          </div>
        </section>
      )}
      {run && (
        <section className="showcase-card" aria-label="Campus life and gear">
          <div className="showcase-card-head">
            <h3>Campus life &amp; gear</h3>
            <span className="showcase-pill">Visible on island</span>
          </div>
          <div className="showcase-unlock-options">
            {progression.hasPersonalBike ? (
              <span className="showcase-pill tone-green">Bicycle owned · Parked by residence</span>
            ) : (
              <button
                type="button"
                className="journal-button showcase-mini-btn"
                disabled={run.checking < PERSONAL_BIKE_COST}
                onClick={() => onBuyPersonalBike?.()}
              >
                Buy Personal Bike ({sandboxDollars(PERSONAL_BIKE_COST)})
              </button>
            )}
            {progression.hasResearchLab ? (
              <span className="showcase-pill tone-green">Research Lab active · Equipment on island</span>
            ) : (
              <button
                type="button"
                className="journal-button showcase-mini-btn"
                disabled={Boolean(academic?.isGraduated)}
                onClick={() => onJoinResearchLab?.()}
              >
                Join Research Lab (+{sandboxDollars(RESEARCH_LAB_STIPEND)}/mo)
              </button>
            )}
            {onOpenBulletin && (
              <button
                type="button"
                className="journal-button showcase-mini-btn"
                onClick={onOpenBulletin}
              >
                Open Campus Bulletin Board <ArrowUpRight size={12} aria-hidden="true" />
              </button>
            )}
          </div>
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
  onOpenBulletin,
  onBuyCar,
  onTradeInCar,
  onOpenMarketplace,
  onClearSelectedCarListing,
  onOpenBank,
  onOpenInvestments,
  onContributeInvestments,
  onBuyPersonalBike,
  onJoinResearchLab,
  onApplyHousingPlan,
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
  onOpenBulletin?: () => void
  onBuyCar: (purchase: CarPurchase) => void
  onTradeInCar?: (purchase: CarPurchase) => void
  onOpenMarketplace?: () => void
  onClearSelectedCarListing?: () => void
  onOpenBank?: () => void
  onOpenInvestments?: (initialContribution?: number) => void
  onContributeInvestments?: (amount: number) => void
  onBuyPersonalBike?: () => void
  onJoinResearchLab?: () => void
  onApplyHousingPlan?: (style: HousingStyle) => void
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
  const [task, setTask] = useState<LandmarkId | null>(null)
  const currentHousing = run?.profile.student?.housingStyle ?? 'dorm'
  const [selectedHousing, setSelectedHousing] = useState<HousingStyle>(currentHousing)
  useEffect(() => setSelectedHousing(currentHousing), [asset, currentHousing])
  const scene = asset === 'house' ? 'housing' : asset === 'tree' ? 'investments' : asset === 'player' ? 'studio' : 'car'
  const actionLabel = {house:'Compare rent', car:run?.car && !selectedCarListing ? 'My car' : 'Pricing', tree:locked?'Explore':'Forecast',player:'Outfit',bank:'Bank'}[asset]
  function startTask() {
    setTask(asset)
    const target = toolsAnchor.current?.querySelector<HTMLElement>(
      asset === 'house' ? '.housing-option-grid button' : asset === 'car' ? '.deal-modes button, .car-owned-card button' :
      asset === 'player' ? '[aria-label="Outfit studio"] button' : locked ? '.showcase-unlock-options button' : '[aria-label="Time horizon"] button'
    )
    if (!target) return handleNextStep()
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'center'})
  }

  useEffect(() => {
    setTask(null)
    heading.current?.focus()
    toolsAnchor.current?.closest('.showcase-body')?.scrollTo(0,0)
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
      <div className="showcase-stage-bar" data-place={asset} role="region" aria-label="Asset camera controls">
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
            {asset === 'house' || asset === 'bank'
              ? <span className="landmark-emblem" aria-hidden="true" />
              : <IconTile icon={Icon} tone={tone} />}
            <div>
              <div className="showcase-eyebrow-row">
                <p className="eyebrow">{landmark.category}</p>
                {run && asset !== 'player' && (
                  <span className={'showcase-status-badge ' + (locked ? 'is-locked' : 'is-unlocked')}>
                    {locked ? <Lock size={10} aria-hidden="true" /> : <Unlock size={10} aria-hidden="true" />}
                    {locked ? (asset === 'car' ? 'Locked Vehicle Slot' : 'Locked') : 'Unlocked'}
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
          {asset !== 'bank' && <>
            <LocationScene place={scene} owned={!!run?.car} paint={selectedCarListing?.defaultPaint ?? run?.car?.visual?.paint}
              housing={selectedHousing} outfit={outfit} investments={totals?.investments}
              collapsed={task===asset} actions={[
                {label:actionLabel,onClick:startTask},
                ...(asset==='car' && onOpenMarketplace ? [{label:'Showroom',onClick:onOpenMarketplace}] : []),
              ]}/>
            {task===asset && <button type="button" className="fern-btn" onClick={()=>{
              setTask(null)
              const body=toolsAnchor.current?.closest('.showcase-body')
              body?.scrollTo(0,0)
              body?.querySelector<HTMLButtonElement>('.location-scene button')?.focus()
            }}>Back to scene</button>}
          </>}
          <AssetExplanationPanel
            asset={asset}
            titleOverride={asset === 'car' || asset === 'player' ? currentTitle : undefined}
            locked={locked}
            open={explainOpen}
            onToggle={() => setExplainOpen(open => !open)}
            onNextStep={handleNextStep}
          />

          <div ref={toolsAnchor} className="showcase-tools-section" onChangeCapture={() => {
            if (asset !== 'bank') setTask(asset)
          }}>
            {asset === 'house' && (
              <HouseShowcase
                selectedHousing={selectedHousing}
                setSelectedHousing={setSelectedHousing}
                run={run}
                fred={fred}
                onApplyHousingPlan={onApplyHousingPlan}
              />
            )}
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
            {asset === 'bank' && <BankShowcase onWallet={()=>onOpenJournal('wallet')} run={run} fred={fred} onOpenBank={onOpenBank} />}
            {asset === 'tree' && (
              <TreeShowcase
                run={run}
                fred={fred}
                onOpenInvestments={onOpenInvestments}
                onContributeInvestments={onContributeInvestments}
              />
            )}
            {asset === 'player' && (
              <PlayerShowcase
                run={run}
                fred={fred}
                outfit={outfit}
                onOutfit={onOutfit}
                onOpenJournal={onOpenJournal}
                onOpenBulletin={onOpenBulletin}
                onBuyPersonalBike={onBuyPersonalBike}
                onJoinResearchLab={onJoinResearchLab}
              />
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
