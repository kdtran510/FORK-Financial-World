import { balanceLabels, dockSummary } from '../src/components/world/dockSummary.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultFredDataset } from '../src/data/fredBenchmarks.ts'
import { confirmEventDecision, openManualEvent, previewEventDecision } from '../src/game/events.ts'
import { commitPath, createPair, playPath, previewPair, recordRun, startSession } from '../src/game/forks/session.ts'
import { advanceSandboxMonth, buyCar, openBankAccount, startSandbox, summarizeSandbox } from '../src/game/sandbox.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'
import { achievements, transferFunds, transferHistory, walletSummary } from '../src/game/wallet.ts'

const locked = startSandbox({ ...sandboxPresets[0].profile, checking: 2000, savings: 2500, expenses: 1000, income: 1900 })
const bank = openBankAccount(locked)
const car = { price: 1200, downPayment: 0, annualRate: 0, termMonths: 1, monthlyCosts: 30 }
const start = run => startSession(run, defaultFredDataset)

test('the island Wallet changes from spending money to a bill gap and back at zero', () => {
  const hud = run => dockSummary(run, [], walletSummary(run))
  const available = walletSummary(bank).safe
  assert.equal(hud(bank).metric, 'Safe to spend')
  assert.deepEqual(hud(bank).wallet, balanceLabels(available))
  const short = transferFunds(bank, 'deposit', available + 40)
  assert.equal(hud(short).metric, 'Short on bills')
  assert.equal(hud(short).wallet[0], '$40')
  const covered = transferFunds(short, 'withdraw', 40)
  assert.equal(hud(covered).metric, 'Safe to spend')
  assert.equal(hud(covered).wallet[0], '$0')
})

test('transfers require an open bank, whole cents and enough source funds', () => {
  assert.equal(transferFunds(locked, 'deposit', 1), null)
  for (const amount of [0, -1, NaN, Infinity, 1.001, 2000.01, Number.MAX_SAFE_INTEGER]) {
    assert.equal(transferFunds(bank, 'deposit', amount), null)
  }
  assert.equal(transferFunds(bank, 'withdraw', 2500.01), null)
  const moved = transferFunds(bank, 'deposit', 0.29)
  assert.equal(moved.checking, 1999.71)
  assert.equal(moved.profile.savings, 2500.29)
  assert.equal(summarizeSandbox(moved).netWorth, summarizeSandbox(bank).netWorth)
  assert.deepEqual(transferFunds(moved, 'withdraw', 0.29), bank)
  assert.equal(transferFunds(bank, 'deposit', 2000).checking, 0)
  const partial = transferFunds({ ...bank, checking: -100 }, 'withdraw', 20.99)
  assert.equal(partial.checking, -79.01)
  assert.equal(transferFunds(partial, 'withdraw', 79.01).checking, 0)
})

test('wallet matches next posting and transfers invalidate stale payment previews', () => {
  const run = openManualEvent(buyCar(bank, car), 'laptop-breakdown', 4)
  const preview = previewEventDecision(run, run.events.pending[0].id, 'new',
    { checking: 300, savings: 200, investments: 0, financed: 600, termMonths: 6 })
  assert.ok(preview)
  assert.equal(confirmEventDecision(transferFunds(run, 'deposit', 1), preview), null)
  const paid = confirmEventDecision(run, preview)
  paid.events.recurring = [{ receiptId: 'work', startsMonth: 1, endsMonth: 1, income: 20.99, expenses: 12.49 }]
  const wallet = walletSummary(paid)
  assert.equal(wallet.baseExpenses, 1012.49)
  assert.equal(wallet.income, 1920.99)
  assert.equal(wallet.carPayment, 1200)
  assert.equal(wallet.carCosts, 30)
  assert.ok(wallet.installments > 0)
  assert.equal(wallet.safe, 0)
  assert.equal(wallet.gap, Math.round((wallet.expenses - paid.checking) * 100) / 100)
  assert.equal(wallet.projected, advanceSandboxMonth(paid).checking)
  assert.equal(walletSummary(bank).safe, 1000)
})

test('shared transfers survive switching and commitment while later milestones stay on their own path', () => {
  const shared = transferFunds(bank, 'deposit', 100)
  const original = recordRun(start(bank), shared, 'Deposit to savings')
  const pair = previewPair(original, 'Budget', [['A', shared], ['B', shared]])
  const saved = transferFunds(shared, 'deposit', 400)
  const a = recordRun(createPair(original, pair, 0), saved, 'Deposit to savings')
  const spent = recordRun(a, transferFunds(saved, 'withdraw', 1), 'Withdraw to checking')
  const b = playPath(spent, 1)
  const dock = session => dockSummary(session.paths[session.active].run, achievements(session))
  assert.equal(dock(spent).art.bookmarks, 3)
  assert.equal(dock(b).art.bookmarks, 1)
  assert.equal(dock(spent).wallet[0], '$1,501')
  assert.deepEqual(dock(commitPath(b, 0, {})), dock(spent))
  assert.deepEqual(dock(commitPath(spent, 1, {})), dock(b))
  assert.deepEqual(transferHistory(b), [{ month: 0, direction: 'deposit', amount: 100 }])
  assert.deepEqual(transferHistory(playPath(b, 0)).map(row => row.amount), [1, 400, 100])
  assert.ok(achievements(spent).includes('Reached $3,000 in savings'))
  assert.ok(!achievements(b).includes('Reached $3,000 in savings'))
  assert.deepEqual(transferHistory(commitPath(b, 0, {})), transferHistory(spent))
  assert.deepEqual(achievements(commitPath(spent, 1, {})), achievements(b))
})

test('a loan payoff earns an achievement while a cash purchase does not', () => {
  const financed = buyCar(bank, car)
  const paid = recordRun(start(financed), advanceSandboxMonth(financed), 'Month 1')
  assert.ok(achievements(paid).includes('Paid off a car loan'))
  assert.ok(!achievements(start(buyCar(bank, { ...car, downPayment: car.price }))).includes('Paid off a car loan'))
})

test('coin tiers reflect current checking and compact labels retain the sign', () => {
  for (const [checking, coins] of [[-1,0],[0,0],[0.01,1],[999.99,1],[1000,2],[2999.99,2],[3000,3]]) {
    assert.equal(dockSummary({checking,monthsElapsed:0}).art.coins, coins)
  }
  assert.deepEqual(balanceLabels(-0.01), ['-$0.01'])
  assert.deepEqual(balanceLabels(-1234567.89), ['-$1,234,567.89','-$1,234,568','-$1.2M','-$1M'])
})
