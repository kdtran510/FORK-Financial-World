import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultFredDataset } from '../src/data/fredBenchmarks.ts'
import { startSandbox } from '../src/game/sandbox.ts'
import {
  buildFredDatasetFromCsvs,
  computeYoYInflation,
  parseFredCsv,
  resampleToMonthly,
} from '../src/lib/fredData.ts'
import {
  compareAutoAprToFred,
  deflateForecastToReal,
  deriveFredMacroModel,
  predictFredCalibratedGrowth,
  predictRealCashPower,
  predictSandboxOutlook,
  rankSavingsRate,
} from '../src/lib/macroAnalytics.ts'
import { runMonteCarloForecast } from '../src/lib/monteCarlo.ts'

test('parseFredCsv ignores missing dots and sorts chronologically', () => {
  const csv = [
    'observation_date,MORTGAGE30US',
    '2025-02-06,6.89',
    '2025-01-02,.',
    '2025-01-09,6.93',
    '2025-02-13,6.87',
  ].join('\n')

  const parsed = parseFredCsv(csv)
  assert.deepEqual(parsed, [
    { date: '2025-01-09', value: 6.93 },
    { date: '2025-02-06', value: 6.89 },
    { date: '2025-02-13', value: 6.87 },
  ])
})

test('resampleToMonthly averages weekly observations per YYYY-MM', () => {
  const monthly = resampleToMonthly([
    { date: '2025-01-02', value: 6.9 },
    { date: '2025-01-09', value: 7.1 },
    { date: '2025-02-06', value: 6.8 },
  ])
  assert.deepEqual(monthly, [
    { date: '2025-01', value: 7 },
    { date: '2025-02', value: 6.8 },
  ])
})

test('computeYoYInflation computes 12-month CPI percentage change', () => {
  const cpi = [
    { date: '2024-01', value: 300 },
    { date: '2024-02', value: 300 },
    { date: '2025-01', value: 309 },
    { date: '2025-02', value: 315 },
  ]
  assert.deepEqual(computeYoYInflation(cpi), [
    { date: '2025-01', value: 3 },
    { date: '2025-02', value: 5 },
  ])
})

test('buildFredDatasetFromCsvs constructs complete dataset from raw FRED CSVs', () => {
  const months = []
  for (let yr = 2015; yr <= 2025; yr++) {
    for (let m = 1; m <= 12; m++) {
      months.push(`${yr}-${String(m).padStart(2, '0')}-01`)
    }
  }
  const makeCsv = (id, fn) => [
    `observation_date,${id}`,
    ...months.map((d, i) => `${d},${fn(i)}`),
  ].join('\n')

  const built = buildFredDatasetFromCsvs({
    MORTGAGE30US: makeCsv('MORTGAGE30US', i => (4.0 + i * 0.02).toFixed(2)),
    TERMCBAUTO48NS: makeCsv('TERMCBAUTO48NS', i => (4.5 + i * 0.02).toFixed(2)),
    FEDFUNDS: makeCsv('FEDFUNDS', i => (1.5 + i * 0.02).toFixed(2)),
    CPIAUCSL: makeCsv('CPIAUCSL', i => (250 * (1.0025 ** i)).toFixed(2)),
    PSAVERT: makeCsv('PSAVERT', i => (4.0 + (i % 5)).toFixed(1)),
    CUSR0000SEHA: makeCsv('CUSR0000SEHA', i => (300 * (1.003 ** i)).toFixed(2)),
  }, '2025-12-01T00:00:00Z')

  assert.equal(built.asOf, '2025-12')
  assert.equal(built.series.mortgage30.trend.length, 10)
  assert.ok(built.series.cpiInflation.latest > 2.5 && built.series.cpiInflation.latest < 3.5)
  assert.ok(built.series.rentInflation.latest > 3 && built.series.rentInflation.latest < 4.5)
  assert.equal(built.savingRateSamples.length, months.length)
})

test('bundled defaultFredDataset contains real FRED rates, trends, and empirical samples', () => {
  const { series, savingRateSamples, autoAprSamples, asOf } = defaultFredDataset
  assert.match(asOf, /^\d{4}-\d{2}$/)
  for (const key of ['mortgage30', 'auto48', 'fedFunds', 'cpiInflation', 'personalSavingRate', 'rentInflation']) {
    const s = series[key]
    assert.ok(Number.isFinite(s.latest), `${key} latest should be finite`)
    assert.ok(s.trend.length >= 5, `${key} should include multi-year trend`)
  }
  assert.ok(savingRateSamples.length > 100)
  assert.ok(autoAprSamples.length > 50)
})

test('macroAnalytics predictions satisfy monotonicity, inflation deflation, and empirical ranking invariants', () => {
  const model = deriveFredMacroModel(defaultFredDataset)
  assert.ok(model.expectedNominalReturn >= 0.055 && model.expectedNominalReturn <= 0.095)
  assert.ok(model.hysaYieldPct >= 0.25)

  const cashPower = predictRealCashPower(10000, defaultFredDataset, 5)
  assert.ok(cashPower.hysaReal > cashPower.checkingReal)
  assert.ok(cashPower.checkingLoss > 0)

  const lowRank = rankSavingsRate(1, defaultFredDataset)
  const highRank = rankSavingsRate(25, defaultFredDataset)
  assert.ok(highRank.percentile > lowRank.percentile)
  assert.ok(highRank.zScore > lowRank.zScore)

  const aprCmp = compareAutoAprToFred(defaultFredDataset.series.auto48.latest - 1.5, defaultFredDataset)
  assert.ok(aprCmp.diffFromCurrent < 0)
  assert.match(aprCmp.summary, /below current US FRED avg/)

  const nominal = runMonteCarloForecast({ principal: 20000, monthlyContribution: 200, years: 10, seed: 42 })
  const real = deflateForecastToReal(nominal, 3.0)
  assert.ok(real.finalP50 < nominal.finalP50)
  assert.ok(real.finalBaseline < nominal.finalBaseline)

  const calibrated = predictFredCalibratedGrowth({
    principal: 18750,
    monthlyContribution: 250,
    years: 10,
    fred: defaultFredDataset,
    realDollars: true,
  })
  assert.equal(calibrated.forecast.points.length, 11)
  assert.ok(calibrated.forecast.finalP10 <= calibrated.forecast.finalP50)
  assert.ok(calibrated.forecast.probBeatInflation >= 0 && calibrated.forecast.probBeatInflation <= 100)

  const inflationThreshold = runMonteCarloForecast({
    principal: 18750,
    monthlyContribution: 250,
    years: 10,
    simulations: 400,
    seed: 42,
    customReturn: { meanAnnual: model.expectedNominalReturn, volatilityAnnual: model.expectedVolatility },
    annualInflationPct: model.expectedInflationPct,
  })
  assert.equal(calibrated.forecast.probBeatInflation, inflationThreshold.probBeatInflation)

  const sandboxRun = startSandbox({
    age: 25,
    checking: 2450,
    savings: 11800,
    investments: 18750,
    homeValue: 0,
    existingDebt: 8000,
    income: 4800,
    expenses: 3650,
  })
  const outlook = predictSandboxOutlook(sandboxRun, defaultFredDataset, 5)
  assert.equal(outlook.realPoints.length, 6)
  assert.ok(outlook.realFinalP50 < outlook.finalP50)
})
