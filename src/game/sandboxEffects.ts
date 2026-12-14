import { sandboxDollars } from '../lib/finance.ts'
import type { LandmarkId, UnlockableAssetId } from '../types/world.ts'
import type { EffectTone, SandboxBanner, WorldEffect } from '../types/worldEffects.ts'
import { summarizeSandbox } from './sandbox.ts'
import type { CarPurchase, SandboxProfile, SandboxState, SandboxTotals } from './sandbox.ts'

export type CashFlowBreakdown = {
  carMonthlyTotal: number
  livingAmount: number
  surplusAmount: number
  shortfallAmount: number
  livingPct: number
  carPct: number
  surplusPct: number
}

const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100
const clampPct = (pct: number) => (Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0)

export function getCashFlowBreakdown(totals: SandboxTotals, profile: SandboxProfile): CashFlowBreakdown {
  const carMonthlyTotal = totals.carMonthlyTotal
  const livingAmount = Math.max(0, cents(totals.expenses - carMonthlyTotal))
  const surplusAmount = Math.max(0, totals.cashFlow)
  const shortfallAmount = Math.max(0, -totals.cashFlow)
  const scale = Math.max(totals.income, totals.expenses)

  if (scale <= 0) {
    return {
      carMonthlyTotal,
      livingAmount,
      surplusAmount,
      shortfallAmount,
      livingPct: 0,
      carPct: 0,
      surplusPct: 0,
    }
  }

  return {
    carMonthlyTotal,
    livingAmount,
    surplusAmount,
    shortfallAmount,
    livingPct: clampPct((livingAmount / scale) * 100),
    carPct: clampPct((carMonthlyTotal / scale) * 100),
    surplusPct: totals.cashFlow > 0 ? clampPct((surplusAmount / scale) * 100) : 0,
  }
}

export function signedMoney(amount: number) {
  const rounded = cents(amount)
  return `${rounded < 0 ? '-' : '+'}${sandboxDollars(Math.abs(rounded))}`
}

export function createMonthEffects(previous: SandboxState, next: SandboxState, now: number): {
  effects: WorldEffect[]
  banner: SandboxBanner | null
} {
  const month = next.lastMonth
  if (!month) return { effects: [], banner: null }

  const prevTotals = summarizeSandbox(previous)
  const nextTotals = summarizeSandbox(next)
  const record = next.history.at(-1)
  const effects: WorldEffect[] = []

  const push = (landmark: LandmarkId, text: string, detail: string | undefined, tone: EffectTone) => {
    effects.push({
      id: `month-${next.monthsElapsed}-${landmark}-${now}`,
      landmark,
      text,
      detail,
      tone,
      delayMs: effects.length * 240,
      createdAt: now,
    })
  }

  if (month.income > 0) {
    push('bank', signedMoney(month.income), 'Income', 'positive')
  }

  const otherExpenses = cents(month.expenses - month.carPayment - month.carCosts)
  if (otherExpenses > 0) {
    push('house', signedMoney(-otherExpenses), month.eventPayment ? 'Living + plans' : 'Living', 'negative')
  }

  if (record?.carPaidOff) {
    push('car', 'Loan paid off!', 'Debt-free ride', 'milestone')
  } else if (month.carPayment + month.carCosts > 0) {
    push(
      'car',
      signedMoney(-(month.carPayment + month.carCosts)),
      month.carPayment > 0 ? 'Loan + upkeep' : 'Car upkeep',
      'negative',
    )
  }

  const netChange = cents(next.checking - previous.checking)
  if (record?.graduated) {
    push('player', 'Graduated!', 'Post-grad ready', 'milestone')
  } else if (nextTotals.age > prevTotals.age) {
    push('player', `Age ${nextTotals.age}!`, netChange >= 0 ? signedMoney(netChange) : 'Shortfall', 'milestone')
  } else if (next.checking < 0) {
    push('player', signedMoney(netChange), 'Cash shortfall', 'negative')
  } else if (netChange !== 0) {
    push('player', signedMoney(netChange), netChange > 0 ? 'Saved' : 'Net dip', netChange > 0 ? 'positive' : 'negative')
  }

  let banner: SandboxBanner | null = null
  if (record?.graduated) {
    banner = {
      id: `month-${next.monthsElapsed}-grad-${now}`,
      text: 'Milestone: You graduated! Launch your first post-grad job in Simulate or Field Journal.',
      tone: 'milestone',
    }
  } else if (record?.carPaidOff) {
    banner = { id: `month-${next.monthsElapsed}-paid-${now}`, text: 'Milestone: Car loan paid off!', tone: 'milestone' }
  } else if (nextTotals.age > prevTotals.age) {
    banner = { id: `month-${next.monthsElapsed}-age-${now}`, text: `Happy birthday! You turned ${nextTotals.age}.`, tone: 'milestone' }
  } else if (next.checking < 0) {
    banner = {
      id: `month-${next.monthsElapsed}-shortfall-${now}`,
      text: `Cash shortfall of ${sandboxDollars(-next.checking)} in checking.`,
      tone: 'negative',
    }
  }

  return { effects, banner }
}

export function createCarPurchaseEffects(
  previous: SandboxState,
  next: SandboxState,
  purchase: CarPurchase,
  now: number,
): { effects: WorldEffect[]; banner: SandboxBanner } {
  const cashDelta = cents(next.checking - previous.checking)
  const isTradeIn = previous.car !== null
  const carName = next.car?.name ?? purchase.name?.trim() ?? 'Trail GT'
  const effects: WorldEffect[] = []

  if (cashDelta !== 0) {
    effects.push({
      id: `car-buy-bank-${now}`,
      landmark: 'bank',
      text: signedMoney(cashDelta),
      detail: isTradeIn
        ? cashDelta > 0 ? 'Trade-in credit' : 'Trade-in cash due'
        : 'Down payment',
      tone: cashDelta > 0 ? 'positive' : 'negative',
      delayMs: 0,
      createdAt: now,
    })
  }

  const financed = (next.car?.balance ?? 0) > 0
  effects.push({
    id: `car-buy-car-${now}`,
    landmark: 'car',
    text: isTradeIn ? `${carName} parked!` : `${carName} owned!`,
    detail: isTradeIn
      ? (financed ? 'Traded in · Financed' : 'Traded in · Paid cash')
      : (financed ? 'Financed' : 'Paid in cash'),
    tone: 'milestone',
    delayMs: cashDelta !== 0 ? 220 : 0,
    createdAt: now,
  })

  const banner: SandboxBanner = {
    id: `car-${now}`,
    text: isTradeIn
      ? financed
        ? `Traded in for ${carName} — ${sandboxDollars(next.car!.monthlyPayment)}/mo loan + upkeep.`
        : `Traded in for ${carName} — owned outright!`
      : financed
        ? `${carName} financed — ${sandboxDollars(next.car!.monthlyPayment)}/mo loan + upkeep.`
        : `${carName} bought outright with cash!`,
    tone: 'milestone',
  }

  return { effects, banner }
}

const ASSET_UNLOCK_COPY: Record<
  Exclude<UnlockableAssetId, 'car'>,
  { text: string; detail: string; bannerText: string }
> = {
  bank: {
    text: 'Bank unlocked!',
    detail: 'Checking & savings',
    bannerText: 'Fernwood Bank unlocked — checking and savings are now active.',
  },
  tree: {
    text: 'Investments open!',
    detail: 'Growth Oak',
    bannerText: 'Growth Oak unlocked — your investment account is now active.',
  },
  house: {
    text: 'Housing unlocked!',
    detail: 'Cedar Cottage',
    bannerText: 'Cedar Cottage unlocked! You can change housing plans here anytime.',
  },
}

export function createAssetUnlockEffects(
  asset: Exclude<UnlockableAssetId, 'car'>,
  now: number,
): { effects: WorldEffect[]; banner: SandboxBanner } {
  const copy = ASSET_UNLOCK_COPY[asset]
  const effects: WorldEffect[] = [
    {
      id: `unlock-${asset}-${now}`,
      landmark: asset,
      text: copy.text,
      detail: copy.detail,
      tone: 'milestone',
      delayMs: 0,
      createdAt: now,
    },
  ]
  const banner: SandboxBanner = {
    id: `unlock-${asset}-banner-${now}`,
    text: copy.bannerText,
    tone: 'milestone',
  }
  return { effects, banner }
}

export function createPostGradLaunchEffects(
  next: SandboxState,
  now: number,
): { effects: WorldEffect[]; banner: SandboxBanner } {
  const effects: WorldEffect[] = [
    {
      id: `postgrad-launch-${now}`,
      landmark: 'player',
      text: 'First Job!',
      detail: `${signedMoney(next.profile.income)}/mo`,
      tone: 'milestone',
      delayMs: 0,
      createdAt: now,
    },
  ]
  const banner: SandboxBanner = {
    id: `postgrad-banner-${now}`,
    text: `Post-grad career launched at ${sandboxDollars(next.profile.income)}/mo!`,
    tone: 'milestone',
  }
  return { effects, banner }
}

export function createInvestmentContributionEffects(
  amount: number,
  stageLabel: string,
  promoted: boolean,
  now: number,
): { effects: WorldEffect[]; banner: SandboxBanner } {
  return {
    effects: [
      {
        id: `invest-contrib-${now}`,
        landmark: 'tree',
        text: `+${sandboxDollars(amount)}`,
        detail: promoted ? `${stageLabel}!` : 'Growth Oak',
        tone: promoted ? 'milestone' : 'positive',
        delayMs: 0,
        createdAt: now,
      },
    ],
    banner: {
      id: `invest-banner-${now}`,
      text: promoted
        ? `Growth Oak evolved into ${stageLabel}!`
        : `Invested ${sandboxDollars(amount)} into Growth Oak.`,
      tone: promoted ? 'milestone' : 'positive',
    },
  }
}

export function createPersonalBikeEffects(
  cost: number,
  now: number,
): { effects: WorldEffect[]; banner: SandboxBanner } {
  return {
    effects: [
      {
        id: `bike-buy-${now}`,
        landmark: 'house',
        text: `-${sandboxDollars(cost)}`,
        detail: 'Campus Bike parked',
        tone: 'milestone',
        delayMs: 0,
        createdAt: now,
      },
    ],
    banner: {
      id: `bike-banner-${now}`,
      text: `Personal bicycle purchased (${sandboxDollars(cost)}) and parked by your residence!`,
      tone: 'milestone',
    },
  }
}

export function createResearchLabEffects(
  stipend: number,
  now: number,
): { effects: WorldEffect[]; banner: SandboxBanner } {
  return {
    effects: [
      {
        id: `lab-join-${now}`,
        landmark: 'player',
        text: `+${sandboxDollars(stipend)}/mo`,
        detail: 'Research Lab active',
        tone: 'milestone',
        delayMs: 0,
        createdAt: now,
      },
    ],
    banner: {
      id: `lab-banner-${now}`,
      text: `Joined the campus research lab (+${sandboxDollars(stipend)}/mo)! Lab gear added to Fernwood Island.`,
      tone: 'milestone',
    },
  }
}
