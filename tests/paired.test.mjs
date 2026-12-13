import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startSandbox, buyCar, advanceSandboxMonth, summarizeSandbox } from '../src/game/sandbox.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'
import { confirmEventDecision, previewEventDecision } from '../src/game/events.ts'
import { createPairedRequest, forecastPair } from '../src/lib/forkForecast.ts'

const base = startSandbox(sandboxPresets[0].profile, { mode:'Peaceful', seed: 987654321 })
const car = { price:1200, downPayment:0, annualRate:0, termMonths:60, monthlyCosts:30 }
const path = (...states) => ({run: states.at(-1), log: states.map(run => ({run}))})
const model = {expectedVolatility:0, expectedNominalReturn:0, expectedInflationPct:0}
const options = {model, simulations:5, benchmarkApr:4, calendar:{}, rates:{}, includeJobDelays:false}
const compare = (a, b, month, extra) => forecastPair(createPairedRequest({...options, a,b,month,...extra}))
const opportunity = {key:'1:laptop-breakdown',eventId:'laptop-breakdown',month:1,mode:'Realistic'}
const laptop = advanceSandboxMonth(base, {revealEvents:true, opportunity, benchmarkApr:4})
const payment = {checking:650,savings:0,investments:0,financed:0,termMonths:0}
const bought = confirmEventDecision(laptop,previewEventDecision(laptop,laptop.events.pending[0].id,'refurbished',payment))

test('paired forecasts honor exact played dates and keep principal separate from consumption across graduation', () => {
  const owner = buyCar(base,car)
  const first = advanceSandboxMonth(owner)
  const a = path(base)
  const b = path(base,owner,first)
  assert.equal(compare(a,b,0).b.debt,summarizeSandbox(owner).debt)
  assert.equal(compare(a,b,1).b.netWorth,summarizeSandbox(first).netWorth)
  const result = compare(a,b,54)
  assert.equal(result.gap,54*30)
  assert.equal(result.b.debt-result.a.debt,120)
  assert.equal(result.breakdown['Car running costs'],54*30)
  assert.equal(result.aLeadsPct,100)
  assert.equal(result.a.estimated,0)
  assert.equal(compare(b,a,54).gap,-result.gap)
})

test('worker payload and matched draws ignore secret outcomes and live seeds', () => {
  const hidden = structuredClone(bought)
  hidden.events.seed = 45678
  hidden.events.followUps[0].automaticEligible = !hidden.events.followUps[0].automaticEligible
  const request = run => createPairedRequest({...options,a:path(run),b:path(run),month:18,mode:'Challenging',
    model:{...model,expectedVolatility:.2}})
  assert.deepEqual(request(hidden),request(bought))
  assert.ok(!JSON.stringify(request(bought)).includes('987654321'))
  const result = forecastPair(request(hidden))
  assert.deepEqual(result,forecastPair(request(bought)))
  assert.equal(result.tiesPct,100)
  assert.equal(result.p10,0)
  assert.equal(result.p90,0)
})

test('shared laptop decision reuses funding only when affordable and never changes the live emergency', () => {
  const frozen = structuredClone(laptop)
  const settings = {calendar:{1:opportunity}}
  const a = path(base,laptop,bought)
  const matched = compare(a,path(base),1,settings)
  assert.equal(matched.gap,0)
  assert.equal(matched.b.mirrored,1)
  const poor = {...base,checking:-2000}
  const fallback = compare(a,path(base,poor),1,settings)
  assert.equal(fallback.b.substituted,1)
  assert.equal(compare(a,path(base,laptop),1,settings).gap,-650)
  assert.deepEqual(laptop,frozen)
})

test('a recovered checking shortfall is distinct from ending negative', () => {
  const run = {...base,checking:-10,profile:{...base.profile,income:500,expenses:200}}
  const result = compare(path(run),path(run),2)
  assert.equal(result.a.checkingShortfallPct,100)
  assert.equal(result.a.endingNegativeCheckingPct,0)
})

test('the same decision made in a replay or in a played month shares its future battery draw', () => {
  const result = compare(path(base,laptop,bought),path(base),5,{
    simulations:50, mode:'Realistic', calendar:{1:opportunity},
  })
  assert.equal(result.b.mirrored,1)
  assert.equal(result.tiesPct,100)
})

test('investment performance reconciles even with no change to the peer portfolio', () => {
  const initial = {...base,profile:{...base.profile,investments:0}}
  const invested = {...initial,checking:initial.checking-500,profile:{...initial.profile,investments:500}}
  const result = compare(path(initial,invested),path(initial),12,{
    model:{...model,expectedNominalReturn:.06,expectedVolatility:.2},simulations:100,
  })
  assert.ok(result.p10<0 && result.p90>0)
  assert.equal(result.gap,result.breakdown['Investment gains'])
  assert.equal(result.aLeadsPct+result.bLeadsPct+result.tiesPct,100)
})

test('a missed shared deadline replays the default on the same date', () => {
  const groceries = {...opportunity, key:'1:grocery-price-rise', eventId:'grocery-price-rise'}
  const opened = advanceSandboxMonth(base, {revealEvents:true, opportunity:groceries})
  const expired = advanceSandboxMonth(opened)
  assert.equal(expired.events.receipts[0].status,'expired')
  const result = compare(path(base,opened,expired),path(base),3,{
    calendar:{1:groceries},behavior:'Frugal',
  })
  assert.equal(result.gap,0)
  assert.equal(result.b.estimated,0)
  assert.equal(result.a.categories.Consumption,result.b.categories.Consumption)
})
