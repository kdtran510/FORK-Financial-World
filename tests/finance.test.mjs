import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estimateHousingMonthly, goalProgress, projectCompounding, summarize } from '../src/lib/finance.ts'
import { literacy } from '../src/game/progression.ts'
import { accounts, goals, player, summary } from '../src/data/mock.ts'

test('practice account and monthly cash flow reconcile', () => {
  assert.deepEqual(summary, { netWorth: 25000, cashFlow: 1150 })
  assert.equal(accounts.savings, 1000 + goals.reduce((sum, goal) => sum + goal.saved, 0))
  assert.deepEqual(summarize({ checking: 0, savings: 0, investments: 0, debt: 100, income: 0, expenses: 20 }),
    { netWorth: -100, cashFlow: -20 })
})

test('goal progress handles zero and caps at 100%', () => {
  assert.equal(goalProgress(7200, 12000), 60)
  assert.equal(goalProgress(0, 12000), 0)
  assert.equal(goalProgress(12000, 12000), 100)
  assert.equal(goalProgress(15000, 12000), 100)
  assert.equal(goalProgress(100, 0), 0)
})

test('learning XP advances levels independently of balances', () => {
  assert.deepEqual(literacy([]), { xp: 0, level: 1, earned: 0, xpPerLevel: 200 })
  assert.deepEqual(literacy([{ xp: 200 }]), { xp: 200, level: 2, earned: 0, xpPerLevel: 200 })
  assert.equal(player.level, 3)
  assert.equal(player.earned, 150)
})

test('estimateHousingMonthly computes down payment, mortgage, utilities, and 100% cash edge case', () => {
  const twentyDown = estimateHousingMonthly(240000, 20, 6.2, 30, 430)
  assert.equal(twentyDown.downPayment, 48000)
  assert.equal(twentyDown.loanAmount, 192000)
  assert.ok(twentyDown.mortgage > 1100 && twentyDown.mortgage < 1250)
  assert.equal(twentyDown.utilities + twentyDown.maintenance, 430)
  assert.equal(twentyDown.total, twentyDown.mortgage + 430)

  const cashHome = estimateHousingMonthly(240000, 100, 6.2, 30, 400)
  assert.equal(cashHome.loanAmount, 0)
  assert.equal(cashHome.mortgage, 0)
  assert.equal(cashHome.total, 400)
})

test('projectCompounding computes growth, zero-rate, and stacked percentages summing to 100%', () => {
  const grown = projectCompounding(10000, 250, 7, 10)
  assert.equal(grown.contributed, 30000)
  assert.ok(grown.growth > 10000)
  assert.equal(grown.total, 10000 + grown.contributed + grown.growth)
  assert.ok(Math.abs(grown.principalPct + grown.contributionsPct + grown.growthPct - 100) < 0.001)

  const zeroRate = projectCompounding(5000, 100, 0, 5)
  assert.equal(zeroRate.contributed, 6000)
  assert.equal(zeroRate.growth, 0)
  assert.equal(zeroRate.total, 11000)

  const zeroAll = projectCompounding(0, 0, 7, 10)
  assert.equal(zeroAll.total, 0)
  assert.equal(zeroAll.growthPct, 0)
})
