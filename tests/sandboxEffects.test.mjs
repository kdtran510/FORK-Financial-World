import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advanceSandboxMonth, buyCar, startSandbox, summarizeSandbox } from '../src/game/sandbox.ts'
import {
  createAssetUnlockEffects,
  createCarPurchaseEffects,
  createMonthEffects,
  getCashFlowBreakdown,
} from '../src/game/sandboxEffects.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'

test('all starter presets create valid sandbox runs with positive initial cash flow', () => {
  assert.equal(sandboxPresets.length, 3)
  for (const preset of sandboxPresets) {
    const run = startSandbox(preset.profile)
    const totals = summarizeSandbox(run)
    assert.ok(totals.cashFlow > 0, `${preset.id} should start with positive cash flow`)
    assert.equal(run.checking, preset.profile.checking)
  }
})

test('getCashFlowBreakdown handles surplus, break-even, shortfall, and zero income cleanly', () => {
  const baseProfile = {
    age: 25,
    checking: 3000,
    savings: 2000,
    investments: 0,
    homeValue: 0,
    existingDebt: 0,
    income: 4000,
    expenses: 2500,
  }

  const surplusRun = startSandbox(baseProfile)
  const surplus = getCashFlowBreakdown(summarizeSandbox(surplusRun), surplusRun.profile)
  assert.equal(surplus.livingPct, 62.5)
  assert.equal(surplus.carPct, 0)
  assert.equal(surplus.surplusPct, 37.5)
  assert.equal(surplus.shortfallAmount, 0)

  const breakEvenRun = startSandbox({ ...baseProfile, expenses: 4000 })
  const breakEven = getCashFlowBreakdown(summarizeSandbox(breakEvenRun), breakEvenRun.profile)
  assert.equal(breakEven.livingPct, 100)
  assert.equal(breakEven.surplusPct, 0)
  assert.equal(breakEven.shortfallAmount, 0)

  const shortfallRun = startSandbox({ ...baseProfile, income: 2000, expenses: 3000 })
  const shortfall = getCashFlowBreakdown(summarizeSandbox(shortfallRun), shortfallRun.profile)
  assert.equal(shortfall.livingPct, 100)
  assert.equal(shortfall.surplusPct, 0)
  assert.equal(shortfall.shortfallAmount, 1000)

  const zeroIncomeRun = startSandbox({ ...baseProfile, income: 0, expenses: 0 })
  const zeroIncome = getCashFlowBreakdown(summarizeSandbox(zeroIncomeRun), zeroIncomeRun.profile)
  assert.deepEqual(zeroIncome, {
    carMonthlyTotal: 0,
    livingAmount: 0,
    surplusAmount: 0,
    shortfallAmount: 0,
    livingPct: 0,
    carPct: 0,
    surplusPct: 0,
  })
})

test('createMonthEffects emits staggered landmark callouts, payoff milestone, birthday, and shortfall', () => {
  const profile = {
    age: 25,
    checking: 10000,
    savings: 2000,
    investments: 0,
    homeValue: 0,
    existingDebt: 0,
    income: 4000,
    expenses: 2500,
  }
  const initial = buyCar(startSandbox(profile), {
    price: 1000,
    downPayment: 500,
    annualRate: 0,
    termMonths: 1,
    monthlyCosts: 200,
  })

  const firstMonth = advanceSandboxMonth(initial)
  const { effects, banner } = createMonthEffects(initial, firstMonth, 1000)
  assert.deepEqual(
    effects.map(effect => [effect.landmark, effect.tone, effect.delayMs]),
    [
      ['bank', 'positive', 0],
      ['house', 'negative', 240],
      ['car', 'milestone', 480],
      ['player', 'positive', 720],
    ],
  )
  assert.equal(banner?.tone, 'milestone')
  assert.match(banner?.text ?? '', /paid off/i)

  let yearState = firstMonth
  for (let i = 1; i < 11; i++) {
    yearState = advanceSandboxMonth(yearState)
  }
  const twelfthMonth = advanceSandboxMonth(yearState)
  const birthday = createMonthEffects(yearState, twelfthMonth, 2000)
  const playerBirthday = birthday.effects.find(effect => effect.landmark === 'player')
  assert.equal(playerBirthday?.text, 'Age 26!')
  assert.equal(playerBirthday?.tone, 'milestone')
  assert.match(birthday.banner?.text ?? '', /26/)

  const brokeStart = startSandbox({ ...profile, checking: 100, income: 500, expenses: 1000 })
  const brokeNext = advanceSandboxMonth(brokeStart)
  const shortfall = createMonthEffects(brokeStart, brokeNext, 3000)
  assert.equal(shortfall.banner?.tone, 'negative')
  assert.match(shortfall.banner?.text ?? '', /shortfall/i)
})

test('createCarPurchaseEffects handles financed, zero-down, and cash purchases', () => {
  const base = startSandbox(sandboxPresets[0].profile)

  const financedPurchase = { price: 18000, downPayment: 2000, annualRate: 5, termMonths: 48, monthlyCosts: 350 }
  const afterFinanced = buyCar(base, financedPurchase)
  const financedFx = createCarPurchaseEffects(base, afterFinanced, financedPurchase, 100)
  assert.equal(financedFx.effects.length, 2)
  assert.equal(financedFx.effects[0].landmark, 'bank')
  assert.equal(financedFx.effects[1].landmark, 'car')
  assert.equal(financedFx.effects[1].detail, 'Financed')

  const zeroDownPurchase = { price: 1000, downPayment: 0, annualRate: 5, termMonths: 12, monthlyCosts: 100 }
  const afterZeroDown = buyCar(base, zeroDownPurchase)
  const zeroDownFx = createCarPurchaseEffects(base, afterZeroDown, zeroDownPurchase, 200)
  assert.equal(zeroDownFx.effects.length, 1)
  assert.equal(zeroDownFx.effects[0].landmark, 'car')

  const cashPurchase = { price: 2000, downPayment: 2000, annualRate: 0, termMonths: 0, monthlyCosts: 100 }
  const afterCash = buyCar(base, cashPurchase)
  const cashFx = createCarPurchaseEffects(base, afterCash, cashPurchase, 300)
  assert.equal(cashFx.effects.length, 2)
  assert.equal(cashFx.effects[1].detail, 'Paid in cash')
  assert.match(cashFx.banner.text, /cash/i)
})

test('createAssetUnlockEffects emits callout and milestone banner for bank, tree, and house', () => {
  const bankFx = createAssetUnlockEffects('bank', 1000)
  assert.equal(bankFx.effects.length, 1)
  assert.equal(bankFx.effects[0].landmark, 'bank')
  assert.equal(bankFx.effects[0].tone, 'milestone')
  assert.equal(bankFx.effects[0].createdAt, 1000)
  assert.equal(bankFx.banner.tone, 'milestone')
  assert.match(bankFx.banner.text, /bank/i)

  const treeFx = createAssetUnlockEffects('tree', 2000)
  assert.equal(treeFx.effects.length, 1)
  assert.equal(treeFx.effects[0].landmark, 'tree')
  assert.equal(treeFx.effects[0].tone, 'milestone')
  assert.equal(treeFx.effects[0].createdAt, 2000)
  assert.equal(treeFx.banner.tone, 'milestone')
  assert.match(treeFx.banner.text, /investment|growth oak/i)

  const houseFx = createAssetUnlockEffects('house', 3000)
  assert.equal(houseFx.effects.length, 1)
  assert.equal(houseFx.effects[0].landmark, 'house')
  assert.equal(houseFx.effects[0].tone, 'milestone')
  assert.equal(houseFx.effects[0].createdAt, 3000)
  assert.equal(houseFx.banner.tone, 'milestone')
  assert.match(houseFx.banner.text, /cedar cottage|housing/i)
})
