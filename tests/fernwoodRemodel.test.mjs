import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultFredDataset as rates } from '../src/data/fredBenchmarks.ts'
import { createPair, playPath, previewPair, recordRun, startSession } from '../src/game/forks/session.ts'
import { deriveIslandProgression } from '../src/game/islandProgression.ts'
import { islandReaction } from '../src/game/islandReactions.ts'
import { buyCar, openBankAccount, openInvestmentAccount, startSandbox, summarizeSandbox, tradeInCar } from '../src/game/sandbox.ts'
import { sandboxPresets } from '../src/game/sandboxPresets.ts'
import { LANDMARK_CAMERA_POSES } from '../src/rendering/cameraFocus.ts'
import { COTTAGE_CHIMNEY_WORLD, sampleStudentPose, STUDENT_PROFILES } from '../src/rendering/islandLife.ts'
import { groundHeight, LAWN, LEDGE, RISE, SITE_ANCHORS, STEPS, TREAD, WATER } from '../src/rendering/layout.ts'

function start(investments = 0) {
  return startSession(startSandbox({
    ...sandboxPresets[0].profile, checking: 40000, investments,
  }, {seed: 21}), rates)
}
const active = s => s.paths[s.active].run
const invest = (s, investments) => recordRun(s, {
  ...active(s), profile: {...active(s).profile, investments},
}, 'Revalue portfolio')
const branch = s => createPair(s, previewPair(s, 'Study', [['A',active(s)],['B',active(s)]]), 0)

test('terrain, rain and camera targets agree at all five sites, pond and island edge', () => {
  for (const [id, {at:[x,y,z],bounds}] of Object.entries(SITE_ANCHORS)) {
    const [cx,cy,cz] = LANDMARK_CAMERA_POSES[id].anchor
    assert.equal(y, groundHeight(x,z))
    assert.equal(y, id === 'house' || id === 'bank' ? LAWN : 0)
    assert.deepEqual([cx,cz], [x,z])
    assert.ok(cy > y && cy < y+bounds[1])
  }
  assert.ok(COTTAGE_CHIMNEY_WORLD[1] > LAWN+2.9)
  assert.equal(groundHeight(1,4), WATER)
  assert.equal(groundHeight(1,6), WATER)
  assert.equal(groundHeight(0,6), 0)
  assert.equal(groundHeight(2,7), null)
  for (let i=0; i<STEPS; i++) {
    const z = LEDGE + TREAD*(i+0.5)
    assert.equal(groundHeight(0,z), (STEPS-i)*RISE)
    assert.ok(Math.abs(groundHeight(0,z,true)-groundHeight(0,z)) < 1e-6)
  }
})

test('walkers cross the steps continuously and stay out of the pond and parking bay', () => {
  for (const ready of [true,false]) {
    const unlocked = { house:ready, car:ready, bank:ready, tree:ready }
    let climbed = false
    for (let i=0; i<STUDENT_PROFILES.length; i++) {
      let last = sampleStudentPose(i,0,unlocked).at[1]
      for (let tick=1; tick<1500; tick++) {
        const [x,y,z] = sampleStudentPose(i,tick/25,unlocked).at
        assert.equal(y, groundHeight(x,z,true))
        assert.notEqual(y, WATER)
        assert.ok(Math.abs(y-last) < 0.025)
        if (y>0 && y<LAWN) climbed = true
        assert.ok(z < 0.06 || x > -1.55)
        last = y
      }
    }
    assert.ok(climbed)
  }
})

test('purchase, trade and unlocking react once, while an existing car payment never triggers a second arrival', () => {
  const a = start()
  const b = recordRun(a,openBankAccount(active(a)),'Opened bank')
  const quote = {price: 5000, downPayment: 1000, termMonths: 36, annualRate: 6, monthlyCosts: 120,
    visual:{bodyStyle:'hatchback',paint:'#ff2526'}}
  const c = recordRun(b,buyCar(active(b),quote),'Ruby')
  const d = recordRun(c,tradeInCar(active(c),{...quote,visual:{...quote.visual,paint:'#ffaa23'}}),'Amber')
  const e = recordRun(d,{...active(d),car:{...active(d).car,balance:0}},'Paid off')
  const saved = structuredClone(e)
  assert.deepEqual(islandReaction(a,b).sites,['bank'])
  assert.deepEqual(islandReaction(b,c).sites,['car'])
  assert.deepEqual(islandReaction(c,d).sites,['car'])
  assert.equal(islandReaction(d,e),null)
  assert.equal(islandReaction(e,e),null)
  assert.equal(islandReaction(null,e),null)
  assert.deepEqual(e,saved)
  assert.deepEqual(summarizeSandbox(active(e)),summarizeSandbox(active(saved)))
})

test('first flourishing follows shared history and independent branches without replay on switch or recovery', () => {
  const s = start()
  const opened = recordRun(s, openInvestmentAccount(active(s), 9900), 'Open')
  const a = branch(opened)
  const aPeak = invest(a,10000)
  assert.equal(islandReaction(a,aPeak).oak,true)
  const b = playPath(aPeak,1)
  assert.equal(islandReaction(aPeak,b),null)
  const bPeak = invest(b,10000)
  assert.equal(islandReaction(b,bPeak).oak,true)
  assert.equal(islandReaction(bPeak,playPath(bPeak,0)),null)

  const peak = invest(opened,10000)
  const dip = invest(peak,3500)
  assert.equal(deriveIslandProgression(active(dip)).oakStage,'mature')
  const shared = branch(dip)
  for (const i of [0,1]) {
    const path = playPath(shared,i)
    const again = islandReaction(path,invest(path,10000))
    assert.deepEqual(again.sites,['tree'])
    assert.equal(again.oak,false)
  }
  const rich = start(11000)
  assert.equal(islandReaction(rich,recordRun(rich,openInvestmentAccount(active(rich),0),'Open')).oak,false)
})

test('graduation and first flourishing share one shot and never recur on later months', () => {
  const s = start()
  const before = recordRun(s, openInvestmentAccount(active(s), 9990), 'Open')
  const after = recordRun(before, {...active(before), monthsElapsed:48,
    profile:{...active(before).profile, investments:10010}}, 'Graduation')
  assert.deepEqual(islandReaction(before,after),{sites:['tree'],graduation:true,oak:true})
  assert.equal(islandReaction(after,recordRun(after,{...active(after),monthsElapsed:49},'Next')),null)
})
