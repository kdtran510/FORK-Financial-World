import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buyCar, startSandbox } from '../src/game/sandbox.ts'
import {
  forecastSandboxNetWorth,
  MARKET_REGIME_ORDER,
  runMonteCarloForecast,
} from '../src/lib/monteCarlo.ts'

test('runMonteCarloForecast is deterministic for identical seeds', () => {
  const first = runMonteCarloForecast({
    principal: 10000,
    monthlyContribution: 250,
    years: 10,
    regime: 'balanced',
    simulations: 300,
    seed: 123,
  })
  const second = runMonteCarloForecast({
    principal: 10000,
    monthlyContribution: 250,
    years: 10,
    regime: 'balanced',
    simulations: 300,
    seed: 123,
  })
  assert.deepEqual(first, second)
})

test('all regimes maintain non-negative strictly ordered percentiles at every year', () => {
  for (const regime of MARKET_REGIME_ORDER) {
    const result = runMonteCarloForecast({
      principal: 18750,
      monthlyContribution: 250,
      years: 10,
      regime,
      simulations: 300,
      seed: 42,
    })
    assert.equal(result.points.length, 11)
    for (const pt of result.points) {
      assert.ok(pt.p10 >= 0)
      assert.ok(pt.p10 <= pt.p25 && pt.p25 <= pt.p50 && pt.p50 <= pt.p75 && pt.p75 <= pt.p90)
    }
    assert.ok(result.probBeatBaseline >= 0 && result.probBeatBaseline <= 100)
    assert.ok(result.medianMaxDrawdownPct >= 0 && result.medianMaxDrawdownPct <= 100)
  }
})

test('high-growth regime exhibits wider spread than conservative and stress lowers year-1 median', () => {
  const conservative = runMonteCarloForecast({
    principal: 20000,
    monthlyContribution: 200,
    years: 10,
    regime: 'conservative',
    simulations: 400,
    seed: 42,
  })
  const growth = runMonteCarloForecast({
    principal: 20000,
    monthlyContribution: 200,
    years: 10,
    regime: 'growth',
    simulations: 400,
    seed: 42,
  })
  assert.ok(growth.finalP90 - growth.finalP10 > conservative.finalP90 - conservative.finalP10)

  const balanced = runMonteCarloForecast({
    principal: 20000,
    monthlyContribution: 0,
    years: 5,
    regime: 'balanced',
    simulations: 400,
    seed: 42,
  })
  const stress = runMonteCarloForecast({
    principal: 20000,
    monthlyContribution: 0,
    years: 5,
    regime: 'stress',
    simulations: 400,
    seed: 42,
  })
  assert.ok(stress.points[1].p50 < balanced.points[1].p50)
})

test('zero principal, zero contribution, and zero years handle edge cases without NaN', () => {
  const zeroMoney = runMonteCarloForecast({ principal: 0, monthlyContribution: 0, years: 5, regime: 'balanced' })
  assert.equal(zeroMoney.finalP10, 0)
  assert.equal(zeroMoney.finalP50, 0)
  assert.equal(zeroMoney.finalP90, 0)
  assert.equal(zeroMoney.probBeatBaseline, 0)

  const zeroYears = runMonteCarloForecast({ principal: 5000, monthlyContribution: 100, years: 0, regime: 'balanced' })
  assert.equal(zeroYears.points.length, 1)
  assert.equal(zeroYears.finalP50, 5000)
  assert.equal(zeroYears.probBeatBaseline, 0)
})

test('inflation hurdle compounds each contribution from its own deposit month', () => {
  const noReturn = runMonteCarloForecast({
    principal: 1000,
    monthlyContribution: 100,
    years: 1,
    simulations: 100,
    seed: 5,
    customReturn: { meanAnnual: 0, volatilityAnnual: 0 },
    annualInflationPct: 12,
  })
  // Principal accrues inflation for 12 months; contributions arrive after each month's return.
  // With no market return, the ending balance must miss the correctly timed inflation hurdle.
  assert.equal(noReturn.probBeatInflation, 0)
  const monthlyFactor = 1.12 ** (1 / 12)
  const expected = 1120 + 100 * (1.12 - 1) / (monthlyFactor - 1)
  assert.ok(Math.abs(noReturn.inflationHurdles[1] - expected) < 1e-8)

  const smallGain = runMonteCarloForecast({
    principal: 1000, monthlyContribution: 100, years: 1,
    customReturn: { meanAnnual: 0.02, volatilityAnnual: 0 },
    annualInflationPct: 5,
  })
  assert.equal(smallGain.probBeatBaseline, 100)
  assert.equal(smallGain.probBeatInflation, 0)

  const inflationMatched = runMonteCarloForecast({
    principal: 0,
    monthlyContribution: 100,
    years: 1,
    simulations: 100,
    seed: 5,
    customReturn: { meanAnnual: 0, volatilityAnnual: 0 },
    annualInflationPct: 0,
  })
  assert.equal(inflationMatched.probBeatInflation, 0)
})

test('forecastSandboxNetWorth integrates car payoff timing, cash flow, and shortfall detection', () => {
  const baseProfile = {
    age: 25,
    checking: 5000,
    savings: 5000,
    investments: 10000,
    homeValue: 0,
    existingDebt: 0,
    income: 4500,
    expenses: 3000,
  }
  const withCar = buyCar(startSandbox(baseProfile), {
    price: 12000,
    downPayment: 2000,
    annualRate: 5,
    termMonths: 24,
    monthlyCosts: 200,
  })
  const carForecast = forecastSandboxNetWorth(withCar, 5, 'balanced', 200, 108)
  assert.equal(carForecast.projectedDebtFreeMonth, 24)
  assert.equal(carForecast.endsInShortfall, false)
  assert.equal(carForecast.points.length, 6)
  assert.ok(carForecast.finalP50 > carForecast.points[0].p50)

  const burnState = startSandbox({
    ...baseProfile,
    checking: 500,
    investments: 0,
    income: 1000,
    expenses: 2000,
  })
  const shortfallForecast = forecastSandboxNetWorth(burnState, 5, 'balanced', 100, 108)
  assert.equal(shortfallForecast.endsInShortfall, true)
  assert.equal(shortfallForecast.finalP10, shortfallForecast.finalP50)
  assert.equal(shortfallForecast.finalP90, shortfallForecast.finalBaseline)
})
