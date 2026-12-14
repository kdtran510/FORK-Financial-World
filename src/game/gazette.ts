import type { FredDataset } from '../lib/fredData.ts'
import { rankSavingsRate } from '../lib/macroAnalytics.ts'
import { sandboxDollars } from '../lib/finance.ts'
import { getSeasonForMonth, SEASONS, type SeasonId } from '../rendering/seasons.ts'
import type { SandboxBanner } from '../types/worldEffects.ts'
import { getAcademicStatus, getPlayerDisplayName, getPostGradOffer } from './collegeTimeline.ts'
import { getEventDefinition } from './events.ts'
import { OAK_STAGE_META, deriveIslandProgression } from './islandProgression.ts'
import { summarizeSandbox, type SandboxState } from './sandbox.ts'

export const ACADEMIC_MONTH_NAMES = [
  'September', 'October', 'November', 'December',
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
] as const

export const ACADEMIC_MONTH_SHORT = [
  'SEP', 'OCT', 'NOV', 'DEC',
  'JAN', 'FEB', 'MAR', 'APR',
  'MAY', 'JUN', 'JUL', 'AUG',
] as const

export type CalendarDateInfo = {
  monthName: string
  monthShort: string
  nextMonthShort: string
  nextMonthName: string
  academicYear: number
  issueNumber: number
  season: SeasonId
  seasonLabel: 'Autumn' | 'Winter' | 'Spring' | 'Summer'
}

export function getCalendarDate(monthsElapsed: number): CalendarDateInfo {
  const safe = Number.isFinite(monthsElapsed) ? Math.max(0, Math.floor(monthsElapsed)) : 0
  const idx = safe % 12
  const nextIdx = (safe + 1) % 12
  const season = getSeasonForMonth(safe)

  return {
    monthName: ACADEMIC_MONTH_NAMES[idx],
    monthShort: ACADEMIC_MONTH_SHORT[idx],
    nextMonthShort: ACADEMIC_MONTH_SHORT[nextIdx],
    nextMonthName: ACADEMIC_MONTH_NAMES[nextIdx],
    academicYear: Math.floor(safe / 12) + 1,
    issueNumber: safe + 1,
    season,
    seasonLabel: SEASONS[season].label,
  }
}

export type GazetteActionTarget = 'events' | 'car' | 'tree' | 'bank' | 'bulletin'

export type GazetteBrief = {
  id: string
  title: string
  detail: string
  action?: GazetteActionTarget
  actionLabel?: string
}

export type GazetteEconomyRow = {
  label: string
  value: string
  note?: string
}

export type GazetteEdition = {
  masthead: string
  volLabel: string
  dateLabel: string
  season: SeasonId
  leadHeadline: string
  leadDeck: string
  leadTone: 'positive' | 'negative' | 'milestone' | 'neutral'
  economyColumn: GazetteEconomyRow[]
  asOf: string
  briefs: GazetteBrief[]
}

function signedDollars(amount: number): string {
  const rounded = Math.round(amount)
  return `${rounded < 0 ? '-' : '+'}${sandboxDollars(Math.abs(rounded))}`
}

export function buildGazetteEdition(
  run: SandboxState,
  fred: FredDataset,
  banner: SandboxBanner | null,
): GazetteEdition {
  const calendar = getCalendarDate(run.monthsElapsed)
  const academic = getAcademicStatus(run.monthsElapsed, run.profile.student)
  const totals = summarizeSandbox(run)
  const lastRecord = run.history.at(-1)
  const playerName = getPlayerDisplayName(run.profile.student)
  const progression = deriveIslandProgression(run)
  const pendingCount = run.events.pending.length
  const savingsRatePct = totals.income > 0 ? (totals.cashFlow / totals.income) * 100 : 0
  const savingsStanding = rankSavingsRate(savingsRatePct, fred)

  let leadHeadline = `${playerName} settles into ${academic.termLabel}`
  let leadDeck = `Checking sits at ${sandboxDollars(totals.checking)} with ${signedDollars(totals.cashFlow)}/mo monthly cash flow and ${sandboxDollars(totals.netWorth)} net worth.`
  let leadTone: GazetteEdition['leadTone'] = 'neutral'

  if (lastRecord?.graduated) {
    leadHeadline = `${playerName} crosses Fernwood stage at graduation!`
    leadDeck = `Graduating with ${sandboxDollars(totals.netWorth)} net worth and ${sandboxDollars(totals.debt)} total debt.`
    leadTone = 'milestone'
  } else if (lastRecord?.carPaidOff) {
    leadHeadline = `Auto note burned: ${run.car?.name ?? 'Vehicle'} paid in full!`
    leadDeck = `Freed from monthly loan payments, boosting cash flow as checking reaches ${sandboxDollars(totals.checking)}.`
    leadTone = 'milestone'
  } else if (totals.checking < 0) {
    leadHeadline = `Cash crunch hits checking: ${sandboxDollars(totals.checking)}`
    leadDeck = `Expenses outpaced checking reserves this cycle. Visit Fernwood Bank or trim monthly upkeep before the next calendar tear.`
    leadTone = 'negative'
  } else if (banner) {
    leadHeadline = banner.text
    leadDeck = `Monthly ledger updated: ${signedDollars(totals.cashFlow)}/mo cash flow · Net worth ${sandboxDollars(totals.netWorth)}.`
    leadTone = banner.tone
  } else if (pendingCount > 0) {
    const topEvent = getEventDefinition(run.events.pending[0].eventId)
    leadHeadline = `${topEvent?.title ?? 'Island dispatch'} awaits response`
    leadDeck = `${pendingCount} campus ${pendingCount === 1 ? 'dispatch needs' : 'dispatches need'} a choice before the next month settles.`
    leadTone = 'milestone'
  } else if (run.monthsElapsed > 0) {
    leadHeadline = `Fernwood wraps ${calendar.monthName} on ${totals.cashFlow >= 0 ? 'steady surplus' : 'tight margins'}`
    leadDeck = `Net worth stands at ${sandboxDollars(totals.netWorth)} across checking (${sandboxDollars(totals.checking)}), savings (${sandboxDollars(totals.savings)}), and Growth Oak (${sandboxDollars(totals.investments)}).`
    leadTone = totals.cashFlow >= 0 ? 'positive' : 'negative'
  }

  const economyColumn: GazetteEconomyRow[] = [
    { label: 'Fed Funds Rate', value: `${fred.series.fedFunds.latest.toFixed(2)}%`, note: 'FRED' },
    { label: '48-Mo Auto APR', value: `${fred.series.auto48.latest.toFixed(2)}%`, note: 'National avg' },
    { label: 'Rent CPI (YoY)', value: `${fred.series.rentInflation.latest.toFixed(1)}%`, note: 'Housing trend' },
    {
      label: 'Your Savings Rate',
      value: `${Math.round(savingsRatePct)}%`,
      note: `${savingsStanding.percentile}th %ile vs US`,
    },
  ]

  const briefs: GazetteBrief[] = []

  if (pendingCount > 0) {
    const first = getEventDefinition(run.events.pending[0].eventId)
    briefs.push({
      id: 'pending-dispatch',
      title: `${pendingCount} Unanswered Dispatch${pendingCount > 1 ? 'es' : ''}`,
      detail: `${first?.title ?? 'Life event'} is pinned at the ${first?.landmark ?? 'campus'} kiosk.`,
      action: 'events',
      actionLabel: 'Open event',
    })
  }

  if (academic.isGraduated && !run.postGradStarted) {
    const offer = getPostGradOffer(run.profile.student)
    briefs.push({
      id: 'grad-offer',
      title: 'Post-Grad Career Offer Ready',
      detail: `${offer.degreeLabel} placement opens at ${sandboxDollars(offer.income)}/mo on the Bulletin Board.`,
      action: 'bulletin',
      actionLabel: 'View bulletin',
    })
  } else if (!progression.hasResearchLab && !academic.isGraduated) {
    briefs.push({
      id: 'lab-posting',
      title: 'Campus Lab Seeking Assistant',
      detail: 'Earn an extra +$120/mo student stipend while unlocking lab equipment on the island.',
      action: 'bulletin',
      actionLabel: 'Campus board',
    })
  }

  if (!run.unlockedAssets.tree) {
    briefs.push({
      id: 'unlock-tree',
      title: 'Growth Oak Plot Unplanted',
      detail: 'Visit the south lawn to open a long-term Roth/investment sapling.',
      action: 'tree',
      actionLabel: 'Visit Growth Oak',
    })
  } else {
    const oakMeta = OAK_STAGE_META[progression.oakStage]
    briefs.push({
      id: 'oak-growth',
      title: `Growth Oak: ${oakMeta.label}`,
      detail: oakMeta.nextAt
        ? `At ${sandboxDollars(totals.investments)} — reaches next canopy milestone at ${sandboxDollars(oakMeta.nextAt)}.`
        : 'Canopy flourishing with lanterns and butterflies.',
      action: 'tree',
      actionLabel: 'Inspect Oak',
    })
  }

  if (!run.car && briefs.length < 3) {
    briefs.push({
      id: 'auto-lot',
      title: 'Fernwood Auto Lot Open',
      detail: `Inspect the car slot or walk the showroom to compare Cash vs. ${fred.series.auto48.latest.toFixed(1)}% financing.`,
      action: 'car',
      actionLabel: 'Inspect Car',
    })
  } else if (!run.unlockedAssets.bank && briefs.length < 3) {
    briefs.push({
      id: 'bank-open',
      title: 'Fernwood Bank Vaults',
      detail: 'Open checking & savings to separate emergency cash from spending money.',
      action: 'bank',
      actionLabel: 'Visit Bank',
    })
  }

  return {
    masthead: 'The Fernwood Gazette',
    volLabel: `Vol. ${calendar.academicYear} · Issue ${calendar.issueNumber}`,
    dateLabel: `${calendar.monthName} · ${academic.termLabel}`,
    season: calendar.season,
    leadHeadline,
    leadDeck,
    leadTone,
    economyColumn,
    asOf: fred.asOf,
    briefs: briefs.slice(0, 3),
  }
}
