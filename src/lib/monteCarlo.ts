import { advanceSandboxMonth, summarizeSandbox } from '../game/sandbox.ts'
import type { SandboxState } from '../game/sandbox.ts'

export type MarketRegimeId = 'balanced' | 'conservative' | 'growth' | 'stress'

export type MarketRegime = {
  id: MarketRegimeId
  label: string
  shortLabel: string
  meanAnnual: number
  volatilityAnnual: number
  shockYear1?: number
  description: string
}

export const MARKET_REGIMES: Record<MarketRegimeId, MarketRegime> = {
  balanced: {
    id: 'balanced',
    label: 'Balanced Index',
    shortLabel: 'Balanced',
    meanAnnual: 0.07,
    volatilityAnnual: 0.14,
    description: 'Broad market mix · moderate swings',
  },
  conservative: {
    id: 'conservative',
    label: 'Steady Bonds',
    shortLabel: 'Steady',
    meanAnnual: 0.04,
    volatilityAnnual: 0.06,
    description: 'Lower upside · calmer range',
  },
  growth: {
    id: 'growth',
    label: 'High-Growth Equity',
    shortLabel: 'Growth',
    meanAnnual: 0.095,
    volatilityAnnual: 0.21,
    description: 'Higher long-term upside · wider drops',
  },
  stress: {
    id: 'stress',
    label: 'Crash Start',
    shortLabel: 'Crash Start',
    meanAnnual: 0.07,
    volatilityAnnual: 0.16,
    shockYear1: -0.32,
    description: 'Year-1 market drop · tests resilience',
  },
}

export const MARKET_REGIME_ORDER: readonly MarketRegimeId[] = ['balanced', 'conservative', 'growth', 'stress']

export type ForecastPoint = {
  year: number
  label: string
  p10: number
  p25: number
  p50: number
  p75: number
  p90: number
  baseline: number
}

export type MonteCarloResult = {
  regime: MarketRegime
  years: number
  simulations: number
  points: ForecastPoint[]
  finalP10: number
  finalP50: number
  finalP90: number
  finalBaseline: number
  probBeatBaseline: number
  probBeatInflation: number
  medianMaxDrawdownPct: number
}

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function nextStandardNormal(rand: () => number): number {
  const u1 = Math.max(1e-12, rand())
  const u2 = rand()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  if (sorted.length === 1) return sorted[0]
  const index = (sorted.length - 1) * Math.min(1, Math.max(0, p))
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  if (lower === upper) return sorted[lower]
  const weight = index - lower
  return sorted[lower] * (1 - weight) + sorted[upper] * weight
}

export function runMonteCarloForecast({
  principal,
  monthlyContribution,
  years,
  regime = 'balanced',
  simulations = 400,
  seed = 42,
  customReturn,
  annualInflationPct = 0,
}: {
  principal: number
  monthlyContribution: number
  years: number
  regime?: MarketRegimeId
  simulations?: number
  seed?: number
  customReturn?: {
    meanAnnual: number
    volatilityAnnual: number
    label?: string
    description?: string
  }
  annualInflationPct?: number
}): MonteCarloResult & { inflationHurdles: number[] } {
  const baseSpec = MARKET_REGIMES[regime]
  const spec: MarketRegime = customReturn
    ? {
        ...baseSpec,
        label: customReturn.label ?? baseSpec.label,
        description: customReturn.description ?? baseSpec.description,
        meanAnnual: customReturn.meanAnnual,
        volatilityAnnual: customReturn.volatilityAnnual,
        shockYear1: undefined,
      }
    : baseSpec
  const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0)
  const safeMonthly = Math.max(0, Number.isFinite(monthlyContribution) ? monthlyContribution : 0)
  const safeYears = Math.max(0, Math.round(Number.isFinite(years) ? years : 0))
  const simCount = Math.max(10, Math.round(Number.isFinite(simulations) ? simulations : 400))

  const rand = mulberry32(seed)
  const sigma = spec.volatilityAnnual
  const normalDrift = (spec.meanAnnual - 0.5 * sigma * sigma) / 12
  const shockDrift = spec.shockYear1 !== undefined
    ? (Math.log(Math.max(0.05, 1 + spec.shockYear1)) - 0.5 * sigma * sigma) / 12
    : normalDrift
  const monthlyVol = sigma / Math.sqrt(12)
  const safeInflation = Math.max(0, Number.isFinite(annualInflationPct) ? annualInflationPct : 0) / 100
  const monthlyInflation = (1 + safeInflation) ** (1 / 12)

  const buckets: number[][] = Array.from({ length: safeYears + 1 }, () => new Array<number>(simCount))
  const drawdowns = new Array<number>(simCount)
  const totalMonths = safeYears * 12
  // Contributions arrive at month-end. All paths share the same hurdle.
  let inflationBenchmark = safePrincipal
  const hurdles = [safePrincipal]
  for (let month = 1; month <= totalMonths; month++) {
    inflationBenchmark = inflationBenchmark * monthlyInflation + safeMonthly
    if (month % 12 === 0) hurdles.push(inflationBenchmark)
  }

  for (let s = 0; s < simCount; s++) {
    let balance = safePrincipal
    let peak = safePrincipal
    let maxDd = 0
    buckets[0][s] = balance

    for (let m = 1; m <= totalMonths; m++) {
      const drift = spec.shockYear1 !== undefined && m <= 12 ? shockDrift : normalDrift
      const z = nextStandardNormal(rand)
      balance = Math.max(0, balance * Math.exp(drift + monthlyVol * z) + safeMonthly)
      if (balance > peak) peak = balance
      if (peak > 0) {
        const dd = (peak - balance) / peak
        if (dd > maxDd) maxDd = dd
      }
      if (m % 12 === 0) {
        buckets[m / 12][s] = balance
      }
    }

    drawdowns[s] = maxDd
  }

  const points: ForecastPoint[] = []
  for (let y = 0; y <= safeYears; y++) {
    const sorted = [...buckets[y]].sort((a, b) => a - b)
    points.push({
      year: y,
      label: y === 0 ? 'Now' : `Yr ${y}`,
      p10: Math.round(percentile(sorted, 0.1)),
      p25: Math.round(percentile(sorted, 0.25)),
      p50: Math.round(percentile(sorted, 0.5)),
      p75: Math.round(percentile(sorted, 0.75)),
      p90: Math.round(percentile(sorted, 0.9)),
      baseline: Math.round(safePrincipal + safeMonthly * y * 12),
    })
  }

  const finalBucket = buckets[safeYears]
  const finalBaseline = points[safeYears].baseline
  let beatCount = 0
  let beatInflationCount = 0
  if (safeYears > 0) {
    for (let s = 0; s < simCount; s++) {
      if (finalBucket[s] > finalBaseline) beatCount++
      if (finalBucket[s] > inflationBenchmark) beatInflationCount++
    }
  }

  drawdowns.sort((a, b) => a - b)
  const finalPoint = points[safeYears]

  return {
    inflationHurdles: hurdles,
    regime: spec,
    years: safeYears,
    simulations: simCount,
    points,
    finalP10: finalPoint.p10,
    finalP50: finalPoint.p50,
    finalP90: finalPoint.p90,
    finalBaseline,
    probBeatBaseline: safeYears > 0 ? Math.round((beatCount / simCount) * 100) : 0,
    probBeatInflation: safeYears > 0 ? Math.round((beatInflationCount / simCount) * 100) : 0,
    medianMaxDrawdownPct: Math.round(percentile(drawdowns, 0.5) * 100),
  }
}

export function forecastSandboxNetWorth(
  run: SandboxState,
  years = 5,
  regime: MarketRegimeId = 'balanced',
  simulations = 300,
  seed = 108,
  customReturn?: {
    meanAnnual: number
    volatilityAnnual: number
    label?: string
    description?: string
  },
  annualInflationPct = 0,
): MonteCarloResult & {
  projectedDebtFreeMonth: number | null
  endsInShortfall: boolean
} {
  const safeYears = Math.max(0, Math.round(years))
  const totalMonths = safeYears * 12
  const nonInvNetWorth = new Array<number>(safeYears + 1)

  let simState = run
  const startTotals = summarizeSandbox(simState)
  nonInvNetWorth[0] = startTotals.netWorth - startTotals.investments

  let projectedDebtFreeMonth: number | null = null
  const startedWithCarDebt = (run.car?.balance ?? 0) > 0

  for (let m = 1; m <= totalMonths; m++) {
    const hadCarDebt = (simState.car?.balance ?? 0) > 0
    simState = advanceSandboxMonth(simState)
    if (startedWithCarDebt && hadCarDebt && (simState.car?.balance ?? 0) === 0 && projectedDebtFreeMonth === null) {
      projectedDebtFreeMonth = m
    }
    if (m % 12 === 0) {
      const totals = summarizeSandbox(simState)
      nonInvNetWorth[m / 12] = totals.netWorth - totals.investments
    }
  }

  const endTotals = summarizeSandbox(simState)
  const endsInShortfall = endTotals.checking < 0
  const invForecast = runMonteCarloForecast({
    principal: run.profile.investments,
    monthlyContribution: 0,
    years: safeYears,
    regime,
    simulations,
    seed,
    customReturn,
    annualInflationPct,
  })

  const points: ForecastPoint[] = invForecast.points.map((pt, y) => {
    const baseNonInv = nonInvNetWorth[y]
    return {
      year: y,
      label: y === 0 ? 'Now' : `Yr +${y}`,
      p10: Math.round(baseNonInv + pt.p10),
      p25: Math.round(baseNonInv + pt.p25),
      p50: Math.round(baseNonInv + pt.p50),
      p75: Math.round(baseNonInv + pt.p75),
      p90: Math.round(baseNonInv + pt.p90),
      baseline: Math.round(baseNonInv + run.profile.investments),
    }
  })

  const finalPoint = points[safeYears]
  return {
    regime: invForecast.regime,
    years: safeYears,
    simulations: invForecast.simulations,
    points,
    finalP10: finalPoint.p10,
    finalP50: finalPoint.p50,
    finalP90: finalPoint.p90,
    finalBaseline: finalPoint.baseline,
    probBeatBaseline: run.profile.investments > 0 ? invForecast.probBeatBaseline : 0,
    probBeatInflation: run.profile.investments > 0 ? invForecast.probBeatInflation : 0,
    medianMaxDrawdownPct: run.profile.investments > 0 ? invForecast.medianMaxDrawdownPct : 0,
    projectedDebtFreeMonth,
    endsInShortfall,
  }
}
