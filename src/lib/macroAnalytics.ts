import type { SandboxState } from '../game/sandbox.ts'
import type { FredDataset } from './fredData.ts'
import { forecastSandboxNetWorth, runMonteCarloForecast } from './monteCarlo.ts'
import type { MonteCarloResult } from './monteCarlo.ts'

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

export type FredMacroModel = {
  expectedNominalReturn: number
  expectedVolatility: number
  expectedInflationPct: number
  hysaYieldPct: number
  mortgageRatePct: number
  autoAprPct: number
}

export function deriveFredMacroModel(fred: FredDataset): FredMacroModel {
  const latestFed = Math.min(10, Math.max(0.5, fred.series.fedFunds.latest))
  const latestCpi = Math.min(10, Math.max(0, fred.series.cpiInflation.latest))
  const medianCpi = Math.min(8, Math.max(1, fred.series.cpiInflation.median))

  // Mean-revert inflation toward empirical US median while weighting current FRED CPI.
  const expectedInflationPct = round2(0.65 * latestCpi + 0.35 * medianCpi)

  // Anchor long-term nominal equity return to mean-reverted risk-free rate + historical equity risk premium.
  const anchoredRiskFree = 0.5 * latestFed + 0.5 * Math.max(1.5, fred.series.fedFunds.median)
  const rawNominal = anchoredRiskFree / 100 + 0.042
  const expectedNominalReturn = Math.min(0.095, Math.max(0.055, Math.round(rawNominal * 1000) / 1000))

  return {
    expectedNominalReturn,
    expectedVolatility: 0.145,
    expectedInflationPct,
    hysaYieldPct: Math.max(0.25, round2(latestFed - 0.5)),
    mortgageRatePct: fred.series.mortgage30.latest,
    autoAprPct: fred.series.auto48.latest,
  }
}

export function deflateForecastToReal(forecast: MonteCarloResult, annualInflationPct: number): MonteCarloResult {
  const rate = Math.max(0, annualInflationPct) / 100
  if (rate === 0) return forecast

  const points = forecast.points.map(pt => {
    const factor = pt.year > 0 ? (1 + rate) ** pt.year : 1
    return {
      ...pt,
      p10: Math.round(pt.p10 / factor),
      p25: Math.round(pt.p25 / factor),
      p50: Math.round(pt.p50 / factor),
      p75: Math.round(pt.p75 / factor),
      p90: Math.round(pt.p90 / factor),
      baseline: Math.round(pt.baseline / factor),
    }
  })

  const finalPt = points[points.length - 1]
  return {
    ...forecast,
    points,
    finalP10: finalPt.p10,
    finalP50: finalPt.p50,
    finalP90: finalPt.p90,
    finalBaseline: finalPt.baseline,
  }
}

export function predictFredCalibratedGrowth({
  principal,
  monthlyContribution,
  years,
  fred,
  realDollars = true,
  simulations = 400,
  seed = 42,
}: {
  principal: number
  monthlyContribution: number
  years: number
  fred: FredDataset
  realDollars?: boolean
  simulations?: number
  seed?: number
}): { forecast: MonteCarloResult; model: FredMacroModel } {
  const model = deriveFredMacroModel(fred)
  const nominal = runMonteCarloForecast({
    principal,
    monthlyContribution,
    years,
    simulations,
    seed,
    customReturn: {
      meanAnnual: model.expectedNominalReturn,
      volatilityAnnual: model.expectedVolatility,
      label: 'FRED Calibrated',
      description: `Calibrated with FRED Fed Funds (${fred.series.fedFunds.latest.toFixed(1)}%) & CPI (${model.expectedInflationPct.toFixed(1)}%)`,
    },
    annualInflationPct: model.expectedInflationPct,
  })

  const forecast = realDollars ? deflateForecastToReal(nominal, model.expectedInflationPct) : nominal
  if (realDollars) {
    // Show the purchasing power contributed on each deposit date.
    forecast.points = forecast.points.map(point => ({
      ...point,
      baseline: Math.round(nominal.inflationHurdles[point.year] / (1 + model.expectedInflationPct / 100) ** point.year),
    }))
    forecast.finalBaseline = forecast.points[forecast.points.length - 1].baseline
  }
  return {
    forecast,
    model,
  }
}

export function predictSandboxOutlook(
  run: SandboxState,
  fred: FredDataset,
  years = 5,
  simulations = 300,
  seed = 108,
) {
  const model = deriveFredMacroModel(fred)
  const nominal = forecastSandboxNetWorth(run, years, 'balanced', simulations, seed, {
    meanAnnual: model.expectedNominalReturn,
    volatilityAnnual: model.expectedVolatility,
    label: 'FRED Calibrated',
    description: `Calibrated with FRED market & inflation conditions as of ${fred.asOf}`,
  }, model.expectedInflationPct)
  const realForecast = deflateForecastToReal(nominal, model.expectedInflationPct)
  return {
    ...nominal,
    realPoints: realForecast.points,
    realFinalP10: realForecast.finalP10,
    realFinalP50: realForecast.finalP50,
    realFinalP90: realForecast.finalP90,
    model,
  }
}

export function rankSavingsRate(savingsRatePct: number, fred: FredDataset) {
  const samples = fred.savingRateSamples
  const usMedian = fred.series.personalSavingRate.median
  const mean = fred.series.personalSavingRate.mean
  const std = Math.max(0.1, fred.series.personalSavingRate.std)

  if (samples.length === 0) {
    return { percentile: 50, zScore: 0, usMedian, tier: 'Near US typical' as const }
  }

  let belowOrEqual = 0
  for (const s of samples) {
    if (s <= savingsRatePct) belowOrEqual++
  }

  const percentile = Math.round((belowOrEqual / samples.length) * 100)
  const zScore = round2((savingsRatePct - mean) / std)
  const tier = percentile >= 85
    ? 'Top-decile saver'
    : percentile >= 60
      ? 'Above US typical'
      : percentile >= 35
        ? 'Near US typical'
        : 'Below US typical'

  return { percentile, zScore, usMedian, tier }
}

export function compareAutoAprToFred(apr: number, fred: FredDataset) {
  const currentAvg = fred.series.auto48.latest
  const diffFromCurrent = round2(apr - currentAvg)
  const samples = fred.autoAprSamples

  let belowOrEqual = 0
  for (const s of samples) {
    if (s <= apr) belowOrEqual++
  }
  const percentile = samples.length > 0 ? Math.round((belowOrEqual / samples.length) * 100) : 50

  let summary = `Matches current US FRED avg (${currentAvg.toFixed(2)}%)`
  if (diffFromCurrent <= -0.15) {
    summary = `${Math.abs(diffFromCurrent).toFixed(2)}% below current US FRED avg (${currentAvg.toFixed(2)}%)`
  } else if (diffFromCurrent >= 0.15) {
    summary = `${diffFromCurrent.toFixed(2)}% above current US FRED avg (${currentAvg.toFixed(2)}%)`
  }

  return { currentAvg, diffFromCurrent, percentile, summary }
}

export function predictRealCashPower(amount: number, fred: FredDataset, years = 5) {
  const model = deriveFredMacroModel(fred)
  const safeAmount = Math.max(0, amount)
  const infFactor = (1 + model.expectedInflationPct / 100) ** years
  const checkingNominal = safeAmount * (1 + 0.001) ** years
  const hysaNominal = safeAmount * (1 + model.hysaYieldPct / 100) ** years

  const checkingReal = Math.round(checkingNominal / infFactor)
  const hysaReal = Math.round(hysaNominal / infFactor)
  const checkingLoss = Math.max(0, Math.round(safeAmount - checkingReal))
  const hysaAdvantage = Math.max(0, hysaReal - checkingReal)

  return {
    checkingReal,
    hysaReal,
    checkingLoss,
    hysaAdvantage,
    hysaYieldPct: model.hysaYieldPct,
    inflationPct: model.expectedInflationPct,
  }
}
