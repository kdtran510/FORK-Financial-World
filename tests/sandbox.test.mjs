import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyHousingPlan,
  quoteHousing,
  advanceSandboxMonth,
  buyCar,
  isAssetUnlocked,
  openBankAccount,
  openInvestmentAccount,
  quoteCarPurchase,
  startSandbox,
  summarizeSandbox,
} from '../src/game/sandbox.ts'

import { sandboxPresets } from '../src/game/sandboxPresets.ts'

const profile = {
  age: 25, checking: 10000, savings: 5000, investments: 1000,
  homeValue: 0, existingDebt: 2000, income: 4000, expenses: 2500,
}
const purchase = { price: 18000, downPayment: 3000, annualRate: 5, termMonths: 60, monthlyCosts: 200 }

test('car purchase and first month reconcile assets, debt, cash flow and interest', () => {
  const initial = startSandbox(profile)
  assert.equal(summarizeSandbox(initial).netWorth, 14000)
  assert.deepEqual(quoteCarPurchase(purchase), { amountFinanced: 15000, monthlyPayment: 283.07, monthlyTotal: 483.07 })
  const bought = buyCar(initial, purchase)
  assert.equal(bought.checking, 7000)
  assert.equal(summarizeSandbox(bought).netWorth, 14000)
  assert.equal(summarizeSandbox(bought).cashFlow, 1016.93)
  const next = advanceSandboxMonth(bought)
  assert.equal(next.checking, 8016.93)
  assert.equal(next.car.balance, 14779.43)
  assert.equal(next.car.monthsRemaining, 59)
  assert.deepEqual(next.lastMonth, {
    income: 4000, expenses: 2983.07, carPayment: 283.07, carCosts: 200,
    interest: 62.5, closingChecking: 8016.93,
  })
  assert.equal(summarizeSandbox(next).netWorth, 15237.5)
  assert.equal(next.profile.existingDebt, 2000)
  assert.equal(initial.car, null)
  assert.equal(bought.car.balance, 15000)
})

test('zero interest loan settles rounding residue in its final month and ages yearly', () => {
  let state = buyCar(startSandbox(profile), { price: 100, downPayment: 0, annualRate: 0, termMonths: 3, monthlyCosts: 10 })
  assert.equal(state.car.monthlyPayment, 33.33)
  state = advanceSandboxMonth(advanceSandboxMonth(state))
  assert.equal(state.car.balance, 33.34)
  state = advanceSandboxMonth(state)
  assert.equal(state.lastMonth.carPayment, 33.34)
  assert.equal(state.car.balance, 0)
  assert.equal(state.car.monthsRemaining, 0)
  assert.equal(summarizeSandbox(state).expenses, 2510)
  for (let month = 3; month < 12; month++) state = advanceSandboxMonth(state)
  assert.equal(state.lastMonth.carPayment, 0)
  assert.equal(state.lastMonth.carCosts, 10)
  assert.equal(summarizeSandbox(state).age, 26)
})

test('interest-bearing loan pays off on schedule without residual or later interest', () => {
  let state = buyCar(startSandbox(profile), purchase)
  let paid = 0
  for (let month = 0; month < 60; month++) {
    state = advanceSandboxMonth(state)
    paid += state.lastMonth.carPayment
    assert.ok(state.car.balance >= 0)
  }
  assert.equal(state.car.balance, 0)
  assert.equal(state.car.monthsRemaining, 0)
  assert.ok(paid > 15000)
  state = advanceSandboxMonth(state)
  assert.equal(state.lastMonth.carPayment, 0)
  assert.equal(state.lastMonth.interest, 0)
})

test('cash purchase needs no loan and month can produce an honest cash shortfall', () => {
  const cash = { price: 10000, downPayment: 10000, annualRate: 0, termMonths: 0, monthlyCosts: 2000 }
  assert.deepEqual(quoteCarPurchase(cash), { amountFinanced: 0, monthlyPayment: 0, monthlyTotal: 2000 })
  const bought = buyCar(startSandbox(profile), cash)
  const next = advanceSandboxMonth(bought)
  assert.equal(next.checking, -500)
  assert.equal(next.car.balance, 0)
  assert.equal(summarizeSandbox(next).cashFlow, -500)
  assert.equal(buyCar(next, cash), null)
})

test('invalid purchases and unaffordable down payments are rejected without mutation', () => {
  const state = startSandbox(profile)
  for (const change of [
    { price: -1 }, { price: 0, downPayment: 0 }, { downPayment: 18001 }, { downPayment: NaN }, { annualRate: Infinity },
    { annualRate: -1 }, { termMonths: 0 }, { termMonths: 1.5 }, { monthlyCosts: -1 },
  ]) assert.equal(quoteCarPurchase({ ...purchase, ...change }), null)
  assert.equal(buyCar(state, { ...purchase, downPayment: 10001 }), null)
  assert.equal(state.checking, 10000)
  assert.equal(state.car, null)
  assert.throws(() => startSandbox({ ...profile, savings: Infinity }), RangeError)
  assert.throws(() => startSandbox({ ...profile, income: -1 }), RangeError)
})

test('profile money is rounded once, copied, and months without a car reconcile', () => {
  const input = { ...profile, checking: 100.125 }
  const state = startSandbox(input)
  input.checking = 0
  assert.equal(state.checking, 100.13)
  const next = advanceSandboxMonth(state)
  assert.equal(next.checking, 1600.13)
  assert.equal(next.lastMonth.interest, 0)
  assert.equal(summarizeSandbox(next).age, 25)
})

test('monthly history is an immutable snapshot and records a car purchase once', () => {
  const initial = startSandbox(profile)
  assert.deepEqual(initial.history, [])
  const bought = buyCar(initial, purchase)
  const firstMonth = advanceSandboxMonth(bought)
  const firstRecord = firstMonth.history[0]
  assert.equal(firstRecord.month, 1)
  assert.equal(firstRecord.carPurchased, true)
  assert.equal(firstRecord.carPaidOff, false)
  assert.equal(firstRecord.carDebt, firstMonth.car.balance)
  assert.deepEqual(firstRecord.summary, firstMonth.lastMonth)

  const secondMonth = advanceSandboxMonth(firstMonth)
  assert.equal(firstMonth.history.length, 1)
  assert.equal(firstMonth.history[0], firstRecord)
  assert.equal(secondMonth.history.length, 2)
  assert.equal(secondMonth.history[0], firstRecord)
  assert.equal(secondMonth.history[1].carPurchased, false)
  assert.notEqual(secondMonth.history[1].summary, firstRecord.summary)
})

test('history records cash purchases and financed payoff milestones accurately', () => {
  const cash = { price: 10000, downPayment: 10000, annualRate: 0, termMonths: 0, monthlyCosts: 0 }
  const cashMonth = advanceSandboxMonth(buyCar(startSandbox(profile), cash))
  assert.equal(cashMonth.history[0].carPurchased, true)
  assert.equal(cashMonth.history[0].carPaidOff, false)

  const oneMonthLoan = { price: 100, downPayment: 0, annualRate: 0, termMonths: 1, monthlyCosts: 0 }
  const payoffMonth = advanceSandboxMonth(buyCar(startSandbox(profile), oneMonthLoan))
  assert.equal(payoffMonth.car.balance, 0)
  assert.equal(payoffMonth.history[0].carPurchased, true)
  assert.equal(payoffMonth.history[0].carPaidOff, true)
  const later = advanceSandboxMonth(payoffMonth)
  assert.equal(later.history[1].carPaidOff, false)
})

test('startSandbox initializes all 4 unlockable assets as locked and buyCar unlocks only car', () => {
  const initial = startSandbox(profile)
  assert.deepEqual(initial.unlockedAssets, {
    house: false,
    car: false,
    bank: false,
    tree: false,
  })
  assert.equal(isAssetUnlocked(initial, 'house'), false)
  assert.equal(isAssetUnlocked(initial, 'car'), false)
  assert.equal(isAssetUnlocked(initial, 'bank'), false)
  assert.equal(isAssetUnlocked(initial, 'tree'), false)

  const bought = buyCar(initial, purchase)
  assert.ok(bought)
  assert.deepEqual(bought.unlockedAssets, {
    house: false,
    car: true,
    bank: false,
    tree: false,
  })
  assert.equal(initial.unlockedAssets.car, false)
})

test('openBankAccount unlocks bank immutably and returns null when already unlocked', () => {
  const initial = startSandbox(profile)
  const opened = openBankAccount(initial)
  assert.ok(opened)
  assert.equal(opened.unlockedAssets.bank, true)
  assert.equal(opened.unlockedAssets.house, false)
  assert.equal(opened.unlockedAssets.car, false)
  assert.equal(opened.unlockedAssets.tree, false)
  assert.equal(initial.unlockedAssets.bank, false)
  assert.equal(openBankAccount(opened), null)
})

test('openInvestmentAccount unlocks tree, handles $0 or affordable contributions, and rejects invalid inputs', () => {
  const initial = startSandbox(profile)

  const openedZero = openInvestmentAccount(initial)
  assert.ok(openedZero)
  assert.equal(openedZero.unlockedAssets.tree, true)
  assert.equal(openedZero.checking, initial.checking)
  assert.equal(openedZero.profile.investments, initial.profile.investments)
  assert.equal(initial.unlockedAssets.tree, false)
  assert.equal(openInvestmentAccount(openedZero, 100), null)

  const openedFunded = openInvestmentAccount(initial, 1500)
  assert.ok(openedFunded)
  assert.equal(openedFunded.unlockedAssets.tree, true)
  assert.equal(openedFunded.checking, 8500)
  assert.equal(openedFunded.profile.investments, 2500)
  assert.equal(summarizeSandbox(openedFunded).netWorth, summarizeSandbox(initial).netWorth)

  for (const invalid of [-1, Number.NaN, Number.POSITIVE_INFINITY, 10001]) {
    assert.equal(openInvestmentAccount(initial, invalid), null)
  }
  assert.equal(initial.checking, 10000)
  assert.equal(initial.profile.investments, 1000)
})

test('student housing stays changeable after unlock and only replaces rent and utilities', () => {
  const start = startSandbox({ ...sandboxPresets[0].profile, expenses: 1200 })
  const dorm = applyHousingPlan(start, 'dorm')
  assert.equal(dorm.unlockedAssets.house, true)
  assert.equal(dorm.checking, start.checking)
  assert.equal(dorm.profile.expenses, 1200)
  assert.equal(applyHousingPlan(dorm, 'dorm'), null)
  const apt = applyHousingPlan(dorm, 'shared_apt')
  assert.equal(apt.profile.student.housingStyle, 'shared_apt')
  assert.equal(apt.profile.expenses, 1370)
  assert.equal(apt.checking, start.checking - 850)
  assert.equal(apt.housingDeposit, 850)
  assert.equal(apt.profile.existingDebt, start.profile.existingDebt)
  assert.equal(apt.profile.homeValue, 0)
  assert.equal(summarizeSandbox(apt).netWorth, summarizeSandbox(start).netWorth)
  const month = advanceSandboxMonth(apt)
  assert.equal(month.checking, apt.checking + apt.profile.income - 1370)
  const home = applyHousingPlan(month, 'commuter')
  assert.equal(home.checking, month.checking + 850)
  assert.equal(home.profile.expenses, 750)
  assert.equal(home.housingDeposit, 0)
  assert.equal(applyHousingPlan(home, 'dorm').profile.expenses, 1200)
  assert.equal(start.unlockedAssets.house, false)
})

test('housing rejects unaffordable deposits and applies refunds toward the next move', () => {
  const start = startSandbox({ ...sandboxPresets[0].profile, checking: 850 })
  const apt = applyHousingPlan(start, 'shared_apt')
  assert.equal(apt.checking, 0)
  assert.equal(quoteHousing(apt, 'dorm').due, -550)
  const dorm = applyHousingPlan(apt, 'dorm')
  assert.equal(dorm.checking, 550)
  assert.equal(applyHousingPlan(dorm, 'shared_apt').checking, 0)
  const poor = startSandbox({ ...start.profile, checking: 849 })
  assert.equal(applyHousingPlan(poor, 'shared_apt'), null)
  assert.equal(applyHousingPlan(poor, 'invalid'), null)
  assert.equal(applyHousingPlan(poor, { price: 240000, downPayment: 12000 }), null)
})

test('isAssetUnlocked returns true when sandbox state is null or landmark is player', () => {
  for (const id of ['house', 'car', 'bank', 'tree', 'player']) {
    assert.equal(isAssetUnlocked(null, id), true)
  }

  const initial = startSandbox(profile)
  assert.equal(isAssetUnlocked(initial, 'player'), true)
  assert.equal(isAssetUnlocked(initial, 'house'), false)
  assert.equal(isAssetUnlocked(initial, 'car'), false)
  assert.equal(isAssetUnlocked(initial, 'bank'), false)
  assert.equal(isAssetUnlocked(initial, 'tree'), false)
})

test('openInvestmentAccount allows $0 contribution during negative checking shortfall while rejecting positive unaffordable amounts', () => {
  const shortfallStart = startSandbox({ ...profile, checking: 100, income: 500, expenses: 1000 })
  const inShortfall = advanceSandboxMonth(shortfallStart)
  assert.equal(inShortfall.checking, -400)

  const openedZero = openInvestmentAccount(inShortfall, 0)
  assert.ok(openedZero)
  assert.equal(openedZero.unlockedAssets.tree, true)
  assert.equal(openedZero.checking, -400)
  assert.equal(openedZero.profile.investments, inShortfall.profile.investments)

  assert.equal(openInvestmentAccount(inShortfall, 100), null)
  assert.equal(openInvestmentAccount(shortfallStart, 150), null)
})
