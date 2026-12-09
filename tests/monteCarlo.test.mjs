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
