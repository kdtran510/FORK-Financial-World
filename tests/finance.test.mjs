import { test } from 'node:test'
import assert from 'node:assert/strict'
import { goalProgress, summarize } from '../src/lib/finance.ts'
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
